import React, {useCallback, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {RouteProp, useFocusEffect, useRoute} from '@react-navigation/native';
import {
  BackHeader,
  ErrorState,
  LoadingState,
  Screen,
  Button,
} from '../../components';
import {
  AdventureRouteDetail,
  getAdventureRouteRequest,
} from '../../api/adventureApi';
import {AdventureMap} from '../../adventure/mapProvider';
import {RootStackParamList} from '../../navigation/types';
import {spacing, useThemeColors} from '../../theme';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'AdventureRouteDetail'>;

export function AdventureRouteDetailScreen() {
  const {params} = useRoute<R>();
  const navigation = useNavigation<Nav>();
  const theme = useThemeColors();
  const [route, setRoute] = useState<AdventureRouteDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdventureRouteRequest(params.routeId);
      setRoute(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load route');
    } finally {
      setLoading(false);
    }
  }, [params.routeId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const coords =
    route?.geometry?.coordinates?.map(([lng, lat]) => ({
      latitude: lat,
      longitude: lng,
    })) || [];

  return (
    <Screen>
      <BackHeader title={route?.title || 'Route'} />
      {loading ? <LoadingState label="Loading route…" /> : null}
      {!loading && error ? (
        <ErrorState
          title="Route unavailable"
          message={error}
          actionLabel="Retry"
          onAction={load}
        />
      ) : null}
      {!loading && route ? (
        <View style={styles.body}>
          {route.centerLatitude != null && route.centerLongitude != null ? (
            <View style={styles.map}>
              <AdventureMap
                initialCenter={{
                  latitude: Number(route.centerLatitude),
                  longitude: Number(route.centerLongitude),
                }}
                markers={[
                  {
                    id: route.id,
                    coordinate: {
                      latitude: Number(route.centerLatitude),
                      longitude: Number(route.centerLongitude),
                    },
                    title: route.title,
                  },
                ]}
                polylines={
                  coords.length >= 2
                    ? [{id: 'track', coordinates: coords}]
                    : []
                }
              />
            </View>
          ) : null}
          <Text style={[styles.meta, {color: theme.textMuted}]}>
            {route.category} · {route.difficulty}
            {route.distanceKm != null ? ` · ${route.distanceKm} km` : ''}
            {route.terrain ? ` · ${route.terrain}` : ''}
          </Text>
          <Text style={{color: theme.accent, marginBottom: spacing.sm}}>
            Verification: {route.verificationStatus}
            {route.verificationStatus !== 'verified'
              ? ' (not an official safety guarantee)'
              : ''}
          </Text>
          {route.description ? (
            <Text style={{color: theme.text, lineHeight: 22}}>
              {route.description}
            </Text>
          ) : null}
          <Text style={[styles.section, {color: theme.textMuted}]}>
            Approved scouting
          </Text>
          {(route.approvedScouting || []).length === 0 ? (
            <Text style={{color: theme.textSoft}}>No approved reports yet.</Text>
          ) : (
            route.approvedScouting!.map(s => (
              <View
                key={s.id}
                style={[styles.card, {backgroundColor: theme.surface}]}>
                <Text style={{color: theme.text, fontWeight: '600'}}>
                  {s.title}
                </Text>
                <Text style={{color: theme.accent, fontSize: 12, marginTop: 4}}>
                  {s.isOfficialSafetyFact
                    ? 'Verified safety information'
                    : `Community / reviewed — ${s.verificationLabel} (not a verified safety fact)`}
                </Text>
                {s.conditionNotes ? (
                  <Text style={{color: theme.textMuted, marginTop: 6}}>
                    {s.conditionNotes}
                  </Text>
                ) : null}
              </View>
            ))
          )}
          <Button
            label="Open Radar for this route"
            onPress={() =>
              navigation.navigate('AdventureRadar', {routeId: route.id})
            }
            style={{marginTop: spacing.lg}}
          />
          <Button
            label="Submit scouting report"
            variant="secondary"
            onPress={() =>
              navigation.navigate('ScoutSubmit', {routeId: route.id})
            }
            style={{marginTop: spacing.sm}}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  map: {height: 220, borderRadius: 8, overflow: 'hidden', marginBottom: spacing.md},
  meta: {marginBottom: spacing.sm, fontSize: 14},
  section: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  card: {padding: spacing.md, borderRadius: 8, marginBottom: spacing.sm},
});
