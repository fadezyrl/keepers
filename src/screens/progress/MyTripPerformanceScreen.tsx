import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {
  BackHeader,
  Button,
  ErrorState,
  LoadingState,
  RemoteImage,
  Screen,
} from '../../components';
import {useCachedMyTripPerformance} from '../../hooks/useCachedQueries';
import {RootStackParamList} from '../../navigation/types';
import {spacing, surfaces, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'MyTripPerformance'>;

type ScoreRow = {
  criterionId: string;
  code?: string;
  name: string;
  dimension?: string | null;
  score: number;
  maxScore: number;
};

const DIMENSION_META: Array<{code: string; label: string}> = [
  {code: 'driving_skills', label: 'Driving Skills'},
  {code: 'respect_behaviour', label: 'Respect & Behaviour'},
];

const CODE_DIMENSION_FALLBACK: Record<string, string> = {
  driving: 'driving_skills',
  safety: 'driving_skills',
  preparedness: 'driving_skills',
  driving_consistency: 'driving_skills',
  teamwork: 'respect_behaviour',
  respect: 'respect_behaviour',
  communication: 'respect_behaviour',
  club_behaviour: 'respect_behaviour',
  responsibility: 'respect_behaviour',
};

function formatDate(value?: string | null) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function resolveDimension(score: ScoreRow): string {
  if (
    score.dimension === 'driving_skills' ||
    score.dimension === 'respect_behaviour'
  ) {
    return score.dimension;
  }
  return CODE_DIMENSION_FALLBACK[score.code || ''] || 'other';
}

function groupScores(scores: ScoreRow[]) {
  const buckets = new Map<string, ScoreRow[]>();
  scores.forEach(score => {
    const key = resolveDimension(score);
    const list = buckets.get(key) || [];
    list.push(score);
    buckets.set(key, list);
  });
  const ordered = DIMENSION_META.map(meta => ({
    ...meta,
    items: buckets.get(meta.code) || [],
  })).filter(group => group.items.length > 0);
  const leftover = buckets.get('other') || [];
  if (leftover.length) {
    ordered.push({code: 'other', label: 'Other', items: leftover});
  }
  return ordered;
}

export function MyTripPerformanceScreen({navigation, route}: Props) {
  const theme = useThemeColors();
  const query = useCachedMyTripPerformance(route.params.tripId);
  const data = query.data;

  if (query.isLoading && !data) {
    return (
      <Screen>
        <BackHeader />
        <LoadingState label="Loading trip performance..." />
      </Screen>
    );
  }

  if (query.isError || !data) {
    return (
      <Screen>
        <BackHeader />
        <ErrorState
          title="Trip unavailable"
          message="This trip is not in your history, or it could not be loaded."
          actionLabel="Retry"
          onAction={() => {
            void query.refetch();
          }}
        />
      </Screen>
    );
  }

  const {trip, attendance, rating} = data;
  const scoreGroups = rating?.scores
    ? groupScores(rating.scores as ScoreRow[])
    : [];

  return (
    <Screen
      scroll
      onRefresh={async () => {
        await query.refetch();
      }}>
      <BackHeader />
      <Text style={[styles.kicker, {color: theme.textMuted}]}>Performance</Text>
      <Text style={[styles.title, {color: theme.text}]}>{trip.title}</Text>
      <Text style={[styles.sub, {color: theme.textMuted}]}>
        {formatDate(trip.date)}
        {trip.destination ? ` · ${trip.destination}` : ''}
      </Text>

      {trip.coverImage ? (
        <View style={[surfaces.media, styles.coverWrap]}>
          <RemoteImage uri={trip.coverImage} style={styles.cover} />
        </View>
      ) : null}

      <View style={[surfaces.glass, styles.module]}>
        <Text style={[styles.section, {color: theme.textMuted}]}>Drive</Text>
        <Info label="Status" value={trip.status} theme={theme} />
        <Info
          label="Organizer"
          value={trip.organizerName || '—'}
          theme={theme}
        />
        <Info
          label="Meeting point"
          value={trip.meetingPoint || '—'}
          theme={theme}
        />
        {trip.requiredMembership ? (
          <Info
            label="Required level"
            value={trip.requiredMembership}
            theme={theme}
          />
        ) : trip.difficulty ? (
          <Info label="Difficulty" value={trip.difficulty} theme={theme} />
        ) : null}
      </View>

      {trip.status === 'completed' && attendance.attended === true ? (
        <Button
          label="Leave a review"
          onPress={() =>
            navigation.navigate('ReviewAdventure', {
              tripId: trip.id,
              tripTitle: trip.title,
            })
          }
          style={{marginBottom: spacing.md}}
        />
      ) : null}

      <View style={[surfaces.glass, styles.module]}>
        <Text style={[styles.section, {color: theme.textMuted}]}>Attendance</Text>
        <Info
          label="Your status"
          value={
            attendance.statusLabel ||
            attendance.attendanceStatus ||
            (attendance.attended === true
              ? 'Attended'
              : attendance.attended === false
                ? 'Absent'
                : attendance.status)
          }
          theme={theme}
        />
        <Info
          label="Marked"
          value={attendance.markedAt ? formatDate(attendance.markedAt) : '—'}
          theme={theme}
        />
        {attendance.notes ? (
          <Info label="Notes" value={attendance.notes} theme={theme} />
        ) : null}
      </View>

      <View style={[surfaces.glassPanel, styles.module]}>
        <Text style={[styles.section, {color: theme.textMuted}]}>Rating</Text>
        {!rating ? (
          <View style={styles.notice}>
            <Text style={[styles.noticeTitle, {color: theme.text}]}>
              Not rated yet
            </Text>
            <Text style={[styles.noticeBody, {color: theme.textMuted}]}>
              A Ranger has not submitted a rating for this drive. Scores are
              never invented when missing.
            </Text>
          </View>
        ) : (
          <>
            <Info
              label="Overall"
              value={
                rating.overall != null ? rating.overall.toFixed(1) : '—'
              }
              theme={theme}
            />
            <Info label="Ranger" value={rating.marshallName} theme={theme} />
            <Info label="Rated on" value={formatDate(rating.ratedAt)} theme={theme} />

            {scoreGroups.map(group => (
              <View key={group.code}>
                <Text
                  style={[
                    styles.section,
                    {color: theme.textMuted, marginTop: spacing.md},
                  ]}>
                  {group.label}
                </Text>
                {group.items.map(score => (
                  <View
                    key={score.criterionId}
                    style={[styles.scoreRow, {borderBottomColor: theme.border}]}>
                    <Text style={[styles.scoreName, {color: theme.text}]}>
                      {score.name}
                    </Text>
                    <Text style={[styles.scoreValue, {color: theme.text}]}>
                      {score.score}/{score.maxScore}
                    </Text>
                  </View>
                ))}
              </View>
            ))}

            {rating.feedback ? (
              <>
                <Text style={[styles.section, {color: theme.textMuted}]}>
                  Ranger feedback
                </Text>
                <Text style={[styles.feedback, {color: theme.text}]}>
                  {rating.feedback}
                </Text>
              </>
            ) : null}
          </>
        )}
      </View>
    </Screen>
  );
}

function Info({
  label,
  value,
  theme,
}: {
  label: string;
  value: string;
  theme: ReturnType<typeof useThemeColors>;
}) {
  return (
    <View style={[styles.infoRow, {borderBottomColor: theme.border}]}>
      <Text style={[styles.infoLabel, {color: theme.textMuted}]}>{label}</Text>
      <Text style={[styles.infoValue, {color: theme.text}]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: {...typography.label},
  title: {...typography.hero, fontSize: 28, marginTop: spacing.xs},
  sub: {
    ...typography.subtitle,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  coverWrap: {
    marginBottom: spacing.md,
  },
  cover: {
    width: '100%',
    height: 180,
  },
  module: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  section: {
    ...typography.section,
    marginBottom: spacing.sm,
  },
  infoRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoLabel: {...typography.label},
  infoValue: {...typography.body, marginTop: 4},
  notice: {
    paddingTop: spacing.xs,
  },
  noticeTitle: {...typography.title, fontSize: 16},
  noticeBody: {...typography.body, marginTop: spacing.xs},
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  scoreName: {...typography.body},
  scoreValue: {...typography.title, fontSize: 16},
  feedback: {...typography.body},
});
