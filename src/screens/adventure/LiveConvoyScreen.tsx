import React, {useCallback, useEffect, useRef, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {RouteProp, useFocusEffect, useRoute} from '@react-navigation/native';
import {
  BackHeader,
  Button,
  ErrorState,
  LoadingState,
  Screen,
} from '../../components';
import {showAlert} from '../../alerts';
import {
  ConvoySnapshot,
  endLiveConvoyRequest,
  getTripLiveConvoyRequest,
  joinLiveConvoyRequest,
  leaveLiveConvoyRequest,
  setConvoySharingRequest,
  startLiveConvoyRequest,
  updateConvoyLocationRequest,
} from '../../api/adventureApi';
import {AdventureMap} from '../../adventure/mapProvider';
import {requestForegroundLocationPermission} from '../../adventure/locationPermissions';
import {useApp} from '../../context/AppContext';
import {RootStackParamList} from '../../navigation/types';
import {spacing, useThemeColors} from '../../theme';

type R = RouteProp<RootStackParamList, 'LiveConvoy'>;

export function LiveConvoyScreen() {
  const {params} = useRoute<R>();
  const theme = useThemeColors();
  const {hasRole} = useApp();
  const [snap, setSnap] = useState<ConvoySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const watchRef = useRef<number | null>(null);
  const canManage =
    hasRole('marshall') ||
    hasRole('pre_marshall') ||
    hasRole('admin') ||
    hasRole('super_admin');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getTripLiveConvoyRequest(params.tripId);
      setSnap(data);
      const meShare = data.participants?.find(p => p.locationSharingEnabled);
      setSharing(!!meShare?.locationSharingEnabled);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load convoy');
    } finally {
      setLoading(false);
    }
  }, [params.tripId]);

  useFocusEffect(
    useCallback(() => {
      load();
      return () => {
        if (watchRef.current != null) {
          try {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const Geolocation = require('@react-native-community/geolocation').default;
            Geolocation.clearWatch(watchRef.current);
          } catch {
            // ignore
          }
          watchRef.current = null;
        }
      };
    }, [load]),
  );

  useEffect(() => {
    if (!sharing || !snap?.session?.id) return;
    let active = true;
    (async () => {
      const perm = await requestForegroundLocationPermission();
      if (perm !== 'granted' || !active) return;
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const Geolocation = require('@react-native-community/geolocation').default;
      watchRef.current = Geolocation.watchPosition(
        async (pos: any) => {
          try {
            await updateConvoyLocationRequest(snap.session!.id, {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              t: pos.timestamp || Date.now(),
              accuracy: pos.coords.accuracy,
            });
          } catch {
            // rate limit / validation — ignore transient
          }
        },
        () => undefined,
        {enableHighAccuracy: true, distanceFilter: 10, interval: 5000},
      );
    })();
    return () => {
      active = false;
      if (watchRef.current != null) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const Geolocation = require('@react-native-community/geolocation').default;
          Geolocation.clearWatch(watchRef.current);
        } catch {
          // ignore
        }
        watchRef.current = null;
      }
    };
  }, [sharing, snap?.session?.id]);

  const onStart = async () => {
    setBusy(true);
    try {
      const data = await startLiveConvoyRequest(params.tripId);
      setSnap(data);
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

  const onJoin = async () => {
    if (!snap?.session?.id) return;
    setBusy(true);
    try {
      setSnap(await joinLiveConvoyRequest(snap.session.id));
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Join failed',
        message: e instanceof Error ? e.message : 'Try again',
      });
    } finally {
      setBusy(false);
    }
  };

  const onToggleShare = async () => {
    if (!snap?.session?.id) return;
    setBusy(true);
    try {
      const next = !sharing;
      if (next) {
        const perm = await requestForegroundLocationPermission();
        if (perm !== 'granted') {
          showAlert({
            type: 'error',
            title: 'Permission required',
            message: 'Location sharing is opt-in and needs permission.',
          });
          return;
        }
      }
      await setConvoySharingRequest(snap.session.id, next);
      setSharing(next);
      await load();
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Update failed',
        message: e instanceof Error ? e.message : 'Try again',
      });
    } finally {
      setBusy(false);
    }
  };

  const onLeave = async () => {
    if (!snap?.session?.id) return;
    setBusy(true);
    try {
      await leaveLiveConvoyRequest(snap.session.id);
      setSharing(false);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const onEnd = async () => {
    if (!snap?.session?.id) return;
    setBusy(true);
    try {
      await endLiveConvoyRequest(snap.session.id);
      setSharing(false);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const markers =
    snap?.participants
      ?.filter(p => p.latitude != null && p.longitude != null)
      .map(p => ({
        id: p.userId,
        coordinate: {latitude: p.latitude!, longitude: p.longitude!},
        title: p.displayName || 'Member',
        description: p.isLive
          ? 'Live'
          : p.isStale
            ? 'Stale — not live'
            : 'No live fix',
        pinColor: p.isLive ? theme.accent : '#8A8A8A',
      })) || [];

  return (
    <Screen>
      <BackHeader title="Live Convoy" />
      <View style={styles.body}>
        <Text style={{color: theme.textMuted, marginBottom: spacing.md}}>
          Opt-in location sharing for authorized trip participants only. Stale
          positions are never shown as live.
        </Text>
        {loading ? <LoadingState label="Loading convoy…" /> : null}
        {!loading && error ? (
          <ErrorState
            title="Unavailable"
            message={error}
            actionLabel="Retry"
            onAction={load}
          />
        ) : null}
        {!loading && !error && !snap?.session ? (
          <>
            <Text style={{color: theme.text}}>No active live convoy for this trip.</Text>
            {canManage ? (
              <Button
                label="Start live convoy"
                onPress={onStart}
                loading={busy}
                style={{marginTop: spacing.md}}
              />
            ) : null}
          </>
        ) : null}
        {!loading && snap?.session ? (
          <>
            <View style={styles.map}>
              <AdventureMap markers={markers} showsUserLocation={sharing} />
            </View>
            <Text style={{color: theme.accent}}>
              Session {snap.session.status} · stale after{' '}
              {snap.session.staleAfterSeconds}s
            </Text>
            {(snap.participants || []).map(p => (
              <View
                key={p.userId}
                style={[styles.card, {backgroundColor: theme.surface}]}>
                <Text style={{color: theme.text}}>
                  {p.displayName || p.userId}
                </Text>
                <Text style={{color: theme.textMuted, marginTop: 4}}>
                  {p.isLive
                    ? 'LIVE'
                    : p.locationSharingEnabled
                      ? `STALE${p.lastLocationAt ? ` · ${new Date(p.lastLocationAt).toLocaleTimeString()}` : ''}`
                      : 'Sharing off'}{' '}
                  · {p.connectionStatus}
                </Text>
              </View>
            ))}
            <Button
              label={sharing ? 'Stop sharing location' : 'Share my location'}
              onPress={onToggleShare}
              loading={busy}
              style={{marginTop: spacing.md}}
            />
            <Button
              label="Join session"
              variant="secondary"
              onPress={onJoin}
              loading={busy}
              style={{marginTop: spacing.sm}}
            />
            <Button
              label="Leave session"
              variant="secondary"
              onPress={onLeave}
              loading={busy}
              style={{marginTop: spacing.sm}}
            />
            {canManage ? (
              <Button
                label="End live convoy"
                variant="secondary"
                onPress={onEnd}
                loading={busy}
                style={{marginTop: spacing.sm}}
              />
            ) : null}
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  map: {height: 220, borderRadius: 8, overflow: 'hidden', marginBottom: spacing.md},
  card: {padding: spacing.md, borderRadius: 8, marginTop: spacing.sm},
});
