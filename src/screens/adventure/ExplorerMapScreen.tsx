import React, {useCallback, useMemo, useState} from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {
  BackHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
} from '../../components';
import {
  AdventureRouteSummary,
  listAdventureRoutesRequest,
} from '../../api/adventureApi';
import {AdventureMap} from '../../adventure/mapProvider';
import {RootStackParamList} from '../../navigation/types';
import {spacing, useThemeColors} from '../../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const CATEGORIES = [
  {id: 'all', label: 'All'},
  {id: 'desert', label: 'Desert'},
  {id: 'mountain', label: 'Mountain'},
  {id: 'wadi', label: 'Wadi'},
  {id: 'beach', label: 'Beach'},
  {id: 'camping', label: 'Camping'},
];

const DIFFICULTIES = [
  {id: 'all', label: 'Any'},
  {id: 'easy', label: 'Easy'},
  {id: 'moderate', label: 'Moderate'},
  {id: 'challenging', label: 'Challenging'},
  {id: 'expert', label: 'Expert'},
];

export function ExplorerMapScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useThemeColors();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [routes, setRoutes] = useState<AdventureRouteSummary[]>([]);
  const [category, setCategory] = useState('all');
  const [difficulty, setDifficulty] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAdventureRoutesRequest({
        category: category === 'all' ? undefined : category,
        difficulty: difficulty === 'all' ? undefined : difficulty,
      });
      setRoutes(data.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load routes');
    } finally {
      setLoading(false);
    }
  }, [category, difficulty]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const markers = useMemo(
    () =>
      routes
        .filter(
          r =>
            r.centerLatitude != null &&
            r.centerLongitude != null &&
            !(r.centerLatitude === 0 && r.centerLongitude === 0),
        )
        .map(r => ({
          id: r.id,
          coordinate: {
            latitude: Number(r.centerLatitude),
            longitude: Number(r.centerLongitude),
          },
          title: r.title,
          description: `${r.difficulty} · ${r.category}`,
        })),
    [routes],
  );

  const center = markers[0]?.coordinate;

  return (
    <Screen scroll={false}>
      <BackHeader title="Explorer Map" />
      <View style={styles.filters}>
        <View style={styles.chipRow}>
          {CATEGORIES.map(opt => (
            <Pressable
              key={opt.id}
              onPress={() => setCategory(opt.id)}
              style={[
                styles.chip,
                {
                  borderColor:
                    category === opt.id ? theme.accent : theme.border,
                },
              ]}>
              <Text
                style={{
                  color: category === opt.id ? theme.accent : theme.textMuted,
                  fontSize: 12,
                }}>
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.chipRow}>
          {DIFFICULTIES.map(opt => (
            <Pressable
              key={opt.id}
              onPress={() => setDifficulty(opt.id)}
              style={[
                styles.chip,
                {
                  borderColor:
                    difficulty === opt.id ? theme.accent : theme.border,
                },
              ]}>
              <Text
                style={{
                  color:
                    difficulty === opt.id ? theme.accent : theme.textMuted,
                  fontSize: 12,
                }}>
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.mapWrap}>
        <AdventureMap
          initialCenter={center}
          markers={markers}
          onMarkerPress={id =>
            navigation.navigate('AdventureRouteDetail', {routeId: id})
          }
        />
      </View>
      <View style={[styles.list, {borderTopColor: theme.border}]}>
        {loading ? <LoadingState label="Loading routes…" /> : null}
        {!loading && error ? (
          <ErrorState
            title="Could not load routes"
            message={error}
            actionLabel="Retry"
            onAction={load}
          />
        ) : null}
        {!loading && !error && routes.length === 0 ? (
          <EmptyState
            title="No routes yet"
            message="Published adventure routes will appear here."
          />
        ) : null}
        {!loading && !error
          ? routes.map(route => (
              <Pressable
                key={route.id}
                onPress={() =>
                  navigation.navigate('AdventureRouteDetail', {
                    routeId: route.id,
                  })
                }
                style={({pressed}) => [
                  styles.row,
                  {backgroundColor: theme.surface, opacity: pressed ? 0.85 : 1},
                ]}>
                <Text style={[styles.rowTitle, {color: theme.text}]}>
                  {route.title}
                </Text>
                <Text style={{color: theme.textMuted, fontSize: 13}}>
                  {route.category} · {route.difficulty}
                  {route.distanceKm != null ? ` · ${route.distanceKm} km` : ''}
                  {route.region ? ` · ${route.region}` : ''}
                </Text>
                <Text style={[styles.verify, {color: theme.accent}]}>
                  {route.verificationStatus === 'verified'
                    ? 'Verified route'
                    : `Status: ${route.verificationStatus}`}
                </Text>
              </Pressable>
            ))
          : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  chipRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  mapWrap: {
    height: 240,
    marginHorizontal: spacing.md,
    borderRadius: 8,
    overflow: 'hidden',
  },
  list: {
    flex: 1,
    marginTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  row: {
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  rowTitle: {fontSize: 16, fontWeight: '600', marginBottom: 4},
  verify: {fontSize: 12, marginTop: 6},
});
