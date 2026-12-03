import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {spacing, typography, useThemeColors} from '../theme';

type Props = {
  value: number;
  onChange?: (value: number) => void;
  size?: number;
  label?: string;
  disabled?: boolean;
};

export function StarRating({
  value,
  onChange,
  size = 28,
  label,
  disabled = false,
}: Props) {
  const theme = useThemeColors();
  const interactive = Boolean(onChange) && !disabled;

  return (
    <View style={styles.wrap} accessibilityRole="adjustable">
      {label ? (
        <Text style={[styles.label, {color: theme.textMuted}]}>{label}</Text>
      ) : null}
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map(n => {
          const active = n <= value;
          return (
            <Pressable
              key={n}
              disabled={!interactive}
              onPress={() => onChange?.(n)}
              accessibilityRole="button"
              accessibilityLabel={`${n} star${n === 1 ? '' : 's'}`}
              accessibilityState={{selected: active, disabled: !interactive}}
              hitSlop={6}
              style={styles.starHit}>
              <Text
                style={{
                  fontSize: size,
                  color: active ? theme.text : theme.border,
                  lineHeight: size + 4,
                }}>
                ★
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  starHit: {
    paddingHorizontal: 2,
  },
});
