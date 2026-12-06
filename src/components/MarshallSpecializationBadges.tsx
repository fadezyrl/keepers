import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {Icon} from './Icon';
import {spacing, typography} from '../theme';
import {
  MarshallSpecialization,
  specializationAccent,
  specializationIcon,
} from '../utils/marshallSpecializations';

type Props = {
  items?: MarshallSpecialization[] | null;
  maxVisible?: number;
};

export function MarshallSpecializationBadges({items, maxVisible}: Props) {
  const list = items || [];
  if (!list.length) return null;
  const visible =
    maxVisible && list.length > maxVisible ? list.slice(0, maxVisible) : list;
  const overflow =
    maxVisible && list.length > maxVisible ? list.length - maxVisible : 0;

  return (
    <View style={styles.wrap} accessibilityRole="text">
      {visible.map(spec => {
        const accent = specializationAccent(spec.accentToken);
        return (
          <View
            key={spec.code}
            style={[
              styles.badge,
              {
                backgroundColor: accent.bg,
                borderColor: accent.border,
              },
            ]}
            accessibilityLabel={spec.name}>
            <Icon
              name={specializationIcon(spec.iconKey)}
              size={12}
              color={accent.fg}
              strokeWidth={1.8}
            />
            <Text style={[styles.label, {color: accent.fg}]} numberOfLines={1}>
              {spec.name}
            </Text>
          </View>
        );
      })}
      {overflow > 0 ? (
        <View style={[styles.badge, styles.more]}>
          <Text style={styles.moreLabel}>+{overflow}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
    flexShrink: 1,
  },
  more: {
    backgroundColor: 'rgba(169, 164, 155, 0.18)',
    borderColor: 'rgba(169, 164, 155, 0.4)',
  },
  moreLabel: {
    ...typography.caption,
    fontWeight: '600',
    color: '#5c574f',
  },
});
