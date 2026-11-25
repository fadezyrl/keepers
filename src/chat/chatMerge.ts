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

    const merged: ChatMessage = {
      ...(prev || {}),
      ...msg,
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
