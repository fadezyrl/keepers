import {ChatMessage} from './types';

/**
 * Pure merge helpers — unit-tested without native SQLite.
 * Prefer server id; collapse optimistic drafts by clientMessageId.
 */
export function messageDedupeKey(message: ChatMessage): string {
  if (message.clientMessageId) {
    return `c:${message.clientMessageId}`;
  }
  return `i:${message.id}`;
}

export function mergeMessages(
  existing: ChatMessage[],
  incoming: ChatMessage[],
): ChatMessage[] {
  const byKey = new Map<string, ChatMessage>();
  const byId = new Map<string, ChatMessage>();

  const upsert = (msg: ChatMessage) => {
    const key = messageDedupeKey(msg);
    const prevByClient = msg.clientMessageId
      ? [...byKey.values()].find(
          m => m.clientMessageId && m.clientMessageId === msg.clientMessageId,
        )
      : undefined;
    const prevById = byId.get(msg.id);
    const prev = prevByClient || prevById || byKey.get(key);

    if (prev) {
      byKey.delete(messageDedupeKey(prev));
      byId.delete(prev.id);
    }

    const mergedSender = msg.sender || prev?.sender || undefined;
    const merged: ChatMessage = {
      ...(prev || {}),
      ...msg,
      sender: mergedSender
        ? {
            ...mergedSender,
            isAdmin: Boolean(
              msg.sender?.isAdmin || prev?.sender?.isAdmin,
            ),
          }
        : undefined,
      attachments: msg.attachments?.length
        ? msg.attachments
        : prev?.attachments || [],
      localStatus:
        msg.localStatus === 'sending' || msg.localStatus === 'failed'
          ? msg.localStatus
          : msg.id.startsWith('local-')
            ? msg.localStatus || prev?.localStatus
            : 'sent',
      receipt: msg.receipt || prev?.receipt || null,
      myReceipt: msg.myReceipt || prev?.myReceipt || null,
    };

    byKey.set(messageDedupeKey(merged), merged);
    byId.set(merged.id, merged);
  };

  for (const m of existing) upsert(m);
  for (const m of incoming) upsert(m);

  return [...byKey.values()].sort((a, b) =>
    a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0,
  );
}

export function newestCreatedAt(messages: ChatMessage[]): string | null {
  if (!messages.length) return null;
  let newest = messages[0].createdAt;
  for (const m of messages) {
    if (m.createdAt > newest) newest = m.createdAt;
  }
  return newest;
}

export function oldestCreatedAt(messages: ChatMessage[]): string | null {
  if (!messages.length) return null;
  let oldest = messages[0].createdAt;
  for (const m of messages) {
    if (m.createdAt < oldest) oldest = m.createdAt;
  }
  return oldest;
}

/** Apply soft-delete placeholder consistently across UI + local cache payloads. */
export function applyMessageDeleted(
  message: ChatMessage,
  deletedAt: string = new Date().toISOString(),
): ChatMessage {
  return {
    ...message,
    content: null,
    attachments: [],
    deletedAt,
    localStatus:
      message.localStatus === 'sending' ? 'sent' : message.localStatus,
  };
}

export function markMessagesDeleted(
  messages: ChatMessage[],
  messageId: string,
  deletedAt?: string,
): ChatMessage[] {
  return messages.map(message =>
    message.id === messageId
      ? applyMessageDeleted(message, deletedAt)
      : message,
  );
}

export function canDeleteOwnMessage(
  message: ChatMessage,
  viewerId: string | null | undefined,
): boolean {
  if (!viewerId || !message?.id) return false;
  if (message.deletedAt) return false;
  // Optimistic drafts are not on the server yet.
  if (String(message.id).startsWith('local-')) return false;
  if (message.localStatus === 'sending') return false;
  return String(message.sender?.id || '') === String(viewerId);
}

export function isProtectedChatSender(
  message: ChatMessage,
  participants?: Array<{id: string; isAdmin?: boolean}> | null,
): boolean {
  if (message.sender?.isAdmin) return true;
  const senderId = String(message.sender?.id || '');
  if (!senderId || !participants?.length) return false;
  return participants.some(
    p => String(p.id) === senderId && Boolean(p.isAdmin),
  );
}
