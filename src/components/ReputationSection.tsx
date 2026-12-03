import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {spacing, typography, useThemeColors} from '../theme';

export type ReputationPillar = {
  code: string;
  label: string;
  average?: number | null;
  percentage?: number | null;
  sampleSize?: number;
  criteria?: Array<{
    code: string;
    name: string;
    average: number | null;
    sampleSize: number;
  }>;
  breakdown?: {
    early: number;
    onTime: number;
    late: number;
    absent: number;
    excused: number;
  };
};

type Props = {
  reputation?: {
    drivingSkills?: ReputationPillar | null;
    respectBehaviour?: ReputationPillar | null;
    attendancePunctuality?: ReputationPillar | null;
  } | null;
  title?: string;
  compact?: boolean;
};

const formatAvg = (value?: number | null) =>
  value == null || Number.isNaN(Number(value)) ? '—' : Number(value).toFixed(1);

function Meter({
  value,
  max = 5,
  theme,
}: {
  value: number | null | undefined;
  max?: number;
  theme: ReturnType<typeof useThemeColors>;
}) {
  const pct =
    value == null || max <= 0
      ? 0
      : Math.max(0, Math.min(100, (Number(value) / max) * 100));
  return (
    <View style={[styles.meterTrack, {backgroundColor: theme.border}]}>
      <View
        style={[
          styles.meterFill,
          {width: `${pct}%`, backgroundColor: theme.text},
        ]}
      />
    </View>
  );
}

function PillarBlock({
  pillar,
  kind,
  theme,
  compact,
}: {
  pillar: ReputationPillar;
  kind: 'rated' | 'attendance';
  theme: ReturnType<typeof useThemeColors>;
  compact?: boolean;
}) {
  const headline =
    kind === 'attendance'
      ? pillar.percentage == null
        ? '—'
        : `${pillar.percentage}%`
      : formatAvg(pillar.average);

  return (
    <View style={styles.pillar}>
      <Text style={[styles.pillarLabel, {color: theme.textMuted}]}>
        {pillar.label}
      </Text>
      <View style={styles.pillarHead}>
        <Text style={[styles.pillarValue, {color: theme.text}]}>{headline}</Text>
        <Text style={[styles.pillarMeta, {color: theme.textMuted}]}>
          {kind === 'attendance'
            ? pillar.sampleSize
              ? `${pillar.sampleSize} marked`
              : 'No marks yet'
            : pillar.sampleSize
              ? `${pillar.sampleSize} rated`
              : 'No ratings yet'}
        </Text>
      </View>
      {kind === 'rated' ? (
        <Meter value={pillar.average} theme={theme} />
      ) : (
        <Meter value={pillar.percentage} max={100} theme={theme} />
      )}

      {!compact && kind === 'rated' && pillar.criteria?.length ? (
        <View style={styles.criteriaList}>
          {pillar.criteria.map(item => (
            <View key={item.code} style={styles.criteriaRow}>
              <Text style={[styles.criteriaName, {color: theme.text}]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.criteriaAvg, {color: theme.textMuted}]}>
                {item.sampleSize > 0 ? formatAvg(item.average) : '—'}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {!compact && kind === 'attendance' && pillar.breakdown ? (
        <View style={styles.breakdownGrid}>
          {(
            [
              ['Early', pillar.breakdown.early],
              ['On time', pillar.breakdown.onTime],
              ['Late', pillar.breakdown.late],
              ['Absent', pillar.breakdown.absent],
              ['Excused', pillar.breakdown.excused],
            ] as Array<[string, number]>
          ).map(([label, value]) => (
            <View key={label} style={styles.breakdownItem}>
              <Text style={[styles.breakdownValue, {color: theme.text}]}>
                {value}
              </Text>
              <Text style={[styles.breakdownLabel, {color: theme.textMuted}]}>
                {label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function ReputationSection({
  reputation,
  title = 'Performance',
  compact = false,
}: Props) {
  const theme = useThemeColors();
  const driving = reputation?.drivingSkills;
  const respect = reputation?.respectBehaviour;
  const attendance = reputation?.attendancePunctuality;

  if (!driving && !respect && !attendance) {
    return (
      <View style={styles.wrap}>
        <Text style={[styles.title, {color: theme.textMuted}]}>{title}</Text>
        <Text style={[styles.empty, {color: theme.textMuted}]}>
          Performance appears after Marshall ratings and attendance marks.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, {color: theme.textMuted}]}>{title}</Text>
      <Text style={[styles.hint, {color: theme.textMuted}]}>
        Driving and respect come from Marshall trip ratings. Punctuality is
        derived from attendance — excused absences do not count toward completed
        drives.
      </Text>
      {driving ? (
        <PillarBlock pillar={driving} kind="rated" theme={theme} compact={compact} />
      ) : null}
      {respect ? (
        <PillarBlock pillar={respect} kind="rated" theme={theme} compact={compact} />
      ) : null}
      {attendance ? (
        <PillarBlock
          pillar={attendance}
          kind="attendance"
          theme={theme}
          compact={compact}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: spacing.lg,
  },
  title: {
    ...typography.label,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    fontSize: 11,
  },
  hint: {
    ...typography.caption,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  empty: {
    ...typography.body,
    marginTop: spacing.sm,
  },
  pillar: {
    marginBottom: spacing.lg,
  },
  pillarLabel: {
    ...typography.label,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontSize: 10,
  },
  pillarHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  pillarValue: {
    ...typography.hero,
    fontSize: 28,
  },
  pillarMeta: {
    ...typography.caption,
  },
  meterTrack: {
    height: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  meterFill: {
    height: 3,
    borderRadius: 999,
  },
  criteriaList: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  criteriaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  criteriaName: {
    ...typography.body,
    flex: 1,
  },
  criteriaAvg: {
    ...typography.caption,
  },
  breakdownGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  breakdownItem: {
    minWidth: '28%',
  },
  breakdownValue: {
    ...typography.title,
    fontSize: 18,
  },
  breakdownLabel: {
    ...typography.caption,
  },
});
