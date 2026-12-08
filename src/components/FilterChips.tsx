import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {spacing, typography, useThemeColors} from '../theme';
import {TripsTab} from '../types';

const options: {key: TripsTab; label: string}[] = [
  {key: 'upcoming', label: 'Upcoming'},
  {key: 'calendar', label: 'Calendar'},
  {key: 'mine', label: 'My Trips'},
];

interface FilterChipsProps {
  value: TripsTab;
  onChange: (value: TripsTab) => void;
}

export function FilterChips({value, onChange}: FilterChipsProps) {
  const theme = useThemeColors();

  return (
    <View style={[styles.row, {borderBottomColor: theme.border}]}>
      {options.map(option => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            accessibilityRole="tab"
            accessibilityState={{selected: active}}
            accessibilityLabel={option.label}
            style={[
              styles.chip,
              active && {borderBottomColor: theme.accent},
            ]}>
            <Text
              style={[
                styles.label,
                {
                  color: active ? theme.accent : theme.textMuted,
                  fontWeight: active ? '500' : '400',
                },
              ]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.md,
  },
  chip: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: 'transparent',
    marginBottom: -StyleSheet.hairlineWidth,
  },
  label: {
    ...typography.label,
    letterSpacing: 1.4,
    fontSize: 10,
  },
});
