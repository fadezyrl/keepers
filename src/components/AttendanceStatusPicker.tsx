import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {spacing, typography, useThemeColors} from '../theme';
import {
  ATTENDANCE_STATUS_OPTIONS,
  AttendanceStatus,
} from '../utils/attendanceStatus';

type Props = {
  value?: AttendanceStatus | null;
  onChange: (status: AttendanceStatus) => void;
  disabled?: boolean;
  compact?: boolean;
};

export function AttendanceStatusPicker({
  value,
  onChange,
  disabled,
  compact,
}: Props) {
  const theme = useThemeColors();

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      {ATTENDANCE_STATUS_OPTIONS.map(option => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{selected, disabled: Boolean(disabled)}}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={({pressed}) => [
              styles.chip,
              {
                borderColor: selected ? theme.text : theme.border,
                backgroundColor: selected ? theme.text : theme.surface,
              },
              pressed && !disabled && {opacity: 0.85},
              disabled && {opacity: 0.5},
            ]}>
            <Text
              style={[
                styles.chipText,
                {color: selected ? theme.onInverse || theme.bg : theme.text},
              ]}>
              {compact ? option.shortLabel : option.label}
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
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  wrapCompact: {
    gap: 6,
  },
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
