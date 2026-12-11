import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import type {FlashListRef} from '@shopify/flash-list';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Sound, {
  PlayBackType,
  RecordBackType,
} from 'react-native-nitro-sound';
import {showAlert, showConfirm, showToast} from '../../alerts';
import {
  Avatar,
  BackHeader,
  Button,
  EmptyState,
  FullScreenImageViewer,
  ImagePickerSheet,
  RemoteImage,
  VideoPlayer,
} from '../../components';
import {
  ChatMessageActionsSheet,
  ChatMessageAction,
} from '../../components/chat/ChatMessageActionsSheet';
import {ReportContentSheet} from '../../components/chat/ReportContentSheet';
import {fetchMember} from '../../api/keepersApi';
import {
  blockChatUser,
  deleteChatMessage,
  fetchBlockedUsers,
  fetchChatMemberModeration,
  reportChatMember,
  reportChatMessage,
  uploadChatAttachment,
} from '../../chat/chatApi';
import {filterBlockedMessages} from '../../chat/blockFilter';
import {
  resolveChatImagePreviewUri,
  resolveChatImageViewerUri,
} from '../../chat/chatImageUri';
import {drainChatOutbox, queueOutgoingMessage} from '../../chat/chatOutbox';
import {
  canDeleteOwnMessage,
  isProtectedChatSender,
  markMessagesDeleted,
  mergeMessages,
} from '../../chat/chatMerge';
import {memberHasAdminRole} from '../../chat/moderationConstants';
import {
  markCachedMessageDeleted,
  upsertMessages,
  updateLocalMessageStatus,
} from '../../chat/chatRepository';
import {
  connectChatSocket,
  emitTyping,
  isChatSocketConnected,
  joinConversation,
  leaveConversation,
  setViewing,
  socketAckDelivered,
  socketAckRead,
} from '../../chat/chatSocket';
import {
  hydrateThread,
  persistIncomingMessage,
  syncConversationMeta,
  syncInbox,
  syncNewerMessages,
  syncOlderMessages,
} from '../../chat/chatSync';
import {ChatAttachment, ChatConversation, ChatMessage} from '../../chat/types';
import {useApp} from '../../context/AppContext';
import {RootStackParamList} from '../../navigation/types';
import {goBackSafely, parentsFor} from '../../navigation/backNavigation';
import {
  colors,
  radii,
  spacing,
  surfaces,
  typography,
  useThemeColors,
} from '../../theme';
import type {ApiError} from '../../api/client';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatThread'>;

function newClientId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const recorder = Sound;

export function ChatThreadScreen({navigation, route}: Props) {
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();
  const {user} = useApp();
  const conversationId = route.params.conversationId;
  const listRef = useRef<FlashListRef<ChatMessage>>(null);

  const [conversation, setConversation] = useState<ChatConversation | null>(
    null,
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [picker, setPicker] = useState<'image' | 'video' | null>(null);
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordMs, setRecordMs] = useState(0);
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const [viewerUri, setViewerUri] = useState<string | null>(null);
  const [socketOk, setSocketOk] = useState(isChatSocketConnected());
  const [joinError, setJoinError] = useState<string | null>(null);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [reportTarget, setReportTarget] = useState<
    | {kind: 'message'; message: ChatMessage}
    | {kind: 'member'; userId: string; name?: string | null}
    | null
  >(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [actionSheet, setActionSheet] = useState<{
    title: string;
    subtitle?: string;
    actions: ChatMessageAction[];
  } | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stickToBottom = useRef(true);
  const initialScrollDone = useRef(false);
  const blockedIdsRef = useRef<string[]>([]);
  const adminIdsRef = useRef<Set<string>>(new Set());
  const adminCheckedIdsRef = useRef<Set<string>>(new Set());

  const title =
    conversation?.trip?.title || route.params.title || 'Trip chat';

  const visibleMessages = useMemo(
    () => filterBlockedMessages(messages, blockedUserIds, user.id),
    [messages, blockedUserIds, user.id],
  );

  useEffect(() => {
    for (const p of conversation?.participants || []) {
      if (p.isAdmin) adminIdsRef.current.add(String(p.id));
    }
  }, [conversation?.participants]);

  useEffect(() => {
    for (const m of messages) {
      if (m.sender?.isAdmin && m.sender.id) {
        adminIdsRef.current.add(String(m.sender.id));
      }
    }
  }, [messages]);

  // Warm admin protection for senders missing isAdmin (stale SQLite cache).
  useEffect(() => {
    const pending = new Set<string>();
    for (const m of messages) {
      const id = String(m.sender?.id || '');
      if (!id || id === String(user.id || '')) continue;
      if (m.sender?.isAdmin) {
        adminIdsRef.current.add(id);
        adminCheckedIdsRef.current.add(id);
        continue;
      }
      if (adminIdsRef.current.has(id) || adminCheckedIdsRef.current.has(id)) {
        continue;
      }
      pending.add(id);
    }
    if (!pending.size) return;

    let cancelled = false;
    void (async () => {
      for (const senderId of pending) {
        if (cancelled || adminCheckedIdsRef.current.has(senderId)) continue;
        adminCheckedIdsRef.current.add(senderId);
        try {
          const member = await fetchMember(senderId);
          if (memberHasAdminRole(member.roles)) {
            adminIdsRef.current.add(senderId);
          }
        } catch {
          try {
            const flags = await fetchChatMemberModeration(senderId);
            if (flags.isAdmin) adminIdsRef.current.add(senderId);
          } catch {
            // allow long-press resolve to retry this id
            adminCheckedIdsRef.current.delete(senderId);
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [messages, user.id]);

  const applyMessages = useCallback(
    (next: ChatMessage[]) => {
      setMessages(prev =>
        filterBlockedMessages(
          mergeMessages(prev, next),
          blockedIdsRef.current,
          user.id,
        ),
      );
    },
    [user.id],
  );

  const refreshBlockedUsers = useCallback(async () => {
    try {
      const data = await fetchBlockedUsers();
      const ids = (data.items || []).map(item => item.blockedUserId);
      blockedIdsRef.current = ids;
      setBlockedUserIds(ids);
    } catch {
      // keep last known blocks when offline
    }
  }, []);

  const scrollToBottom = useCallback((animated = false) => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({animated});
    });
  }, []);

  const ensureJoined = useCallback(async () => {
    setJoinError(null);
    const join = await joinConversation(conversationId, {
      timeoutMs: 20000,
      retries: 6,
    });
    if (join.ok) {
      setViewing(conversationId, true);
      setSocketOk(true);
      setJoinError(null);
      return true;
    }
    const transient =
      join.error?.code === 'CONNECTING' ||
      /connecting|not connected|timeout/i.test(join.error?.message || '');
    if (transient) {
      // Soft status only — screen stays usable with cache + REST/outbox
      setSocketOk(false);
      return false;
    }
    setJoinError(join.error?.message || 'Unable to join live chat');
    setSocketOk(false);
    return false;
  }, [conversationId]);

  useEffect(() => {
    let mounted = true;
    initialScrollDone.current = false;
    stickToBottom.current = true;

    (async () => {
      await refreshBlockedUsers();

      // 1) Paint from SQLite immediately
      try {
        const local = await hydrateThread(conversationId);
        if (!mounted) return;
        if (local.conversation) setConversation(local.conversation);
        setMessages(
          filterBlockedMessages(
            local.messages,
            blockedIdsRef.current,
            user.id,
          ),
        );
        setNextBefore(local.nextBefore);
        setHydrated(true);
        if (local.messages.length) {
          scrollToBottom(false);
          initialScrollDone.current = true;
        }
      } catch {
        if (mounted) setHydrated(true);
      }

      // 2) Background network sync + socket (non-blocking for UI)
      setSyncing(true);
      try {
        const meta = await syncConversationMeta(conversationId);
        if (mounted) setConversation(meta);
      } catch {
        // offline / error — keep cached meta
      }

      try {
        const synced = await syncNewerMessages(conversationId, user.id);
        if (!mounted) return;
        setMessages(
          filterBlockedMessages(
            synced.messages,
            blockedIdsRef.current,
            user.id,
          ),
        );
        if (synced.nextBefore) setNextBefore(synced.nextBefore);
        if (synced.messages.length && stickToBottom.current) {
          scrollToBottom(false);
        }
      } catch {
        // keep cache
      } finally {
        if (mounted) setSyncing(false);
      }

      try {
        await connectChatSocket({
          onReady: () => {
            if (mounted) setSocketOk(true);
          },
          onDisconnect: () => {
            if (mounted) setSocketOk(false);
          },
          onReconnect: () => {
            if (!mounted) return;
            setSocketOk(true);
            void refreshBlockedUsers();
            ensureJoined().then(() =>
              syncNewerMessages(conversationId, user.id)
                .then(synced => {
                  if (!mounted) return;
                  setMessages(
                    filterBlockedMessages(
                      synced.messages,
                      blockedIdsRef.current,
                      user.id,
                    ),
                  );
                })
                .catch(() => undefined),
            );
            drainChatOutbox()
              .then(async () => {
                const local = await hydrateThread(conversationId);
                if (mounted) {
                  setMessages(
                    filterBlockedMessages(
                      local.messages,
                      blockedIdsRef.current,
                      user.id,
                    ),
                  );
                }
              })
              .catch(() => undefined);
          },
          onMessageNew: message => {
            if (message.conversationId !== conversationId) return;
            const senderId = message.sender?.id;
            if (
              senderId &&
              senderId !== user.id &&
              blockedIdsRef.current.includes(senderId)
            ) {
              return;
            }
            persistIncomingMessage(message).then(merged => {
              if (!mounted) return;
              setMessages(
                filterBlockedMessages(
                  merged,
                  blockedIdsRef.current,
                  user.id,
                ),
              );
              if (stickToBottom.current || message.sender?.id === user.id) {
                scrollToBottom(true);
              }
            });
            if (message.sender?.id !== user.id) {
              socketAckDelivered(conversationId, [message.id]);
              socketAckRead(conversationId, message.id);
            }
          },
          onTyping: payload => {
            if (payload.conversationId !== conversationId) return;
            if (payload.userId === user.id) return;
            setTypingUser(payload.isTyping ? payload.userId : null);
          },
          onReceipt: payload => {
            if (
              payload.conversationId &&
              payload.conversationId !== conversationId
            ) {
              return;
            }
            const status = String(payload.status || '');
            const ids = Array.isArray(payload.messageIds)
              ? (payload.messageIds as string[])
              : payload.messageId
                ? [String(payload.messageId)]
                : [];
            if (!ids.length || (status !== 'delivered' && status !== 'read')) {
              return;
            }
            const idSet = new Set(ids);
            setMessages(prev =>
              prev.map(m => {
                if (!idSet.has(m.id) || !m.receipt) return m;
                if (status === 'delivered') {
                  return {
                    ...m,
                    receipt: {
                      ...m.receipt,
                      delivered: Math.min(
                        m.receipt.total,
                        m.receipt.delivered + 1,
                      ),
                    },
                  };
                }
                return {
                  ...m,
                  receipt: {
                    ...m.receipt,
                    delivered: Math.min(
                      m.receipt.total,
                      Math.max(m.receipt.delivered, m.receipt.read + 1),
                    ),
                    read: Math.min(m.receipt.total, m.receipt.read + 1),
                  },
                };
              }),
            );
          },
          onMessageDeleted: ({messageId, conversationId: deletedConversationId}) => {
            if (deletedConversationId !== conversationId) return;
            const deletedAt = new Date().toISOString();
            void markCachedMessageDeleted(messageId, deletedAt);
            setMessages(prev => markMessagesDeleted(prev, messageId, deletedAt));
            void syncInbox().catch(() => undefined);
          },
          onAccessRevoked: payload => {
            if (payload.conversationId !== conversationId) return;
            showAlert({
              type: 'warning',
              title: 'Chat access revoked',
              message: 'You no longer have access to this conversation.',
              onClose: () => goBackSafely(navigation, parentsFor('ChatThread')),
            });
          },
        });
        await ensureJoined();
        await drainChatOutbox();
        if (mounted) {
          const afterOutbox = await hydrateThread(conversationId);
          setMessages(
            filterBlockedMessages(
              afterOutbox.messages,
              blockedIdsRef.current,
              user.id,
            ),
          );
        }
      } catch {
        if (mounted) setSocketOk(false);
      }
    })();

    // Background/lock must clear viewing or FCM stays suppressed while the
    // socket is still connected (Android keeps the thread mounted).
    const appStateSub = AppState.addEventListener('change', state => {
      if (!mounted) return;
      if (state === 'active') {
        setViewing(conversationId, true);
      } else {
        setViewing(conversationId, false);
      }
    });

    return () => {
      mounted = false;
      appStateSub.remove();
      setViewing(conversationId, false);
      leaveConversation(conversationId);
      emitTyping(conversationId, false);
    };
  }, [
    conversationId,
    ensureJoined,
    navigation,
    refreshBlockedUsers,
    scrollToBottom,
    user.id,
  ]);

  const loadOlder = async () => {
    if (!nextBefore || loadingMore) return;
    setLoadingMore(true);
    stickToBottom.current = false;
    try {
      const data = await syncOlderMessages(conversationId, nextBefore);
      setMessages(
        filterBlockedMessages(
          data.messages,
          blockedIdsRef.current,
          user.id,
        ),
      );
      setNextBefore(data.nextBefore);
    } finally {
      setLoadingMore(false);
    }
  };

  const moderationErrorMessage = (err: unknown, fallback: string) => {
    const apiErr = err as ApiError | undefined;
    if (apiErr?.code === 'DUPLICATE_REPORT') {
      return apiErr.message || 'You already submitted this report';
    }
    return apiErr?.message || fallback;
  };

  const applyDeletedMessage = useCallback(
    async (messageId: string) => {
      const deletedAt = new Date().toISOString();
      await markCachedMessageDeleted(messageId, deletedAt);
      setMessages(prev => markMessagesDeleted(prev, messageId, deletedAt));
      if (replyTo?.id === messageId) setReplyTo(null);
      void syncInbox().catch(() => undefined);
    },
    [replyTo?.id],
  );

  const deleteOwnMessage = useCallback(
    async (item: ChatMessage) => {
      if (!canDeleteOwnMessage(item, user.id)) {
        showToast({
          type: 'error',
          message: 'You can only delete your own messages',
        });
        return;
      }
      const confirmed = await showConfirm({
        type: 'warning',
        title: 'Delete message?',
        message:
          'This removes the message for everyone in the chat. Attachments will no longer be visible.',
        confirmText: 'Delete',
        destructive: true,
      });
      if (!confirmed) return;
      try {
        await deleteChatMessage(item.id, 'user_delete');
        await applyDeletedMessage(item.id);
        showToast({type: 'success', message: 'Message deleted'});
      } catch (err) {
        showToast({
          type: 'error',
          message: moderationErrorMessage(err, 'Unable to delete message'),
        });
      }
    },
    [applyDeletedMessage, user.id],
  );

  const resolveSenderIsAdmin = useCallback(
    async (item: ChatMessage): Promise<boolean> => {
      const senderId = String(item.sender?.id || '');
      if (!senderId) return false;
      if (item.sender?.isAdmin || adminIdsRef.current.has(senderId)) {
        adminIdsRef.current.add(senderId);
        return true;
      }
      if (isProtectedChatSender(item, conversation?.participants)) {
        adminIdsRef.current.add(senderId);
        return true;
      }

      try {
        const meta = await syncConversationMeta(conversationId);
        setConversation(meta);
        for (const p of meta.participants || []) {
          if (p.isAdmin) adminIdsRef.current.add(String(p.id));
        }
        if (adminIdsRef.current.has(senderId)) return true;
      } catch {
        // fall through to member roles / moderation flags
      }

      // Works against current production (member detail includes roles).
      try {
        const member = await fetchMember(senderId);
        adminCheckedIdsRef.current.add(senderId);
        if (memberHasAdminRole(member.roles)) {
          adminIdsRef.current.add(senderId);
          return true;
        }
      } catch {
        // fall through
      }

      try {
        const flags = await fetchChatMemberModeration(senderId);
        adminCheckedIdsRef.current.add(senderId);
        if (flags.isAdmin) {
          adminIdsRef.current.add(senderId);
          return true;
        }
      } catch {
        // keep last-known protection state
      }
      return false;
    },
    [conversation?.participants, conversationId],
  );

  const openMessageActions = (item: ChatMessage) => {
    void (async () => {
      const mine = String(item.sender?.id || '') === String(user.id || '');
      const deleted = Boolean(item.deletedAt);
      const senderIsAdmin = mine
        ? false
        : await resolveSenderIsAdmin(item);
      const actions: ChatMessageAction[] = [];

      if (!deleted) {
        actions.push({
          label: 'Reply',
          variant: 'secondary',
          onPress: () => setReplyTo(item),
        });
      }

      if (canDeleteOwnMessage(item, user.id)) {
        actions.push({
          label: 'Delete message',
          variant: 'danger',
          onPress: () => {
            void deleteOwnMessage(item);
          },
        });
      }

      if (!mine && !deleted && item.sender?.id && !senderIsAdmin) {
        actions.push(
          {
            label: 'Report message',
            variant: 'secondary',
            onPress: () =>
              setReportTarget({kind: 'message', message: item}),
          },
          {
            label: 'Report member',
            variant: 'secondary',
            onPress: () =>
              setReportTarget({
                kind: 'member',
                userId: item.sender!.id,
                name: item.sender?.name,
              }),
          },
          {
            label: 'Block member',
            variant: 'danger',
            onPress: () => {
              void (async () => {
                const confirmed = await showConfirm({
                  type: 'warning',
                  title: `Block ${item.sender?.name || 'member'}?`,
                  message:
                    'Their messages will be hidden from you in trip chats. They stay in the trip and can still chat with others.',
                  confirmText: 'Block',
                  destructive: true,
                });
                if (!confirmed) return;
                try {
                  await blockChatUser(item.sender!.id);
                  await refreshBlockedUsers();
                  setMessages(prev =>
                    filterBlockedMessages(
                      prev,
                      blockedIdsRef.current,
                      user.id,
                    ),
                  );
                  showToast({
                    type: 'success',
                    message: 'Member blocked',
                  });
                } catch (err) {
                  showToast({
                    type: 'error',
                    message: moderationErrorMessage(
                      err,
                      'Unable to block member',
                    ),
                  });
                }
              })();
            },
          },
        );
      }

      if (!mine && item.sender?.id) {
        actions.push({
          label: 'View profile',
          variant: 'secondary',
          onPress: () =>
            navigation.navigate('MemberProfile', {
              memberId: item.sender!.id,
            }),
        });
      }

      actions.push({
        label: 'Cancel',
        variant: 'ghost',
        onPress: () => undefined,
      });

      setActionSheet({
        title: mine ? 'Your message' : item.sender?.name || 'Message',
        subtitle: deleted
          ? 'This message was deleted'
          : senderIsAdmin
            ? 'Admin accounts cannot be reported or blocked'
            : 'Choose an action',
        actions,
      });
    })();
  };

  const submitReport = async (payload: {
    reason: string;
    details: string | null;
  }) => {
    if (!reportTarget) return;
    setReportBusy(true);
    try {
      if (reportTarget.kind === 'message') {
        await reportChatMessage(reportTarget.message.id, payload);
      } else {
        await reportChatMember(reportTarget.userId, {
          ...payload,
          conversationId,
        });
      }
      setReportTarget(null);
      showToast({type: 'success', message: 'Report submitted'});
    } catch (err) {
      showToast({
        type: 'error',
        message: moderationErrorMessage(err, 'Unable to submit report'),
      });
    } finally {
      setReportBusy(false);
    }
  };

  const onChangeText = (value: string) => {
    setText(value);
    emitTyping(conversationId, true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(
      () => emitTyping(conversationId, false),
      1200,
    );
  };

  const sendPayload = async (
    payload: Record<string, unknown>,
    draft: ChatMessage,
  ) => {
    stickToBottom.current = true;
    setMessages(prev => mergeMessages(prev, [draft]));
    await upsertMessages(conversationId, [draft]);
    await queueOutgoingMessage({
      conversationId,
      clientMessageId: draft.clientMessageId!,
      payload,
      draft,
    });
    setText('');
    setReplyTo(null);
    emitTyping(conversationId, false);
    scrollToBottom(true);

    const result = await drainChatOutbox();
    const refreshed = await hydrateThread(conversationId);
    setMessages(refreshed.messages);
    if (result.failed > 0) {
      showToast({type: 'error', message: 'Message queued — will retry'});
    }
  };

  const retryFailed = async (item: ChatMessage) => {
    if (!item.clientMessageId) return;
    await updateLocalMessageStatus(
      conversationId,
      item.clientMessageId,
      'sending',
    );
    applyMessages([{...item, localStatus: 'sending'}]);
    await queueOutgoingMessage({
      conversationId,
      clientMessageId: item.clientMessageId,
      payload: {
        messageType: item.type,
        content: item.content,
        clientMessageId: item.clientMessageId,
        replyToMessageId: item.replyToMessageId || null,
        attachmentId: item.attachments?.[0]?.id,
      },
      draft: {...item, localStatus: 'sending'},
    });
    await drainChatOutbox();
    const refreshed = await hydrateThread(conversationId);
    setMessages(refreshed.messages);
  };

  const onSendText = async () => {
    const content = text.trim();
    if (!content || conversation?.isReadonly) return;
    const clientMessageId = newClientId();
    const draft: ChatMessage = {
      id: `local-${clientMessageId}`,
      conversationId,
      clientMessageId,
      type: 'text',
      content,
      replyToMessageId: replyTo?.id || null,
      sender: {id: user.id, name: `${user.firstName} ${user.lastName}`.trim()},
      attachments: [],
      createdAt: new Date().toISOString(),
      localStatus: 'sending',
    };
    await sendPayload(
      {
        messageType: 'text',
        content,
        clientMessageId,
        replyToMessageId: replyTo?.id || null,
      },
      draft,
    );
  };

  const onPickMedia = async (file: {
    uri: string;
    name: string;
    type: string;
  }) => {
    if (!picker || conversation?.isReadonly) return;
    const kind = picker;
    setPicker(null);
    setUploading(true);
    try {
      const attachment = await uploadChatAttachment(conversationId, file, {
        kind,
      });
      const clientMessageId = newClientId();
      const draft: ChatMessage = {
        id: `local-${clientMessageId}`,
        conversationId,
        clientMessageId,
        type: kind,
        content: null,
        sender: {
          id: user.id,
          name: `${user.firstName} ${user.lastName}`.trim(),
        },
        attachments: [attachment],
        createdAt: new Date().toISOString(),
        localStatus: 'sending',
      };
      await sendPayload(
        {
          messageType: kind,
          attachmentId: attachment.id,
          clientMessageId,
        },
        draft,
      );
    } catch (err) {
      showAlert({
        type: 'error',
        title: 'Upload failed',
        message:
          err && typeof err === 'object' && 'message' in err
            ? String((err as {message: string}).message)
            : 'Could not upload media',
      });
    } finally {
      setUploading(false);
    }
  };

  const startRecording = async () => {
    if (conversation?.isReadonly) return;
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        showAlert({
          type: 'warning',
          title: 'Microphone needed',
          message: 'Allow microphone access to send voice messages.',
        });
        return;
      }
    }
    setRecording(true);
    setRecordMs(0);
    await recorder.startRecorder();
    recorder.addRecordBackListener((e: RecordBackType) => {
      setRecordMs(e.currentPosition);
    });
  };

  const cancelRecording = async () => {
    try {
      await recorder.stopRecorder();
      recorder.removeRecordBackListener();
    } catch {
      // ignore
    }
    setRecording(false);
    setRecordMs(0);
  };

  const sendVoice = async () => {
    try {
      const path = await recorder.stopRecorder();
      recorder.removeRecordBackListener();
      setRecording(false);
      if (!path) return;
      if (recordMs > 120000) {
        showAlert({
          type: 'warning',
          title: 'Too long',
          message: 'Voice messages max 120 seconds.',
        });
        setRecordMs(0);
        return;
      }
      setUploading(true);
      const peaks = Array.from({length: 24}, (_, i) =>
        Math.max(0.15, Math.abs(Math.sin((recordMs / 1000 + i) * 0.7))),
      );
      const attachment = await uploadChatAttachment(
        conversationId,
        {
          uri: path.startsWith('file://') ? path : `file://${path}`,
          name: `voice-${Date.now()}.m4a`,
          type: 'audio/mp4',
        },
        {
          kind: 'voice',
          durationMs: String(Math.round(recordMs)),
          waveform: JSON.stringify(peaks),
        },
      );
      const clientMessageId = newClientId();
      const draft: ChatMessage = {
        id: `local-${clientMessageId}`,
        conversationId,
        clientMessageId,
        type: 'voice',
        content: null,
        sender: {
          id: user.id,
          name: `${user.firstName} ${user.lastName}`.trim(),
        },
        attachments: [attachment],
        createdAt: new Date().toISOString(),
        localStatus: 'sending',
      };
      await sendPayload(
        {
          messageType: 'voice',
          attachmentId: attachment.id,
          clientMessageId,
        },
        draft,
      );
    } catch (err) {
      showAlert({
        type: 'error',
        title: 'Voice failed',
        message:
          err instanceof Error ? err.message : 'Could not send voice message',
      });
    } finally {
      setUploading(false);
      setRecordMs(0);
    }
  };

  const organizer = useMemo(
    () => conversation?.participants.find(p => p.roleInChat === 'organizer'),
    [conversation?.participants],
  );

  const showEmpty =
    hydrated && !syncing && visibleMessages.length === 0 && !joinError;

  const renderAttachment = (att: ChatAttachment, mine: boolean) => {
    if (att.kind === 'image') {
      const previewUri = resolveChatImagePreviewUri(att);
      const fullUri = resolveChatImageViewerUri(att);
      if (!previewUri && !fullUri) {
        return null;
      }
      return (
        <Pressable
          onPress={() => {
            if (fullUri) {
              setViewerUri(fullUri);
            }
          }}
          accessibilityRole="imagebutton"
          accessibilityLabel="View full image"
          disabled={!fullUri}>
          <RemoteImage
            uri={previewUri || fullUri || ''}
            style={styles.image}
          />
        </Pressable>
      );
    }
    if (att.kind === 'video' && att.url) {
      return (
        <VideoPlayer
          uri={att.url}
          active={activeVideo === att.url}
          onActivate={() => setActiveVideo(att.url || null)}
          style={styles.video}
        />
      );
    }
    if (att.kind === 'voice') {
      return (
        <VoiceBubble
          uri={att.url || ''}
          durationMs={att.durationMs || 0}
          waveform={att.waveform || []}
          mine={mine}
        />
      );
    }
    return null;
  };

  const renderItem = ({item}: {item: ChatMessage}) => {
    const mine = item.sender?.id === user.id;
    const deleted = Boolean(item.deletedAt);
    return (
      <Pressable
        onLongPress={() => openMessageActions(item)}
        onPress={() => {
          if (mine && item.localStatus === 'failed') retryFailed(item);
        }}
        style={[styles.bubbleRow, mine && styles.bubbleRowMine]}>
        {!mine ? (
          <Pressable
            onPress={() => {
              if (item.sender?.id) {
                navigation.navigate('MemberProfile', {
                  memberId: item.sender.id,
                });
              }
            }}
            onLongPress={() => openMessageActions(item)}>
            <Avatar uri={item.sender?.avatar || ''} size={28} />
          </Pressable>
        ) : null}
        <View
          style={[
            styles.bubble,
            {
              backgroundColor: mine ? theme.text : theme.surface,
              borderColor: theme.border,
            },
          ]}>
          {!mine ? (
            <Text style={[styles.sender, {color: theme.textMuted}]}>
              {item.sender?.name}
              {item.sender?.id === organizer?.id ? ' · Ranger' : ''}
            </Text>
          ) : null}
          {deleted ? (
            <Text style={{color: mine ? theme.bg : theme.textMuted}}>
              Message deleted
            </Text>
          ) : (
            <>
              {item.type === 'text' ? (
                <Text style={{color: mine ? theme.bg : theme.text}}>
                  {item.content}
                </Text>
              ) : null}
              {item.attachments?.map(att => (
                <View key={att.id}>{renderAttachment(att, mine)}</View>
              ))}
            </>
          )}
          <Text
            style={[
              styles.time,
              {color: mine ? theme.bgMuted : theme.textMuted},
            ]}>
            {new Date(item.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
            {mine
              ? item.localStatus === 'sending'
                ? ' · Sending'
                : item.localStatus === 'failed'
                  ? ' · Failed · Tap to retry'
                  : item.receipt && item.receipt.read > 0
                    ? ' · Seen'
                    : item.receipt && item.receipt.delivered > 0
                      ? ' · Delivered'
                      : ' · Sent'
              : ''}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, {backgroundColor: theme.bg}]}
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}>
      <View style={{paddingHorizontal: spacing.lg, paddingTop: insets.top}}>
        <BackHeader title="Chat" />
      </View>
      <View style={[surfaces.glass, styles.headerMeta]}>
        <Text
          style={[styles.threadTitle, {color: theme.text}]}
          numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.metaText, {color: theme.textMuted}]}>
          {conversation?.type === 'listing'
            ? 'Marketplace'
            : conversation?.type === 'private'
              ? 'Private'
              : 'Group'}
          {organizer ? ` · ${organizer.name}` : ''}
          {conversation?.participants
            ? ` · ${conversation.participants.length}`
            : ''}
          {socketOk ? '' : ' · Reconnecting…'}
          {syncing ? ' · Syncing…' : ''}
        </Text>
        {joinError ? (
          <Pressable onPress={() => ensureJoined()} style={styles.joinErrorRow}>
            <Text style={[styles.joinError, {color: theme.accent}]}>
              Live chat unavailable — tap to retry
            </Text>
          </Pressable>
        ) : null}
        {conversation?.tripId ? (
          <Pressable
            onPress={() =>
              navigation.navigate('TripDetails', {
                tripId: conversation.tripId as string,
              })
            }>
            <Text style={[styles.link, {color: theme.accent}]}>
              Open trip details
            </Text>
          </Pressable>
        ) : null}
        {conversation?.type === 'listing' &&
        (conversation.listingId || conversation.listing?.id) ? (
          <Pressable
            onPress={() =>
              navigation.navigate('MarketplaceListingDetail', {
                listingId: (conversation.listingId ||
                  conversation.listing?.id) as string,
              })
            }>
            <Text style={[styles.link, {color: theme.accent}]}>
              Open listing
            </Text>
          </Pressable>
        ) : null}
        {typingUser ? (
          <Text style={[styles.metaText, {color: theme.textMuted}]}>
            Someone is typing…
          </Text>
        ) : null}
      </View>

      <FlashList
        ref={listRef}
        data={visibleMessages}
        keyExtractor={item => item.clientMessageId || item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        maintainVisibleContentPosition={{
          autoscrollToBottomThreshold: 40,
          startRenderingFromBottom: true,
        }}
        onScroll={e => {
          const {layoutMeasurement, contentOffset, contentSize} = e.nativeEvent;
          const distanceFromBottom =
            contentSize.height - layoutMeasurement.height - contentOffset.y;
          stickToBottom.current = distanceFromBottom < 80;
        }}
        scrollEventThrottle={100}
        ListHeaderComponent={
          nextBefore ? (
            <Button
              label={loadingMore ? 'Loading…' : 'Load earlier messages'}
              variant="ghost"
              onPress={loadOlder}
              disabled={loadingMore}
            />
          ) : undefined
        }
        ListEmptyComponent={
          showEmpty ? (
            <EmptyState
              title="No messages yet"
              message="Say hello — coordinate meeting points, gear and timing here."
            />
          ) : hydrated ? (
            <View style={styles.syncPlaceholder}>
              <ActivityIndicator color={theme.textMuted} />
            </View>
          ) : (
            <View style={styles.syncPlaceholder} />
          )
        }
      />

      {replyTo ? (
        <View style={[surfaces.glass, styles.replyBar]}>
          <Text style={{color: theme.textMuted, flex: 1}} numberOfLines={1}>
            Replying to {replyTo.sender?.name || 'message'}
          </Text>
          <Pressable onPress={() => setReplyTo(null)}>
            <Text style={{color: theme.accent}}>Cancel</Text>
          </Pressable>
        </View>
      ) : null}

      {conversation?.isReadonly ? (
        <Text style={[styles.readonly, {color: theme.textMuted}]}>
          This conversation is read-only.
        </Text>
      ) : (
        <View
          style={[
            surfaces.glassPanel,
            styles.composer,
            {paddingBottom: Math.max(insets.bottom, spacing.md)},
          ]}>
          {recording ? (
            <View style={styles.recordRow}>
              <Text style={{color: theme.accent}}>
                Recording {Math.round(recordMs / 1000)}s
              </Text>
              <Button label="Cancel" variant="ghost" onPress={cancelRecording} />
              <Button label="Send" onPress={sendVoice} />
            </View>
          ) : (
            <>
              <View style={styles.tools}>
                <Pressable onPress={() => setPicker('image')}>
                  <Text style={{color: theme.textMuted}}>Photo</Text>
                </Pressable>
                <Pressable onPress={() => setPicker('video')}>
                  <Text style={{color: theme.textMuted}}>Video</Text>
                </Pressable>
                <Pressable onPress={startRecording}>
                  <Text style={{color: theme.textMuted}}>Voice</Text>
                </Pressable>
              </View>
              <View style={styles.inputRow}>
                <TextInput
                  value={text}
                  onChangeText={onChangeText}
                  placeholder="Message"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.input,
                    {
                      color: theme.text,
                      borderColor: theme.border,
                      backgroundColor: 'rgba(255,255,255,0.06)',
                    },
                  ]}
                  multiline
                />
                <Button
                  label={uploading ? '…' : 'Send'}
                  onPress={onSendText}
                  disabled={uploading || !text.trim()}
                />
              </View>
            </>
          )}
          {uploading ? (
            <ActivityIndicator
              color={colors.orange}
              style={{marginTop: spacing.sm}}
            />
          ) : null}
        </View>
      )}

      <ImagePickerSheet
        visible={picker === 'image'}
        title="Send photo"
        mediaType="photo"
        uploading={uploading}
        onSelect={onPickMedia}
        onClose={() => setPicker(null)}
      />
      <ImagePickerSheet
        visible={picker === 'video'}
        title="Send video"
        mediaType="video"
        uploading={uploading}
        onSelect={onPickMedia}
        onClose={() => setPicker(null)}
      />
      <FullScreenImageViewer
        uri={viewerUri}
        visible={Boolean(viewerUri)}
        onClose={() => setViewerUri(null)}
      />
      <ChatMessageActionsSheet
        visible={Boolean(actionSheet)}
        title={actionSheet?.title || 'Message'}
        subtitle={actionSheet?.subtitle}
        actions={actionSheet?.actions || []}
        onClose={() => setActionSheet(null)}
      />
      <ReportContentSheet
        visible={Boolean(reportTarget)}
        title={
          reportTarget?.kind === 'member'
            ? `Report ${reportTarget.name || 'member'}`
            : 'Report message'
        }
        subtitle="Reports are reviewed by Keepers admins. False reports may affect your account."
        busy={reportBusy}
        onClose={() => {
          if (!reportBusy) setReportTarget(null);
        }}
        onSubmit={submitReport}
      />
    </KeyboardAvoidingView>
  );
}

function VoiceBubble({
  uri,
  durationMs,
  waveform,
  mine,
}: {
  uri: string;
  durationMs: number;
  waveform: number[];
  mine: boolean;
}) {
  const theme = useThemeColors();
  const player = Sound;
  const [playing, setPlaying] = useState(false);

  const toggle = async () => {
    if (!uri) return;
    if (playing) {
      await player.pausePlayer();
      setPlaying(false);
      return;
    }
    await player.startPlayer(uri);
    setPlaying(true);
    player.addPlayBackListener((e: PlayBackType) => {
      if (e.currentPosition >= e.duration) {
        setPlaying(false);
        player.stopPlayer();
        player.removePlayBackListener();
      }
    });
  };

  return (
    <Pressable onPress={toggle} style={styles.voiceRow}>
      <Text style={{color: mine ? theme.bg : theme.text}}>
        {playing ? 'Pause' : 'Play'}
      </Text>
      <View style={styles.wave}>
        {(waveform.length ? waveform : [0.3, 0.6, 0.4, 0.8, 0.5]).map(
          (v, i) => (
            <View
              key={i}
              style={{
                width: 3,
                height: 8 + v * 18,
                marginHorizontal: 1,
                backgroundColor: mine ? theme.bg : theme.text,
                opacity: 0.75,
              }}
            />
          ),
        )}
      </View>
      <Text style={{color: mine ? theme.bgMuted : theme.textMuted}}>
        {Math.max(1, Math.round((durationMs || 0) / 1000))}s
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  headerMeta: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  threadTitle: {...typography.title, fontSize: 16},
  metaText: {...typography.caption},
  link: {...typography.label, marginTop: 4},
  joinErrorRow: {marginTop: 4},
  joinError: {...typography.label, fontSize: 12},
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  syncPlaceholder: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    marginBottom: spacing.sm,
    maxWidth: '92%',
  },
  bubbleRowMine: {alignSelf: 'flex-end'},
  bubble: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxWidth: '85%',
  },
  sender: {...typography.label, fontSize: 10, marginBottom: 2},
  time: {...typography.caption, fontSize: 10, marginTop: 4},
  image: {width: 220, height: 160, marginTop: spacing.xs},
  video: {width: 240, marginTop: spacing.xs},
  voiceRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  wave: {flexDirection: 'row', alignItems: 'flex-end', height: 28},
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  composer: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
  },
  tools: {flexDirection: 'row', gap: spacing.lg, marginBottom: spacing.xs},
  inputRow: {flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm},
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
  },
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  readonly: {
    ...typography.caption,
    textAlign: 'center',
    padding: spacing.md,
  },
});
