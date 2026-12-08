import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {colors, spacing, typography, useThemeColors} from '../theme';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'light' | 'dark';
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
  tone = 'light',
}: SectionHeaderProps) {
  const theme = useThemeColors();
  const dark = tone === 'dark';

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.accent} />
        <View style={styles.textCol}>
          <Text
            style={[
              styles.title,
              {color: dark ? colors.ivory : theme.text},
            ]}>
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.subtitle,
                {color: dark ? colors.greige : theme.textMuted},
              ]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {actionLabel && onAction ? (
          <Pressable onPress={onAction} hitSlop={8}>
            <Text style={[styles.action, {color: theme.accent}]}>
              {actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md,
    marginTop: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  accent: {
    width: 3,
    alignSelf: 'stretch',
    minHeight: 18,
    borderRadius: 999,
    backgroundColor: colors.orange,
  },
  textCol: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  title: {
    ...typography.section,
    letterSpacing: 1.2,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 4,
  },
  action: {
    ...typography.label,
    letterSpacing: 0.8,
    textTransform: 'none',
    fontSize: 12,
  },
});
