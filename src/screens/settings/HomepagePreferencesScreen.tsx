import React, {useState} from 'react';
import {StyleSheet, Switch, Text, View} from 'react-native';
import {BackHeader, Screen} from '../../components';
import {useApp} from '../../context/AppContext';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type PrefKey =
  | 'showAnnouncements'
  | 'showSponsors'
  | 'showFeatured'
  | 'showStats'
  | 'showGallery';

const ROWS: Array<{key: PrefKey; label: string; hint: string}> = [
  {
    key: 'showAnnouncements',
    label: 'Announcements',
    hint: 'Club announcements on Discover',
  },
  {
    key: 'showSponsors',
    label: 'Sponsors',
    hint: 'Partner strip on Discover',
  },
  {
    key: 'showFeatured',
    label: 'Featured adventures',
    hint: 'Highlighted upcoming drive',
  },
  {
    key: 'showStats',
    label: 'My stats',
    hint: 'Completed and upcoming counts',
  },
  {
    key: 'showGallery',
    label: 'Gallery highlights',
    hint: 'Reserved for gallery module on home',
  },
];

export function HomepagePreferencesScreen() {
  const theme = useThemeColors();
  const {user, updateProfile} = useApp();
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState({
    showAnnouncements: user.homepagePreferences?.showAnnouncements !== false,
    showSponsors: user.homepagePreferences?.showSponsors !== false,
    showFeatured: user.homepagePreferences?.showFeatured !== false,
    showStats: user.homepagePreferences?.showStats !== false,
    showGallery: user.homepagePreferences?.showGallery !== false,
  });

  const toggle = async (key: PrefKey, value: boolean) => {
    const next = {...prefs, [key]: value};
    setPrefs(next);
    setSaving(true);
    try {
      await updateProfile({
        ...user,
        homepagePreferences: next,
      });
    } catch {
      setPrefs(prefs);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scroll>
      <BackHeader title="Profile" />
      <Text style={[styles.title, {color: theme.text}]}>Home preferences</Text>
      <Text style={[styles.lead, {color: theme.textMuted}]}>
        Choose which Discover sections appear for you. Changes save immediately.
      </Text>

      <View style={[surfaces.glass, styles.card]}>
        {ROWS.map((row, index) => (
          <View
            key={row.key}
            style={[
              styles.row,
              index < ROWS.length - 1 && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: theme.border,
              },
            ]}>
            <View style={styles.copy}>
              <Text style={[styles.label, {color: theme.text}]}>{row.label}</Text>
              <Text style={[styles.hint, {color: theme.textMuted}]}>
                {row.hint}
              </Text>
            </View>
            <Switch
              value={prefs[row.key]}
              disabled={saving}
              onValueChange={value => toggle(row.key, value)}
              trackColor={{false: theme.border, true: colors.orange}}
              thumbColor={theme.bg}
            />
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.title,
    fontSize: 24,
    marginBottom: spacing.sm,
  },
  lead: {
    ...typography.subtitle,
    marginBottom: spacing.lg,
  },
  card: {
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  copy: {flex: 1},
  label: {
    ...typography.title,
    fontSize: 15,
  },
  hint: {
    ...typography.caption,
    marginTop: 4,
  },
});
