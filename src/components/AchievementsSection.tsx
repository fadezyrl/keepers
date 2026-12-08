import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors, spacing, surfaces, typography, useThemeColors} from '../theme';

type AchievementItem = {
  id: string;
  awardedAt?: string;
  achievement: {
    title: string;
    description?: string | null;
    achievementType?: string | null;
  };
};

type Props = {
  items?: AchievementItem[] | null;
  title?: string;
};

function formatDate(value?: string) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function AchievementsSection({
  items,
  title = 'Achievements',
}: Props) {
  const theme = useThemeColors();
  const list = items || [];

  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, {color: theme.textMuted}]}>{title}</Text>
      {list.length === 0 ? (
        <Text style={[styles.empty, {color: theme.textMuted}]}>
          Badges appear here after approved driving-level or club-role promotions.
        </Text>
      ) : (
        <View style={[surfaces.glass, styles.list]}>
          {list.map((item, index) => (
            <View
              key={item.id}
              style={[
                styles.row,
                index < list.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.border,
                },
              ]}>
              <Text style={[styles.mark, {color: colors.orange}]}>★</Text>
              <View style={{flex: 1}}>
                <Text style={[styles.badgeTitle, {color: theme.text}]}>
                  {item.achievement.title}
                </Text>
                <Text style={[styles.meta, {color: theme.textMuted}]}>
                  {item.achievement.achievementType === 'club_role'
                    ? 'Club role'
                    : 'Driving level'}
                  {item.awardedAt ? ` · ${formatDate(item.awardedAt)}` : ''}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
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
    marginBottom: spacing.sm,
  },
  empty: {
    ...typography.body,
  },
  list: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  mark: {
    fontSize: 20,
  },
  badgeTitle: {
    ...typography.title,
    fontSize: 16,
  },
  meta: {
    ...typography.caption,
    marginTop: 2,
  },
});
