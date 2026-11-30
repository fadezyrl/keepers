import React, {useCallback, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {showConfirm, showToast} from '../../alerts';
import {
  Avatar,
  BackHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
} from '../../components';
import {fetchBlockedUsers, unblockChatUser} from '../../chat/chatApi';
import {RootStackParamList} from '../../navigation/types';
import {spacing, typography, useThemeColors} from '../../theme';
import type {ApiError} from '../../api/client';

type Props = NativeStackScreenProps<RootStackParamList, 'BlockedMembers'>;

type BlockedItem = {
  id: string;
  blockedUserId: string;
  createdAt: string;
  user: {id: string; name: string; avatar?: string | null};
};

export function BlockedMembersScreen({navigation}: Props) {
  const theme = useThemeColors();
  const [items, setItems] = useState<BlockedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchBlockedUsers();
      setItems(data.items || []);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Unable to load blocked members');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  const unblock = async (item: BlockedItem) => {
    const confirmed = await showConfirm({
      title: `Unblock ${item.user.name}?`,
      message: 'Their messages will appear again in your trip chats.',
      confirmText: 'Unblock',
    });
    if (!confirmed) return;
    setBusyId(item.blockedUserId);
    try {
      await unblockChatUser(item.blockedUserId);
      setItems(prev =>
        prev.filter(row => row.blockedUserId !== item.blockedUserId),
      );
      showToast({type: 'success', message: 'Member unblocked'});
    } catch (err) {
      const apiErr = err as ApiError;
      showToast({
        type: 'error',
        message: apiErr?.message || 'Unable to unblock member',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Screen
      scroll
      onRefresh={async () => {
        await load();
      }}>
      <BackHeader title="Blocked members" />
      <Text style={[styles.copy, {color: theme.textMuted}]}>
        Blocked members stay in trips and group chats for everyone else. Only
        you stop seeing their messages.
      </Text>

      {loading && items.length === 0 ? (
        <LoadingState label="Loading blocked members..." />
      ) : null}

      {!loading && error ? (
        <ErrorState
          title="Unable to load"
          message={error}
          actionLabel="Retry"
          onAction={() => {
            setLoading(true);
            void load();
          }}
        />
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <EmptyState
          title="No blocked members"
          message="When you block someone from chat, they will appear here."
        />
      ) : null}

      {items.map(item => (
        <View
          key={item.id}
          style={[styles.row, {borderColor: theme.border}]}>
          <Pressable
            style={styles.identity}
            onPress={() =>
              navigation.navigate('MemberProfile', {
                memberId: item.blockedUserId,
              })
            }>
            <Avatar uri={item.user.avatar || ''} size={44} />
            <View style={styles.meta}>
              <Text style={[styles.name, {color: theme.text}]}>
                {item.user.name}
              </Text>
              <Text style={[styles.sub, {color: theme.textMuted}]}>
                Blocked {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>
          </Pressable>
          <Pressable
            disabled={busyId === item.blockedUserId}
            onPress={() => void unblock(item)}
            style={[styles.unblockBtn, {borderColor: theme.border}]}>
            <Text style={[styles.unblockText, {color: theme.text}]}>
              {busyId === item.blockedUserId ? '…' : 'Unblock'}
            </Text>
          </Pressable>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  copy: {
    ...typography.body,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  row: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  identity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  meta: {flex: 1},
  name: {...typography.label},
  sub: {...typography.body, fontSize: 12, marginTop: 2},
  unblockBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  unblockText: {...typography.label, fontSize: 12},
});
