import React, {useCallback, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {RouteProp, useFocusEffect, useRoute} from '@react-navigation/native';
import {
  BackHeader,
  Button,
  ErrorState,
  LoadingState,
  Screen,
} from '../../components';
import {getRadarRequest, RadarPayload} from '../../api/adventureApi';
import {requestForegroundLocationPermission} from '../../adventure/locationPermissions';
import {RootStackParamList} from '../../navigation/types';
import {spacing, useThemeColors} from '../../theme';

type R = RouteProp<RootStackParamList, 'AdventureRadar'>;

export function AdventureRadarScreen() {
  const theme = useThemeColors();
  const {params} = useRoute<R>();
  const [data, setData] = useState<RadarPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [permDenied, setPermDenied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setPermDenied(false);
    try {
      let latitude = params?.latitude;
      let longitude = params?.longitude;
      if (latitude == null || longitude == null) {
        if (!params?.routeId && !params?.tripId) {
          const perm = await requestForegroundLocationPermission();
          if (perm !== 'granted') {
            setPermDenied(true);
            setLoading(false);
            return;
          }
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const Geolocation = require('@react-native-community/geolocation').default;
          const pos = await new Promise<any>((resolve, reject) => {
            Geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 12000,
            });
          });
          latitude = pos.coords.latitude;
          longitude = pos.coords.longitude;
        }
      }
      const radar = await getRadarRequest({
        latitude,
        longitude,
        routeId: params?.routeId,
        tripId: params?.tripId,
      });
      setData(radar);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Radar unavailable');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen>
      <BackHeader title="Keepers Radar" />
      <View style={styles.body}>
        <Text style={{color: theme.textMuted, marginBottom: spacing.md}}>
          Adventure conditions system — weather, community reports, and activity
          heuristics. Not vehicle-to-vehicle radar.
        </Text>
        {loading ? <LoadingState label="Checking conditions…" /> : null}
        {permDenied ? (
          <ErrorState
            title="Location permission needed"
            message="Allow location access or open Radar from a route/trip with coordinates."
            actionLabel="Retry"
            onAction={load}
          />
        ) : null}
        {!loading && error ? (
          <ErrorState
            title="Radar unavailable"
            message={error}
            actionLabel="Retry"
            onAction={load}
          />
        ) : null}
        {!loading && data ? (
          <>
            <Text style={{color: theme.accent}}>
              As of {new Date(data.asOf).toLocaleString()}
            </Text>
            {data.weather ? (
              <View style={[styles.card, {backgroundColor: theme.surface}]}>
                <Text style={{color: theme.text, fontWeight: '700'}}>Weather</Text>
                <Text style={{color: theme.textMuted, marginTop: 6}}>
                  {(data.weather as any).condition || '—'} · max{' '}
                  {(data.weather as any).temperatureMaxC ?? '—'}°C · wind{' '}
                  {(data.weather as any).windSpeedMaxKmH ?? '—'} km/h · precip{' '}
                  {(data.weather as any).precipitationProbabilityMax ?? '—'}%
                </Text>
                <Text style={{color: theme.textSoft, marginTop: 6, fontSize: 12}}>
                  Source: {(data.weather as any).source || 'Open-Meteo'} · sunrise{' '}
                  {(data.weather as any).sunrise || '—'} · sunset{' '}
                  {(data.weather as any).sunset || '—'}
                </Text>
              </View>
            ) : (
              <Text style={{color: theme.textSoft}}>
                {data.weatherError || 'Weather unavailable'}
              </Text>
            )}
            <Text style={[styles.section, {color: theme.textMuted}]}>
              Activity assessment
            </Text>
            {data.activityAssessments.map(a => (
              <View
                key={a.activity}
                style={[styles.card, {backgroundColor: theme.surface}]}>
                <Text style={{color: theme.text, fontWeight: '600'}}>
                  {a.activity}: {a.status}
                </Text>
                <Text style={{color: theme.textSoft, fontSize: 12, marginTop: 4}}>
                  {a.disclaimer}
                </Text>
              </View>
            ))}
            <Text style={[styles.section, {color: theme.textMuted}]}>
              Community reports
            </Text>
            {(data.communityReports || []).length === 0 ? (
              <Text style={{color: theme.textSoft}}>No nearby approved reports</Text>
            ) : (
              data.communityReports.map((r: any) => (
                <View
                  key={r.id}
                  style={[styles.card, {backgroundColor: theme.surface}]}>
                  <Text style={{color: theme.text}}>{r.title}</Text>
                  <Text style={{color: theme.accent, fontSize: 12, marginTop: 4}}>
                    {r.isOfficialSafetyFact
                      ? 'Verified'
                      : `${r.verificationLabel} — not a verified safety fact`}
                  </Text>
                </View>
              ))
            )}
            <Text style={[styles.section, {color: theme.textMuted}]}>Disclaimers</Text>
            {data.disclaimers.map((d, i) => (
              <Text key={i} style={{color: theme.textSoft, marginBottom: 6, fontSize: 12}}>
                • {d}
              </Text>
            ))}
            <Button label="Refresh" onPress={load} style={{marginTop: spacing.md}} />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  card: {padding: spacing.md, borderRadius: 8, marginTop: spacing.sm},
  section: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
