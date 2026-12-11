import React, {useEffect, useRef, useState} from 'react';
import {AppState, StyleSheet, Text, View} from 'react-native';
import {
  BackHeader,
  Button,
  Screen,
} from '../../components';
import {showAlert} from '../../alerts';
import {
  appendGpsSamplesRequest,
  discardGpsRecordingRequest,
  finalizeGpsRecordingRequest,
  pauseGpsRecordingRequest,
  resumeGpsRecordingRequest,
  startGpsRecordingRequest,
} from '../../api/adventureApi';
import {AdventureMap} from '../../adventure/mapProvider';
import {
  isBackgroundLocationClaimed,
  requestForegroundLocationPermission,
} from '../../adventure/locationPermissions';
import {spacing, useThemeColors} from '../../theme';

type Sample = {lat: number; lng: number; t: number; accuracy?: number};

export function GpsRecorderScreen() {
  const theme = useThemeColors();
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'recording' | 'paused' | 'saving'>(
    'idle',
  );
  const [samples, setSamples] = useState<Sample[]>([]);
  const [distanceM, setDistanceM] = useState(0);
  const [permission, setPermission] = useState<string>('unknown');
  const [busy, setBusy] = useState(false);
  const watchId = useRef<number | null>(null);
  const pending = useRef<Sample[]>([]);
  const flushTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearWatch = () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const Geolocation = require('@react-native-community/geolocation').default;
      if (watchId.current != null) {
        Geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
    } catch {
      // ignore
    }
  };

  const flushSamples = async (id: string) => {
    const batch = pending.current.splice(0, 50);
    if (!batch.length) return;
    try {
      const res = await appendGpsSamplesRequest(id, batch);
      setDistanceM(res.recording.distanceM || 0);
    } catch {
      // re-queue once
      pending.current = batch.concat(pending.current).slice(0, 200);
    }
  };

  const startWatch = () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Geolocation = require('@react-native-community/geolocation').default;
    clearWatch();
    watchId.current = Geolocation.watchPosition(
      (pos: {
        coords: {latitude: number; longitude: number; accuracy: number};
        timestamp: number;
      }) => {
        const sample: Sample = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          t: pos.timestamp || Date.now(),
          accuracy: pos.coords.accuracy,
        };
        pending.current.push(sample);
        setSamples(prev => [...prev, sample].slice(-2000));
      },
      () => {
        showAlert({
          type: 'warning',
          title: 'GPS signal weak',
          message: 'Temporary GPS loss — recording will continue when signal returns.',
        });
      },
      {
        enableHighAccuracy: true,
        distanceFilter: 5,
        interval: 3000,
        fastestInterval: 2000,
      },
    );
  };

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active' && status === 'recording') {
        // Foreground-first: pause local watch; do not claim background recording.
        clearWatch();
      } else if (state === 'active' && status === 'recording' && recordingId) {
        startWatch();
      }
    });
    return () => {
      sub.remove();
      clearWatch();
      if (flushTimer.current) clearInterval(flushTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, recordingId]);

  const onStart = async () => {
    setBusy(true);
    try {
      const perm = await requestForegroundLocationPermission();
      setPermission(perm);
      if (perm !== 'granted') {
        showAlert({
          type: 'error',
          title: 'Location permission required',
          message: 'Enable location access to record a route.',
        });
        return;
      }
      const rec = await startGpsRecordingRequest({
        title: 'Field recording',
        clientIdempotencyKey: `gps-${Date.now()}`,
      });
      setRecordingId(rec.id);
      setStatus('recording');
      setSamples([]);
      pending.current = [];
      startWatch();
      flushTimer.current = setInterval(() => {
        if (rec.id) flushSamples(rec.id);
      }, 8000);
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Could not start',
        message: e instanceof Error ? e.message : 'Try again',
      });
    } finally {
      setBusy(false);
    }
  };

  const onPause = async () => {
    if (!recordingId) return;
    setBusy(true);
    try {
      await pauseGpsRecordingRequest(recordingId);
      await flushSamples(recordingId);
      clearWatch();
      setStatus('paused');
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Pause failed',
        message: e instanceof Error ? e.message : 'Try again',
      });
    } finally {
      setBusy(false);
    }
  };

  const onResume = async () => {
    if (!recordingId) return;
    setBusy(true);
    try {
      await resumeGpsRecordingRequest(recordingId);
      setStatus('recording');
      startWatch();
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Resume failed',
        message: e instanceof Error ? e.message : 'Try again',
      });
    } finally {
      setBusy(false);
    }
  };

  const onStopSave = async () => {
    if (!recordingId) return;
    setBusy(true);
    setStatus('saving');
    try {
      await flushSamples(recordingId);
      clearWatch();
      if (flushTimer.current) clearInterval(flushTimer.current);
      const saved = await finalizeGpsRecordingRequest(recordingId, {
        title: 'Saved route',
      });
      showAlert({
        type: 'success',
        title: 'Route saved',
        message: `${saved.pointCount} points · ${(saved.distanceM / 1000).toFixed(2)} km`,
      });
      setStatus('idle');
      setRecordingId(null);
    } catch (e) {
      setStatus('paused');
      showAlert({
        type: 'error',
        title: 'Save failed',
        message: e instanceof Error ? e.message : 'Need at least 2 valid points',
      });
    } finally {
      setBusy(false);
    }
  };

  const onDiscard = async () => {
    if (!recordingId) return;
    setBusy(true);
    try {
      clearWatch();
      if (flushTimer.current) clearInterval(flushTimer.current);
      await discardGpsRecordingRequest(recordingId);
      setRecordingId(null);
      setSamples([]);
      setStatus('idle');
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Discard failed',
        message: e instanceof Error ? e.message : 'Try again',
      });
    } finally {
      setBusy(false);
    }
  };

  const polyline = samples.map(s => ({
    latitude: s.lat,
    longitude: s.lng,
  }));

  return (
    <Screen>
      <BackHeader title="GPS Route Recording" />
      <View style={styles.body}>
        <View style={styles.map}>
          <AdventureMap
            showsUserLocation={permission === 'granted'}
            polylines={
              polyline.length >= 2
                ? [{id: 'live', coordinates: polyline}]
                : []
            }
            markers={
              polyline.length
                ? [
                    {
                      id: 'last',
                      coordinate: polyline[polyline.length - 1],
                      title: 'Latest point',
                    },
                  ]
                : []
            }
          />
        </View>
        <Text style={[styles.status, {color: theme.accent}]}>
          Status: {status.toUpperCase()}
        </Text>
        <Text style={{color: theme.textMuted}}>
          Points: {samples.length} · Distance: {(distanceM / 1000).toFixed(2)} km
        </Text>
        <Text style={{color: theme.textSoft, marginTop: spacing.sm, fontSize: 12}}>
          Background recording claimed: {isBackgroundLocationClaimed() ? 'yes' : 'no'} —
          recording is foreground-first. Poor GPS samples are rejected by the server.
        </Text>
        <View style={styles.actions}>
          {status === 'idle' ? (
            <Button label="Start recording" onPress={onStart} loading={busy} />
          ) : null}
          {status === 'recording' ? (
            <Button label="Pause" onPress={onPause} loading={busy} variant="secondary" />
          ) : null}
          {status === 'paused' ? (
            <Button label="Resume" onPress={onResume} loading={busy} />
          ) : null}
          {status === 'recording' || status === 'paused' ? (
            <>
              <Button
                label="Stop & save"
                onPress={onStopSave}
                loading={busy}
                style={{marginTop: spacing.sm}}
              />
              <Button
                label="Discard"
                onPress={onDiscard}
                loading={busy}
                variant="secondary"
                style={{marginTop: spacing.sm}}
              />
            </>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md},
  map: {height: 260, borderRadius: 8, overflow: 'hidden', marginBottom: spacing.md},
  status: {fontWeight: '700', marginBottom: 4},
  actions: {marginTop: spacing.lg},
});
