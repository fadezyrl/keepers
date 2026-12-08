import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors, typography} from '../theme';
import {TripStatus} from '../types';
import {statusPillLabel} from '../utils/tripPresentation';

export function StatusPill({
  status,
  tone = 'light',
  label,
}: {
  status: TripStatus;
  tone?: 'light' | 'dark';
  label?: string;
}) {
  const dark = tone === 'dark';
  return (
    <View style={[styles.pill, dark && styles.pillDark]}>
      <Text style={[styles.text, dark && styles.textDark]}>
        {label || statusPillLabel(status)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.2)',
    backgroundColor: 'rgba(245,245,245,0.92)',
  },
  pillDark: {
    borderColor: 'rgba(255,107,0,0.45)',
    backgroundColor: 'rgba(18,18,18,0.72)',
  },
  text: {
    ...typography.label,
    fontSize: 10,
    color: colors.black,
    letterSpacing: 1.6,
  },
  textDark: {
    color: colors.orange,
  },
});
