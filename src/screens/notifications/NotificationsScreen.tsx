import React, {useCallback, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {BackHeader, Button, EmptyState, Icon, Screen} from '../../components';
import {useApp} from '../../context/AppContext';
import {navigateFromNotification} from '../../notifications/navigationFromPush';
import {
  colors,
  spacing,
  surfaces,
  typography,
  useThemeColors,
} from '../../theme';
import {NotificationType} from '../../types';

const typeIcon: Record<
  NotificationType,
  'trips' | 'check' | 'calendar' | 'bell' | 'about' | 'star'
> = {
  trip: 'trips',
  registration: 'check',
  reminder: 'calendar',
  event: 'star',
  club: 'about',
  admin: 'bell',
  upgrade: 'star',
  announcement: 'about',
};

function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function NotificationsScreen() {
  const theme = useThemeColors();
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    refreshNotificationsQuiet,
  } = useApp();
  const [error, setError] = useState<string | null>(null);

  const onRefresh = useCallback(async () => {
    setError(null);
    try {
      await refreshNotificationsQuiet();
    } catch {
      setError('Could not refresh notifications. Pull to try again.');
    }
  }, [refreshNotificationsQuiet]);

  const onOpen = useCallback(
    (id: string, data?: Record<string, unknown>, type?: string) => {
      markNotificationRead(id);
      navigateFromNotification(data, type);
    },
    [markNotificationRead],
  );

  return (
    <Screen scroll onRefresh={onRefresh}>
      <BackHeader />
      <Text style={[styles.kicker, {color: theme.textMuted}]}>Inbox</Text>
      <Text style={[styles.title, {color: theme.text}]}>Notifications</Text>

      {error ? (
        <Text style={[styles.error, {color: theme.textMuted}]}>{error}</Text>
      ) : null}

      {notifications.length > 0 ? (
        <Button
          label="Mark all as read"
          onPress={markAllNotificationsRead}
          variant="ghost"
          style={styles.markAll}
        />
      ) : null}

      {notifications.length === 0 ? (
        <EmptyState
          title="You're all caught up"
          message="Trip alerts, registration updates and club news show up here."
        />
      ) : (
        <View style={[surfaces.glass, styles.list]}>
          {notifications.map((item, index) => (
            <Pressable
              key={item.id}
              style={[
                styles.row,
                index < notifications.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.border,
                },
                !item.read && {backgroundColor: 'rgba(255,107,0,0.08)'},
              ]}
              onPress={() => onOpen(item.id, item.data, item.type)}>
              <View style={[surfaces.iconBtn, styles.iconWrap]}>
                <Icon
                  name={typeIcon[item.type] || 'bell'}
                  size={18}
                  color={!item.read ? colors.orange : theme.text}
                />
              </View>
              <View style={styles.body}>
                <Text style={[styles.itemTitle, {color: theme.text}]}>
                  {item.title}
                </Text>
                <Text style={[styles.itemBody, {color: theme.textMuted}]}>
                  {item.body}
                </Text>
                <Text style={[styles.time, {color: theme.textMuted}]}>
                  {formatTimestamp(item.timestamp)}
                </Text>
              </View>
              {!item.read ? (
                <View style={[styles.dot, {backgroundColor: colors.orange}]} />
              ) : null}
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    ...typography.label,
  },
  title: {
    ...typography.hero,
    fontSize: 24,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  markAll: {
    alignSelf: 'flex-end',
    minHeight: 40,
    marginBottom: spacing.sm,
  },
  error: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  list: {
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
  },
  body: {flex: 1},
  itemTitle: {
    ...typography.title,
    fontSize: 15,
  },
  itemBody: {
    ...typography.caption,
    marginTop: 4,
  },
  time: {
    ...typography.caption,
    marginTop: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
});
