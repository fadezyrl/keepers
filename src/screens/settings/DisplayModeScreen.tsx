import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {BackHeader, Icon, Screen} from '../../components';
import {useApp} from '../../context/AppContext';
import {colors, radii, spacing, surfaces, typography, useThemeColors} from '../../theme';
import {DisplayMode} from '../../types';

const modes: {key: DisplayMode; label: string; description: string}[] = [
  {
    key: 'light',
    label: 'Light Mode',
    description: 'Warm sand surfaces with Keepers orange accents.',
  },
  {
    key: 'dark',
    label: 'Dark Mode',
    description: 'Charcoal canvas with safety orange accents — Keepers brand.',
  },
];

export function DisplayModeScreen() {
  const theme = useThemeColors();
  const {displayMode, setDisplayMode} = useApp();

  return (
    <Screen scroll>
      <BackHeader />
      <Text style={[styles.kicker, {color: theme.textMuted}]}>Appearance</Text>
      <Text style={[styles.title, {color: theme.text}]}>Display Mode</Text>
      <Text style={[styles.sub, {color: theme.textMuted}]}>
        Choose how Keepers Adventure looks across every screen. Your preference
        is saved on this device.
      </Text>

      <View style={[surfaces.glass, styles.list]}>
        {modes.map((mode, index) => {
          const active = displayMode === mode.key;
          return (
            <Pressable
              key={mode.key}
              accessibilityRole="button"
              accessibilityState={{selected: active}}
              onPress={() => setDisplayMode(mode.key)}
              style={({pressed}) => [
                styles.row,
                index < modes.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.border,
                },
                pressed && {opacity: 0.75},
              ]}>
              <View style={{flex: 1}}>
                <Text
                  style={[
                    styles.label,
                    {color: active ? colors.orange : theme.text},
                  ]}>
                  {mode.label}
                </Text>
                <Text style={[styles.desc, {color: theme.textMuted}]}>
                  {mode.description}
                </Text>
              </View>
              <View
                style={[
                  styles.check,
                  {
                    borderColor: active ? colors.orange : theme.border,
                    backgroundColor: active ? colors.orange : 'transparent',
                  },
                ]}>
                {active ? (
                  <Icon name="check" size={14} color={theme.white} />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {...typography.label},
  title: {...typography.hero, fontSize: 28, marginTop: spacing.xs},
  sub: {
    ...typography.subtitle,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  list: {
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  label: {...typography.title, fontSize: 16},
  desc: {...typography.caption, marginTop: 4},
  check: {
    width: 24,
    height: 24,
    borderWidth: 1,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
