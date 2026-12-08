import React, {useMemo} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {
  BackHeader,
  Button,
  EmptyState,
  ErrorState,
  ProgressSkeleton,
  ProgressRing,
  AchievementsSection,
  ReputationSection,
  Screen,
} from '../../components';
import {useCachedMyProgress} from '../../hooks/useCachedQueries';
import {RootStackParamList} from '../../navigation/types';
import {MembershipLevelInfo} from '../../types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'MyProgress'>;

function formatAvg(value: number | null | undefined) {
  if (value == null) return '—';
  return value.toFixed(1);
}

function upgradeLabel(status: string) {
  switch (status) {
    case 'pending_admin':
      return 'Pending Admin review';
    case 'awaiting_recommendation':
      return 'Ready for Ranger recommendation';
    case 'approved':
      return 'Promotion approved';
    case 'rejected':
      return 'Last request declined';
    default:
      return 'No recommendation yet';
  }
}

function levelState(
  level: MembershipLevelInfo,
  currentRank: number | null | undefined,
  pendingToCode?: string | null,
): 'completed' | 'current' | 'pending' | 'locked' {
  if (pendingToCode && level.code === pendingToCode) return 'pending';
  if (currentRank == null) return 'locked';
  if (level.rank < currentRank) return 'completed';
  if (level.rank === currentRank) return 'current';
  return 'locked';
}

export function MyProgressScreen({navigation}: Props) {
  const theme = useThemeColors();
  const query = useCachedMyProgress();
  const data = query.data;

  const progressPct = useMemo(() => {
    const ratio = data?.progression.progressRatio;
    if (ratio == null) return null;
    return Math.round(ratio * 100);
  }, [data?.progression.progressRatio]);

  const currentRank = data?.progression.currentLevel?.rank ?? null;
  const pendingToCode = data?.progression.activeRecommendation?.toCode || null;
  const rankGroups = data?.rankGroups?.length
    ? data.rankGroups
    : groupLevels(data?.levels || []);

  if (query.isLoading && !data) {
    return (
      <Screen>
        <BackHeader />
        <ProgressSkeleton />
      </Screen>
    );
  }

  if (query.isError && !data) {
    return (
      <Screen>
        <BackHeader />
        <ErrorState
          title="Progress unavailable"
          message="We could not load your adventure progress."
          actionLabel="Retry"
          onAction={() => {
            void query.refetch();
          }}
        />
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen>
        <BackHeader />
        <EmptyState
          title="No progress yet"
          message="Join a drive to start building your Keepers history."
        />
      </Screen>
    );
  }

  const {stats, performance, progression} = data;
  const reputation = data.reputation || performance.reputation || null;
  const next = progression.nextLevel;
  const position = progression.position || progression.currentLevel?.rank;
  const totalLevels = progression.totalLevels || data.levels?.length || 21;

  return (
    <Screen
      scroll
      onRefresh={async () => {
        await query.refetch();
      }}>
      <BackHeader />
      <Text style={[styles.title, {color: theme.text}]}>My Progress</Text>

      <View style={[surfaces.glassPanel, styles.heroCard]}>
        <View style={styles.heroHud}>
          <ProgressRing
            progress={(progressPct ?? 0) / 100}
            size={132}
            stroke={9}
            label={
              progression.stageNumber != null
                ? `S${progression.stageNumber}`
                : position != null
                  ? String(position)
                  : '—'
            }
            caption={progressPct != null ? `${progressPct}%` : 'MAX'}
          />
          <View style={styles.heroCopy}>
            <Text style={[styles.heroLabel, {color: theme.textMuted}]}>
              Current level
            </Text>
            <Text style={[styles.heroLevel, {color: theme.text}]}>
              {progression.stageLabel ||
                progression.currentLevel?.stageLabel ||
                progression.currentLevel?.displayName ||
                progression.currentLevel?.name ||
                data.membership?.name ||
                'Member'}
            </Text>
            <Text style={[styles.heroMeta, {color: theme.textMuted}]}>
              {[
                progression.rankGroupLabel
                  ? `${progression.rankGroupLabel}`
                  : null,
                position != null ? `${position}/${totalLevels}` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {next ? (
              <Text style={[styles.heroNext, {color: theme.accent}]}>
                Next · {next.stageLabel || next.displayName || next.name}
              </Text>
            ) : (
              <Text style={[styles.heroNext, {color: theme.textMuted}]}>
                Highest level reached
              </Text>
            )}
            <Text style={[styles.heroMeta, {color: theme.textMuted}]}>
              {upgradeLabel(progression.upgradeStatus)}
            </Text>
          </View>
        </View>
        {progression.nextStageTarget != null || next?.minCompletedTrips != null ? (
          <Text style={[styles.barCaption, {color: theme.textMuted}]}>
            {stats.completedTrips} /{' '}
            {progression.nextStageTarget ?? next?.minCompletedTrips} completed
            drives
            {progression.remainingDrives != null && progression.remainingDrives > 0
              ? ` · ${progression.remainingDrives} remaining`
              : ' · drive count met'}
          </Text>
        ) : (
          <Text style={[styles.barCaption, {color: theme.textMuted}]}>
            Promotions require Ranger recommendation and Admin approval.
          </Text>
        )}
      </View>

      <Text style={[styles.section, {color: theme.textMuted}]}>
        Progression path
      </Text>
      {rankGroups.map(group => (
        <View key={group.code} style={styles.rankBlock}>
          <Text style={[styles.rankTitle, {color: theme.text}]}>
            {group.label}
          </Text>
          <View style={styles.levelRow}>
            {group.levels.map(level => {
              const state = levelState(level, currentRank, pendingToCode);
              const isCurrent = state === 'current';
              const isDone = state === 'completed';
              const isPending = state === 'pending';
              return (
                <View
                  key={level.id || level.code}
                  style={[
                    styles.levelChip,
                    {
                      borderColor:
                        isCurrent || isPending
                          ? colors.orange
                          : theme.border,
                      backgroundColor:
                        isCurrent || isPending
                          ? 'rgba(255,107,0,0.18)'
                          : isDone
                            ? 'rgba(255,255,255,0.04)'
                            : 'transparent',
                      opacity: state === 'locked' ? 0.45 : 1,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.levelChipText,
                      {
                        color:
                          isCurrent || isPending
                            ? colors.orange
                            : theme.textMuted,
                      },
                    ]}>
                    {level.levelNumber || level.rank}
                  </Text>
                  <Text
                    style={[
                      styles.levelChipHint,
                      {
                        color:
                          isCurrent || isPending
                            ? colors.orange
                            : theme.textMuted,
                      },
                    ]}
                    numberOfLines={1}>
                    {isPending ? 'Pending' : isCurrent ? 'Now' : isDone ? 'Done' : 'Locked'}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={[styles.rankCaption, {color: theme.textMuted}]}>
            {group.levels
              .map(l => l.stageLabel || l.displayName || l.name)
              .join(' · ')}
          </Text>
        </View>
      ))}

      <View style={styles.statGrid}>
        <Stat
          label="Completed"
          value={String(stats.completedTrips)}
          theme={theme}
        />
        <Stat
          label="Attended"
          value={String(stats.attendedDrives)}
          theme={theme}
        />
        <Stat
          label="Ratings"
          value={String(stats.ratingsReceived)}
          theme={theme}
        />
        <Stat
          label="Average"
          value={formatAvg(stats.overallAverage)}
          theme={theme}
        />
      </View>

      <ReputationSection reputation={reputation} />

      <AchievementsSection items={data.achievements || []} />

      {performance.ratingTrend.length > 0 ? (
        <>
          <Text style={[styles.section, {color: theme.textMuted}]}>
            Recent rating trend
          </Text>
          {performance.ratingTrend.map(point => (
            <View
              key={`${point.tripId}-${point.ratedAt}`}
              style={[styles.row, {borderBottomColor: theme.border}]}>
              <View style={{flex: 1}}>
                <Text style={[styles.rowLabel, {color: theme.text}]}>
                  {point.title}
                </Text>
                <Text style={[styles.rowHint, {color: theme.textMuted}]}>
                  {formatDate(point.date)}
                </Text>
              </View>
              <Text style={[styles.rowValue, {color: theme.text}]}>
                {formatAvg(point.overall)}
              </Text>
            </View>
          ))}
        </>
      ) : null}

      <Text style={[styles.section, {color: theme.textMuted}]}>
        Path to next level
      </Text>
      {progression.requirements.map(req => (
        <View
          key={req.code}
          style={[surfaces.glass, styles.reqRow]}>
          <Text
            style={[
              styles.reqMark,
              {color: req.met ? colors.orange : theme.textMuted},
            ]}>
            {req.met ? '✓' : '○'}
          </Text>
          <View style={{flex: 1}}>
            <Text style={[styles.rowLabel, {color: theme.text}]}>
              {req.label}
            </Text>
            {req.required != null ? (
              <Text style={[styles.rowHint, {color: theme.textMuted}]}>
                {req.current ?? '—'} / {req.required}
              </Text>
            ) : null}
          </View>
        </View>
      ))}

      <Text style={[styles.section, {color: theme.textMuted}]}>
        Promotion status
      </Text>
      <View style={[surfaces.glassPanel, styles.statusCard]}>
        <Text style={[styles.rowLabel, {color: theme.text}]}>
          {upgradeLabel(progression.upgradeStatus)}
        </Text>
        {progression.activeRecommendation ? (
          <Text style={[styles.body, {color: theme.textMuted, marginTop: 6}]}>
            Recommended by {progression.activeRecommendation.recommendedBy} for{' '}
            {progression.activeRecommendation.toLevel}. Waiting for Admin
            review.
          </Text>
        ) : null}
        {progression.latestDecision &&
        progression.latestDecision.status !== 'pending' ? (
          <Text style={[styles.body, {color: theme.textMuted, marginTop: 6}]}>
            Latest decision: {progression.latestDecision.status}
            {progression.latestDecision.decisionNotes
              ? ` — ${progression.latestDecision.decisionNotes}`
              : ''}
          </Text>
        ) : null}
        {progression.upgradeHistory.length === 0 ? (
          <Text style={[styles.body, {color: theme.textMuted, marginTop: 6}]}>
            No Ranger recommendation has been submitted for you yet.
          </Text>
        ) : null}
      </View>

      {progression.upgradeHistory.length > 0 ? (
        <>
          <Text style={[styles.section, {color: theme.textMuted}]}>
            Upgrade history
          </Text>
          {progression.upgradeHistory.map(item => (
            <View
              key={item.id}
              style={[styles.row, {borderBottomColor: theme.border}]}>
              <View style={{flex: 1}}>
                <Text style={[styles.rowLabel, {color: theme.text}]}>
                  {item.fromLevel || '—'} → {item.toLevel}
                </Text>
                <Text style={[styles.rowHint, {color: theme.textMuted}]}>
                  {item.status} · {formatDate(item.createdAt)}
                  {item.recommendedBy ? ` · ${item.recommendedBy}` : ''}
                </Text>
              </View>
            </View>
          ))}
        </>
      ) : null}

      <Button
        label="View My Trips"
        onPress={() => navigation.navigate('Trips', {tab: 'mine'})}
        style={{marginTop: spacing.lg, marginBottom: spacing.xxl}}
      />
    </Screen>
  );
}

function groupLevels(levels: MembershipLevelInfo[]) {
  const order = [
    'junior',
    'intermediate',
    'intermediate_plus',
    'advanced',
    'advanced_plus',
    'pre_marshall',
    'marshall',
  ];
  const labels: Record<string, string> = {
    junior: 'Junior',
    intermediate: 'Intermediate',
    intermediate_plus: 'Intermediate+',
    advanced: 'Advanced',
    advanced_plus: 'Advanced+',
    pre_marshall: 'Pre-Ranger',
    marshall: 'Ranger',
  };
  return order
    .map(code => ({
      code,
      label: labels[code],
      levels: levels.filter(l => l.rankGroup === code),
    }))
    .filter(g => g.levels.length > 0);
}

function Stat({
  label,
  value,
  theme,
}: {
  label: string;
  value: string;
  theme: ReturnType<typeof useThemeColors>;
}) {
  return (
    <View style={[surfaces.glass, styles.stat]}>
      <Text style={[styles.statValue, {color: theme.accent}]}>{value}</Text>
      <Text style={[styles.statLabel, {color: theme.textMuted}]}>{label}</Text>
    </View>
  );
}

function formatDate(value?: string | null) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const styles = StyleSheet.create({
  title: {...typography.hero, marginBottom: spacing.md},
  heroCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  heroHud: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroCopy: {
    flex: 1,
  },
  heroLabel: {...typography.label},
  heroLevel: {...typography.title, fontSize: 22, marginTop: 4},
  heroMeta: {...typography.caption, marginTop: 4},
  heroNext: {...typography.body, marginTop: spacing.sm, fontWeight: '600'},
  barCaption: {...typography.caption, marginTop: spacing.md},
  rankBlock: {marginBottom: spacing.md},
  rankTitle: {...typography.title, fontSize: 16, marginBottom: spacing.xs},
  levelRow: {flexDirection: 'row', gap: spacing.xs},
  levelChip: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
  },
  levelChipText: {...typography.title, fontSize: 16},
  levelChipHint: {...typography.caption, marginTop: 2, fontSize: 10},
  rankCaption: {...typography.caption, marginTop: spacing.xs},
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  stat: {
    width: '47%',
    flexGrow: 1,
    padding: spacing.md,
  },
  statValue: {...typography.title, fontSize: 22, color: colors.orange},
  statLabel: {...typography.label, marginTop: 4},
  section: {
    ...typography.section,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  body: {...typography.body},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  rowLabel: {...typography.body},
  rowValue: {...typography.title, fontSize: 16},
  rowHint: {...typography.caption, marginTop: 2},
  reqRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.sm,
    marginBottom: spacing.xs,
  },
  reqMark: {...typography.title, fontSize: 16, width: 20},
  statusCard: {
    padding: spacing.md,
  },
});
