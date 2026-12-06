import React from 'react';
import {StyleSheet, Text, View, ViewStyle} from 'react-native';
import {
  normalizeTripCategories,
  TRIP_CATEGORY_VISUAL,
  TripCategory,
} from '../constants/tripCategories';
import {colors, typography} from '../theme';

type Props = {
  categories?: string[] | null;
  category?: string | null;
  maxVisible?: number;
  style?: ViewStyle;
};

export function CategoryBadges({
  categories,
  category,
  maxVisible = 3,
  style,
}: Props) {
  const items = normalizeTripCategories(categories, category);
  if (!items.length) {
    return null;
  }

  const visible = items.slice(0, maxVisible);
  const overflow = items.length - visible.length;

  return (
    <View style={[styles.row, style]}>
      {visible.map(name => {
        const visual = TRIP_CATEGORY_VISUAL[name as TripCategory];
        return (
          <View
            key={name}
            style={[
              styles.badge,
              {borderColor: visual?.accent || colors.stone},
            ]}>
            <Text style={styles.badgeText} numberOfLines={1}>
              {name}
            </Text>
          </View>
        );
      })}
      {overflow > 0 ? (
        <View style={[styles.badge, styles.more]}>
          <Text style={styles.badgeText}>+{overflow}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: 160,
  },
  more: {
    borderColor: colors.stone,
  },
  badgeText: {
    ...typography.caption,
    color: colors.ivory,
    letterSpacing: 0.4,
    fontSize: 11,
  },
});
