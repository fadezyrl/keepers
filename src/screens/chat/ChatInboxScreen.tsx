import React, {useCallback, useRef, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {
  BackHeader,
  EmptyState,
  ErrorState,
  RemoteImage,
  Screen,
} from '../../components';
import {hydrateInbox, syncInbox} from '../../chat/chatSync';
import {ChatInboxItem} from '../../chat/types';
import {RootStackParamList} from '../../navigation/types';
import {spacing, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatInbox'>;

export function ChatInboxScreen({navigation}: Props) {
  const theme = useThemeColors();
  const [items, setItems] = useState<ChatInboxItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [initialSyncDone, setInitialSyncDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const syncGen = useRef(0);

  const refresh = useCallback(async (opts: {background?: boolean} = {}) => {
    const gen = ++syncGen.current;
    if (!opts.background) setSyncing(true);
    setError(null);
    try {
      const next = await syncInbox();
      if (gen !== syncGen.current) return;
      setItems(next);
    } catch (err) {
      if (gen !== syncGen.current) return;
      // Keep cached rows visible; only hard-error when nothing to show.
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String((err as {message: string}).message)
          : 'Unable to refresh chats.',
      );
    } finally {
      if (gen === syncGen.current) {
        setSyncing(false);
        setInitialSyncDone(true);
      }
    }
  }, []);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const local = await hydrateInbox();
        if (!mounted) return;
        setItems(local.items);
        setHydrated(true);
        if (local.fromCache && local.items.length > 0) {
          setInitialSyncDone(true);
        }
        // Always silent-sync in background after paint
        refresh({background: true});
      } catch {
        if (!mounted) return;
        setHydrated(true);
        refresh({background: false});
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refresh]);

  // Cached or empty ready state — never block the whole screen on network
  if (!hydrated) {
    return (
      <Screen>
        <BackHeader />
        <Text style={[styles.kicker, {color: theme.textMuted}]}>Messages</Text>
        <Text style={[styles.title, {color: theme.text}]}>Trip chats</Text>
        <Text style={[styles.syncHint, {color: theme.textMuted}]}>
          Loading chats…
        </Text>
      </Screen>
    );
  }

  if (error && items.length === 0 && initialSyncDone) {
    return (
      <Screen>
        <BackHeader />
        <ErrorState
          title="Chats unavailable"
          message={error}
          actionLabel="Retry"
          onAction={() => refresh({background: false})}
        />
      </Screen>
    );
  }

  const showInitialLoading = !initialSyncDone && items.length === 0;

  return (
    <Screen scroll onRefresh={() => refresh({background: false})}>
      <BackHeader />
      <Text style={[styles.kicker, {color: theme.textMuted}]}>Messages</Text>
      <Text style={[styles.title, {color: theme.text}]}>Trip chats</Text>
      {syncing && items.length > 0 ? (
        <Text style={[styles.syncHint, {color: theme.textMuted}]}>
          Updating…
        </Text>
      ) : null}

      {showInitialLoading ? (
        <Text style={[styles.syncHint, {color: theme.textMuted}]}>
          Loading chats…
        </Text>
      ) : null}

      {!showInitialLoading && items.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          message="Join a trip and get confirmed to open group and private Marshall chats."
        />
      ) : items.length > 0 ? (
        items.map(item => (
          <Pressable
            key={item.id}
            onPress={() =>
              navigation.navigate('ChatThread', {
                conversationId: item.id,
                title: item.tripTitle,
              })
            }
            style={({pressed}) => [
              styles.row,
              {
                borderColor: theme.border,
                backgroundColor: theme.surface,
                opacity: pressed ? 0.88 : 1,
              },
            ]}>
            {item.coverImage ? (
              <RemoteImage uri={item.coverImage} style={styles.cover} />
            ) : (
              <View style={[styles.cover, {backgroundColor: theme.bgMuted}]} />
            )}
            <View style={styles.meta}>
              <View style={styles.topLine}>
                <Text style={[styles.name, {color: theme.text}]} numberOfLines={1}>
                  {item.tripTitle}
                </Text>
                {item.unreadCount > 0 ? (
                  <View style={[styles.badge, {backgroundColor: theme.text}]}>
                    <Text style={[styles.badgeText, {color: theme.bg}]}>
                      {item.unreadCount > 99 ? '99+' : item.unreadCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.sub, {color: theme.textMuted}]} numberOfLines={1}>
                {item.type === 'private' ? 'Private · ' : 'Group · '}
                {item.lastPreview || 'No messages yet'}
              </Text>
            </View>
          </Pressable>
        ))
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {...typography.label, marginTop: spacing.md},
  title: {...typography.hero, fontSize: 28, marginBottom: spacing.lg},
  syncHint: {...typography.caption, marginBottom: spacing.sm},
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  cover: {width: 56, height: 56},
  meta: {flex: 1, justifyContent: 'center'},
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {...typography.title, fontSize: 16, flex: 1},
  sub: {...typography.caption, marginTop: 2},
  badge: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: 'center',
  },
  badgeText: {...typography.label, fontSize: 10},
});
