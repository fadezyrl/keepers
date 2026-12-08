import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {colors, typography} from '../theme';

/** Circular HUD ring — Vision 2030 progress / level indicator. */
export function ProgressRing({
  progress,
  size = 120,
  stroke = 8,
  label,
  caption,
  trackColor = 'rgba(255,255,255,0.12)',
  fillColor = colors.orange,
}: {
  /** 0–1 */
  progress: number;
  size?: number;
  stroke?: number;
  label?: string;
  caption?: string;
  trackColor?: string;
  fillColor?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(progress, 1));

  return (
    <View style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={fillColor}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - clamped)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {label ? (
        <Text style={[styles.label, {fontSize: size * 0.18}]} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
      {caption ? (
        <Text style={[styles.caption, {fontSize: Math.max(9, size * 0.09)}]} numberOfLines={1}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    ...typography.title,
    color: colors.ivory,
    fontWeight: '700',
    textAlign: 'center',
  },
  caption: {
    ...typography.label,
    color: colors.greige,
    marginTop: 2,
    letterSpacing: 1,
    textAlign: 'center',
  },
});
