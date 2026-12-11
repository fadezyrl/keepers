import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {colors, spacing, typography, useThemeColors} from '../../theme';
import type {MarketplaceSegment} from './marketplaceFormat';

const SEGMENTS: Array<{key: MarketplaceSegment; label: string}> = [
  {key: 'buy', label: 'Buy'},
  {key: 'sell', label: 'Sell'},
  {key: 'mine', label: 'My Listings'},
];

type Props = {
  active: MarketplaceSegment;
  onChange: (segment: MarketplaceSegment) => void;
};

export function MarketplaceSegmentBar({active, onChange}: Props) {
  const theme = useThemeColors();
  return (
    <View
      style={[
        styles.wrap,
        {backgroundColor: theme.bgMuted, borderColor: theme.border},
      ]}>
      {SEGMENTS.map(seg => {
        const isActive = seg.key === active;
        return (
          <Pressable
            key={seg.key}
            accessibilityRole="button"
            accessibilityState={{selected: isActive}}
            onPress={() => onChange(seg.key)}
            style={[
              styles.item,
              isActive && {backgroundColor: colors.orange},
            ]}>
            <Text
              style={[
                styles.label,
                {color: isActive ? colors.ivory : theme.text},
              ]}>
              {seg.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    gap: 3,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  label: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 13,
  },
});
