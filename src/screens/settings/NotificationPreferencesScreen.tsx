import React, {useState} from 'react';
import {StyleSheet, Switch, Text, View} from 'react-native';
import {BackHeader, Screen} from '../../components';
import {useApp} from '../../context/AppContext';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type PrefKey =
  | 'trips'
  | 'events'
  | 'club'
  | 'registrations'
  | 'ratings'
  | 'community'
  | 'rewards'
  | 'marketplace'
  | 'academy';

const ROWS: Array<{key: PrefKey; label: string; hint: string}> = [
  {
    key: 'trips',
    label: 'Trip updates',
    hint: 'Published, cancelled or schedule changes',
  },
  {
    key: 'registrations',
    label: 'Registration updates',
    hint: 'Approvals, rejections and join alerts',
  },
  {
    key: 'ratings',
    label: 'Ratings & membership',
    hint: 'Ratings and upgrade decisions',
  },
  {
    key: 'events',
    label: 'Events',
    hint: 'Club event reminders',
  },
  {
    key: 'club',
    label: 'Club announcements',
    hint: 'Broadcast news from Keepers',
  },
  {
    key: 'community',
    label: 'Community',
    hint: 'Follows, reactions and comments on your posts',
  },
  {
    key: 'academy',
    label: 'Academy',
    hint: 'Course completion and certificate alerts',
  },
  {
    key: 'rewards',
    label: 'Rewards',
    hint: 'Redemption and fulfillment updates',
  },
  {
    key: 'marketplace',
    label: 'Marketplace',
    hint: 'Order and listing status updates',
  },
];

export function NotificationPreferencesScreen() {
  const theme = useThemeColors();
  const {user, updateProfile} = useApp();
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState({
    trips: user.notificationPrefs?.trips !== false,
    events: user.notificationPrefs?.events !== false,
    club: user.notificationPrefs?.club !== false,
    registrations: user.notificationPrefs?.registrations !== false,
    ratings: user.notificationPrefs?.ratings !== false,
    community: user.notificationPrefs?.community !== false,
    rewards: user.notificationPrefs?.rewards !== false,
    marketplace: user.notificationPrefs?.marketplace !== false,
    academy: user.notificationPrefs?.academy !== false,
  });

  const toggle = async (key: PrefKey, value: boolean) => {
    const previous = prefs;
    const next = {...prefs, [key]: value};
    setPrefs(next);
    setSaving(true);
    try {
      await updateProfile({
        ...user,
        notificationPrefs: next,
      });
    } catch {
      setPrefs(previous);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scroll>
      <BackHeader title="Profile" />
      <Text style={[styles.title, {color: theme.text}]}>Notifications</Text>

      <Text style={[styles.lead, {color: theme.textMuted}]}>
        Choose which push alerts you want. Account security notices stay on.
        In-app history remains available even when push is off.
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
              <Text style={[styles.hint, {color: theme.textMuted}]}>{row.hint}</Text>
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
