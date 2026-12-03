import React, {useMemo} from 'react';
import {Animated, StyleSheet, Text, View} from 'react-native';
import {Avatar} from './Avatar';
import {spacing, typography, useThemeColors} from '../theme';
import {
  ConvoyEntry,
  TripConvoy,
  isCurrentMember,
  roleLabel,
} from '../utils/convoyOrder';

type Props = {
  convoy: TripConvoy | null;
  loading?: boolean;
  error?: string | null;
  currentUserId?: string | null;
  compact?: boolean;
};

const LineSkeleton = ({width}: {width: `${number}%` | number}) => {
  const theme = useThemeColors();
  const opacity = React.useRef(new Animated.Value(0.35)).current;
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.85,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      style={[
        styles.skeletonLine,
        {width, backgroundColor: theme.border, opacity},
      ]}
    />
  );
};

const ConvoyRow = ({
  entry,
  highlight,
  railColor,
}: {
  entry: ConvoyEntry;
  highlight: boolean;
  railColor: string;
}) => {
  const theme = useThemeColors();
  const label = roleLabel(entry.role, entry.position);
  const marker =
    entry.role === 'leader' ? 'L' : entry.role === 'support' ? 'S' : String(entry.position);

  return (
    <View
      style={[
        styles.row,
        highlight && {
          backgroundColor: theme.bgMuted,
          borderColor: theme.text,
        },
      ]}
      accessibilityLabel={`${label}: ${entry.member.name}`}>
      <View style={styles.railCol}>
        <View style={[styles.railDot, {borderColor: railColor, backgroundColor: theme.surface}]}>
          <Text style={[styles.railMark, {color: theme.text}]}>{marker}</Text>
        </View>
        <View style={[styles.railLine, {backgroundColor: theme.border}]} />
      </View>
      <Avatar uri={entry.member.avatar || ''} size={44} />
      <View style={styles.copy}>
        <Text style={[styles.role, {color: theme.textMuted}]}>{label}</Text>
        <Text style={[styles.name, {color: theme.text}]} numberOfLines={1}>
          {entry.member.name}
          {highlight ? ' · You' : ''}
        </Text>
        {entry.member.membershipLevel ? (
          <Text style={[styles.level, {color: theme.textMuted}]} numberOfLines={1}>
            {entry.member.membershipLevel}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

export function ConvoySection({
  convoy,
  loading,
  error,
  currentUserId,
  compact = false,
}: Props) {
  const theme = useThemeColors();

  const sections = useMemo(() => {
    if (!convoy) return [] as Array<{title: string; entries: ConvoyEntry[]}>;
    return [
      {
        title: 'Leader',
        entries: convoy.leader ? [convoy.leader] : [],
      },
      {
        title: 'Support',
        entries: convoy.support ? [convoy.support] : [],
      },
      {
        title: 'Convoy lineup',
        entries: convoy.drivers,
      },
    ];
  }, [convoy]);

  if (loading && !convoy) {
    return (
      <View style={styles.wrap}>
        <Text style={[styles.eyebrow, {color: theme.textMuted}]}>Convoy</Text>
        <LineSkeleton width="40%" />
        <View style={{height: spacing.sm}} />
        <LineSkeleton width="90%" />
        <View style={{height: spacing.sm}} />
        <LineSkeleton width="75%" />
      </View>
    );
  }

  if (error && !convoy) {
    return (
      <View style={styles.wrap}>
        <Text style={[styles.eyebrow, {color: theme.textMuted}]}>Convoy</Text>
        <Text style={[styles.empty, {color: theme.textMuted}]}>{error}</Text>
      </View>
    );
  }

  if (!convoy || convoy.totalMembers === 0) {
    return (
      <View style={styles.wrap}>
        <Text style={[styles.eyebrow, {color: theme.textMuted}]}>Convoy</Text>
        <Text style={[styles.empty, {color: theme.textMuted}]}>
          Convoy lineup will appear once the drive has registered members.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <View style={styles.headerRow}>
        <Text style={[styles.eyebrow, {color: theme.textMuted}]}>Convoy</Text>
        <Text style={[styles.count, {color: theme.textMuted}]}>
          {convoy.totalMembers} active
        </Text>
      </View>
      {convoy.myPosition ? (
        <Text style={[styles.youBanner, {color: theme.text, borderColor: theme.border}]}>
          Your position · {convoy.myPosition.label}
        </Text>
      ) : null}

      {sections.map(section => (
        <View key={section.title} style={styles.block}>
          <Text style={[styles.blockTitle, {color: theme.textMuted}]}>
            {section.title}
          </Text>
          {section.entries.length === 0 ? (
            <Text style={[styles.emptySoft, {color: theme.textMuted}]}>
              {section.title === 'Support'
                ? 'No Support assigned yet'
                : section.title === 'Leader'
                  ? 'Leader not set'
                  : 'No drivers in lineup yet'}
            </Text>
          ) : (
            section.entries.map(entry => (
              <ConvoyRow
                key={`${entry.role}-${entry.member.id}`}
                entry={entry}
                highlight={isCurrentMember(entry, currentUserId)}
                railColor={theme.text}
              />
            ))
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: spacing.lg,
  },
  wrapCompact: {
    marginTop: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  eyebrow: {
    ...typography.label,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    fontSize: 11,
  },
  count: {
    ...typography.caption,
  },
  youBanner: {
    ...typography.caption,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    alignSelf: 'flex-start',
    marginBottom: spacing.md,
  },
  block: {
    marginBottom: spacing.md,
  },
  blockTitle: {
    ...typography.label,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontSize: 10,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
    marginBottom: 2,
  },
  railCol: {
    width: 28,
    alignItems: 'center',
  },
  railDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railMark: {
    ...typography.label,
    fontSize: 10,
  },
  railLine: {
    width: 1,
    flex: 1,
    minHeight: 10,
    marginTop: 2,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  role: {
    ...typography.caption,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontSize: 10,
  },
  name: {
    ...typography.body,
    fontWeight: '600',
  },
  level: {
    ...typography.caption,
    marginTop: 1,
  },
  empty: {
    ...typography.body,
    marginTop: spacing.xs,
  },
  emptySoft: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  skeletonLine: {
    height: 14,
    borderRadius: 8,
    marginTop: 8,
  },
});
