import React, {useMemo} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {
  BackHeader,
  Button,
  EmptyState,
  ErrorState,
  MarshallHubSkeleton,
  Screen,
  StatusPill,
} from '../../components';
import {useApp} from '../../context/AppContext';
import {
  useCachedAssignedTrips,
  useCachedOrganizedTrips,
} from '../../hooks/useCachedQueries';
import {RootStackParamList} from '../../navigation/types';
import {spacing, surfaces, typography, useThemeColors} from '../../theme';
import {Trip} from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'MarshallHub'>;

export function MarshallHubScreen({navigation}: Props) {
  const theme = useThemeColors();
  const {hasPermission, user} = useApp();
  const canCreateDrive = hasPermission('trips.create');
  const canRecommend = hasPermission('upgrades.recommend');
  const canListOrganized =
    hasPermission('trips.create') ||
    hasPermission('trips.manage_own') ||
    hasPermission('trips.manage');

  const drivesQuery = useCachedOrganizedTrips(canListOrganized);
  const assignedQuery = useCachedAssignedTrips();

  const organized = drivesQuery.data || [];
  const assigned = assignedQuery.data || [];

  const drives = useMemo(() => {
    const byId = new Map<string, Trip>();
    for (const trip of organized) {
      byId.set(trip.id, {...trip, accessMode: trip.accessMode || 'organizer'});
    }
    for (const trip of assigned) {
      if (!byId.has(trip.id)) {
        byId.set(trip.id, {...trip, accessMode: 'assigned'});
      }
    }
    return Array.from(byId.values());
  }, [organized, assigned]);

  const loading =
    (canListOrganized && drivesQuery.isLoading && !drivesQuery.data) ||
    (assignedQuery.isLoading && !assignedQuery.data);
  const error =
    (canListOrganized && drivesQuery.isError && !drivesQuery.data
      ? drivesQuery.error instanceof Error
        ? drivesQuery.error.message
        : 'Unable to load your drives.'
      : null) ||
    (assignedQuery.isError && !assignedQuery.data
      ? assignedQuery.error instanceof Error
        ? assignedQuery.error.message
        : 'Unable to load assigned drives.'
      : null);

  const load = async () => {
    await Promise.all([
      canListOrganized ? drivesQuery.refetch() : Promise.resolve(),
      assignedQuery.refetch(),
    ]);
  };

  return (
    <Screen scroll onRefresh={load}>
      <BackHeader />
      <Text style={[styles.kicker, {color: theme.textMuted}]}>Operations</Text>
      <Text style={[styles.title, {color: theme.text}]}>Ranger</Text>
      <Text style={[styles.sub, {color: theme.textMuted}]}>
        {[user.firstName, user.lastName].filter(Boolean).join(' ') ||
          user.username}
        {user.membership ? ` · ${user.membership}` : ''}
        {user.membershipNumber ? ` · ${user.membershipNumber}` : ''}
      </Text>

      <View style={styles.summaryRow}>
        <Pressable
          style={[surfaces.card, styles.summaryCard]}
          onPress={() => navigation.navigate('MyProgress')}>
          <Text style={styles.summaryValue}>{user.completedTrips || 0}</Text>
          <Text style={[styles.summaryLabel, {color: theme.textMuted}]}>
            Adventures
          </Text>
        </Pressable>
        <Pressable
          style={[surfaces.card, styles.summaryCard]}
          onPress={() => navigation.navigate('Garage')}>
          <Text style={styles.summaryValue}>Garage</Text>
          <Text style={[styles.summaryLabel, {color: theme.textMuted}]}>
            Vehicles
          </Text>
        </Pressable>
        <Pressable
          style={[surfaces.card, styles.summaryCard]}
          onPress={() => navigation.navigate('AcademyHub')}>
          <Text style={styles.summaryValue}>Academy</Text>
          <Text style={[styles.summaryLabel, {color: theme.textMuted}]}>
            Training
          </Text>
        </Pressable>
        <Pressable
          style={[surfaces.card, styles.summaryCard]}
          onPress={() => navigation.navigate('Notifications')}>
          <Text style={styles.summaryValue}>Alerts</Text>
          <Text style={[styles.summaryLabel, {color: theme.textMuted}]}>
            Inbox
          </Text>
        </Pressable>
      </View>

      <View style={styles.actions}>
        {canCreateDrive ? (
          <Button
            label="Create Drive"
            onPress={() => navigation.navigate('CreateDrive')}
          />
        ) : null}
        {canRecommend ? (
          <Button
            label="My upgrade recommendations"
            variant="secondary"
            onPress={() => navigation.navigate('MarshallUpgrades')}
            style={{marginTop: canCreateDrive ? spacing.sm : 0}}
          />
        ) : null}
      </View>

      <Text style={[styles.section, {color: theme.textMuted}]}>My drives</Text>

      {loading ? <MarshallHubSkeleton /> : null}
      {!loading && error ? (
        <ErrorState
          title="Unable to load drives"
          message={error}
          actionLabel="Retry"
          onAction={load}
        />
      ) : null}
      {!loading && !error && drives.length === 0 ? (
        <EmptyState
          title="No drives"
          message={
            canCreateDrive
              ? 'Publish a drive to start managing participants and ratings.'
              : 'No drives are assigned to you yet. Ask an Admin to assign you as Pre-Ranger.'
          }
          actionLabel={canCreateDrive ? 'Create Drive' : undefined}
          onAction={
            canCreateDrive
              ? () => navigation.navigate('CreateDrive')
              : undefined
          }
        />
      ) : null}

      {!loading &&
        !error &&
        drives.map(trip => (
          <Pressable
            key={trip.id}
            onPress={() =>
              navigation.navigate('DriveParticipants', {tripId: trip.id})
            }
            style={[surfaces.glass, styles.card]}>
            <View style={styles.row}>
              <Text style={[styles.cardTitle, {color: theme.text}]} numberOfLines={2}>
                {trip.title}
              </Text>
              <StatusPill status={trip.status} />
            </View>
            <Text style={[styles.meta, {color: theme.textMuted}]}>
              {trip.date} · {trip.destination}
            </Text>
            <Text style={[styles.meta, {color: theme.textMuted}]}>
              {trip.registeredCount}/{trip.maxParticipants} registered
              {trip.accessMode === 'assigned' ? ' · Assigned (view only)' : ''}
            </Text>
          </Pressable>
        ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {...typography.label},
  title: {
    ...typography.hero,
    fontSize: 24,
    marginTop: spacing.xs,
  },
  sub: {
    ...typography.caption,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  summaryCard: {
    width: '47%',
    flexGrow: 1,
    padding: spacing.md,
  },
  summaryValue: {
    color: '#FF6B00',
    fontWeight: '700',
    fontSize: 16,
  },
  summaryLabel: {
    ...typography.caption,
    marginTop: 4,
  },
  actions: {marginBottom: spacing.lg},
  section: {...typography.label, marginBottom: spacing.sm},
  card: {
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  cardTitle: {...typography.title, fontSize: 16, flex: 1},
  meta: {...typography.caption, marginTop: spacing.xs},
});
