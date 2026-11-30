import {getChatDb} from './chatDb';
import {applyMessageDeleted, mergeMessages} from './chatMerge';
import {
  ChatConversation,
  ChatInboxItem,
  ChatMessage,
} from './types';

function rowPayload<T>(json: string): T {
  return JSON.parse(json) as T;
}

export async function getCachedInbox(): Promise<ChatInboxItem[]> {
  const db = await getChatDb();
  const res = await db.execute(
    `SELECT payload_json FROM chat_inbox
     ORDER BY COALESCE(last_message_at, '') DESC`,
  );
  return (res.rows || []).map(r =>
    rowPayload<ChatInboxItem>(String(r.payload_json)),
  );
}

export async function saveInbox(items: ChatInboxItem[]): Promise<void> {
  const db = await getChatDb();
  const now = new Date().toISOString();
  await db.transaction(async tx => {
    await tx.execute('DELETE FROM chat_inbox');
    for (const item of items) {
      await tx.execute(
        `INSERT INTO chat_inbox (id, payload_json, last_message_at, unread_count, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
        [
          item.id,
          JSON.stringify(item),
          item.lastMessageAt || null,
          item.unreadCount || 0,
          now,
        ],
      );
    }
  });
}

export async function getCachedConversation(
  id: string,
): Promise<ChatConversation | null> {
  const db = await getChatDb();
  const res = await db.execute(
    `SELECT payload_json FROM chat_conversations WHERE id = ? LIMIT 1`,
    [id],
  );
  const row = res.rows?.[0];
  if (!row) return null;
  return rowPayload<ChatConversation>(String(row.payload_json));
}

export async function saveConversation(
  conversation: ChatConversation,
): Promise<void> {
  const db = await getChatDb();
  await db.execute(
    `INSERT INTO chat_conversations (id, payload_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       payload_json = excluded.payload_json,
       updated_at = excluded.updated_at`,
    [conversation.id, JSON.stringify(conversation), new Date().toISOString()],
  );
}

export async function getCachedMessages(
  conversationId: string,
  limit = 80,
): Promise<ChatMessage[]> {
  const db = await getChatDb();
  const res = await db.execute(
    `SELECT payload_json FROM chat_messages
     WHERE conversation_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [conversationId, limit],
  );
  const items = (res.rows || []).map(r =>
    rowPayload<ChatMessage>(String(r.payload_json)),
  );
  return items.reverse();
}

export async function upsertMessages(
  conversationId: string,
  messages: ChatMessage[],
): Promise<ChatMessage[]> {
  if (!messages.length) {
    return getCachedMessages(conversationId);
  }

  const existing = await getCachedMessages(conversationId, 500);
  const merged = mergeMessages(existing, messages);
  const db = await getChatDb();
  const nowRelevant = messages.map(m => m.id);

  await db.transaction(async tx => {
    for (const msg of messages) {
      // Collapse any prior row with the same client id (optimistic draft or stale)
      if (msg.clientMessageId) {
        await tx.execute(
          `DELETE FROM chat_messages
           WHERE conversation_id = ?
             AND client_message_id = ?
             AND id != ?`,
          [conversationId, msg.clientMessageId, msg.id],
        );
      }
      await tx.execute(
        `INSERT INTO chat_messages (
           id, conversation_id, client_message_id, created_at, payload_json, local_status
         ) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           client_message_id = excluded.client_message_id,
           created_at = excluded.created_at,
           payload_json = excluded.payload_json,
           local_status = excluded.local_status`,
        [
          msg.id,
          conversationId,
          msg.clientMessageId || null,
          msg.createdAt,
          JSON.stringify({...msg, conversationId}),
          msg.localStatus || null,
        ],
      );
    }
  });

  // Return merged view for callers; nowRelevant kept for future pruning hooks
  void nowRelevant;
  return merged;
}

export async function replaceLocalDraft(
  conversationId: string,
  clientMessageId: string,
  serverMessage: ChatMessage,
): Promise<void> {
  const db = await getChatDb();
  await db.transaction(async tx => {
    await tx.execute(
      `DELETE FROM chat_messages
       WHERE conversation_id = ?
         AND (id = ? OR client_message_id = ?)`,
      [conversationId, `local-${clientMessageId}`, clientMessageId],
    );
    await tx.execute(
      `INSERT INTO chat_messages (
         id, conversation_id, client_message_id, created_at, payload_json, local_status
       ) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         payload_json = excluded.payload_json,
         local_status = excluded.local_status,
         created_at = excluded.created_at`,
      [
        serverMessage.id,
        conversationId,
        serverMessage.clientMessageId || clientMessageId,
        serverMessage.createdAt,
        JSON.stringify({
          ...serverMessage,
          conversationId,
          localStatus: 'sent',
        }),
        'sent',
      ],
    );
  });
}

export async function updateLocalMessageStatus(
  conversationId: string,
  clientMessageId: string,
  localStatus: ChatMessage['localStatus'],
): Promise<void> {
  const db = await getChatDb();
  const res = await db.execute(
    `SELECT id, payload_json FROM chat_messages
     WHERE conversation_id = ? AND client_message_id = ?
     LIMIT 1`,
    [conversationId, clientMessageId],
  );
  const row = res.rows?.[0];
  if (!row) return;
  const msg = rowPayload<ChatMessage>(String(row.payload_json));
  const next = {...msg, localStatus};
  await db.execute(
    `UPDATE chat_messages SET payload_json = ?, local_status = ? WHERE id = ?`,
    [JSON.stringify(next), localStatus || null, String(row.id)],
  );
}

export async function markCachedMessageDeleted(
  messageId: string,
  deletedAt: string = new Date().toISOString(),
): Promise<ChatMessage | null> {
  const db = await getChatDb();
  const res = await db.execute(
    `SELECT id, payload_json FROM chat_messages WHERE id = ? LIMIT 1`,
    [messageId],
  );
  const row = res.rows?.[0];
  if (!row) return null;
  const current = rowPayload<ChatMessage>(String(row.payload_json));
  const next = applyMessageDeleted(current, deletedAt);
  await db.execute(
    `UPDATE chat_messages SET payload_json = ?, local_status = ? WHERE id = ?`,
    [JSON.stringify(next), next.localStatus || null, String(row.id)],
  );
  return next;
}

export async function getNewestMessageCursor(
  conversationId: string,
): Promise<string | null> {
  const db = await getChatDb();
  const res = await db.execute(
    `SELECT created_at FROM chat_messages
     WHERE conversation_id = ? AND id NOT LIKE 'local-%'
     ORDER BY created_at DESC
     LIMIT 1`,
    [conversationId],
  );
  const row = res.rows?.[0];
  return row ? String(row.created_at) : null;
}

export async function getOldestMessageCursor(
  conversationId: string,
): Promise<string | null> {
  const db = await getChatDb();
  const res = await db.execute(
    `SELECT created_at FROM chat_messages
     WHERE conversation_id = ? AND id NOT LIKE 'local-%'
     ORDER BY created_at ASC
     LIMIT 1`,
    [conversationId],
  );
  const row = res.rows?.[0];
  return row ? String(row.created_at) : null;
}

export type OutboxRow = {
  id: string;
  conversationId: string;
  clientMessageId: string;
  payload: Record<string, unknown>;
  draft: ChatMessage;
  attempts: number;
  lastError?: string | null;
  createdAt: string;
};

export async function enqueueOutbox(
  entry: Omit<OutboxRow, 'attempts' | 'createdAt'> & {attempts?: number},
): Promise<void> {
  const db = await getChatDb();
  const now = new Date().toISOString();
  await db.execute(
    `INSERT INTO chat_outbox (
       id, conversation_id, client_message_id, payload_json, draft_json,
       attempts, last_error, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       payload_json = excluded.payload_json,
       draft_json = excluded.draft_json,
       updated_at = excluded.updated_at`,
    [
      entry.id,
      entry.conversationId,
      entry.clientMessageId,
      JSON.stringify(entry.payload),
      JSON.stringify(entry.draft),
      entry.attempts || 0,
      now,
      now,
    ],
  );
}

export async function listOutbox(limit = 50): Promise<OutboxRow[]> {
  const db = await getChatDb();
  const res = await db.execute(
    `SELECT * FROM chat_outbox ORDER BY created_at ASC LIMIT ?`,
    [limit],
  );
  return (res.rows || []).map(r => ({
    id: String(r.id),
    conversationId: String(r.conversation_id),
    clientMessageId: String(r.client_message_id),
    payload: JSON.parse(String(r.payload_json)) as Record<string, unknown>,
    draft: JSON.parse(String(r.draft_json)) as ChatMessage,
    attempts: Number(r.attempts) || 0,
    lastError: r.last_error ? String(r.last_error) : null,
    createdAt: String(r.created_at),
  }));
}

export async function listOutboxForConversation(
  conversationId: string,
): Promise<OutboxRow[]> {
  const all = await listOutbox(100);
  return all.filter(r => r.conversationId === conversationId);
}

export async function removeOutbox(id: string): Promise<void> {
  const db = await getChatDb();
  await db.execute(`DELETE FROM chat_outbox WHERE id = ?`, [id]);
}

export async function bumpOutboxAttempt(
  id: string,
  errorMessage: string,
): Promise<void> {
  const db = await getChatDb();
  await db.execute(
    `UPDATE chat_outbox
     SET attempts = attempts + 1,
         last_error = ?,
         updated_at = ?
     WHERE id = ?`,
    [errorMessage.slice(0, 500), new Date().toISOString(), id],
  );
}

export async function saveMediaCacheEntry(entry: {
  attachmentId: string;
  remoteUrl?: string | null;
  localUri?: string | null;
  kind?: string | null;
}): Promise<void> {
  const db = await getChatDb();
  await db.execute(
    `INSERT INTO chat_media_cache (attachment_id, remote_url, local_uri, kind, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(attachment_id) DO UPDATE SET
       remote_url = excluded.remote_url,
       local_uri = COALESCE(excluded.local_uri, chat_media_cache.local_uri),
       kind = excluded.kind,
       updated_at = excluded.updated_at`,
    [
      entry.attachmentId,
      entry.remoteUrl || null,
      entry.localUri || null,
      entry.kind || null,
      new Date().toISOString(),
    ],
  );
}

export async function getMediaCacheEntry(attachmentId: string): Promise<{
  remoteUrl?: string | null;
  localUri?: string | null;
  kind?: string | null;
} | null> {
  const db = await getChatDb();
  const res = await db.execute(
    `SELECT remote_url, local_uri, kind FROM chat_media_cache WHERE attachment_id = ? LIMIT 1`,
    [attachmentId],
  );
  const row = res.rows?.[0];
  if (!row) return null;
  return {
    remoteUrl: row.remote_url ? String(row.remote_url) : null,
    localUri: row.local_uri ? String(row.local_uri) : null,
    kind: row.kind ? String(row.kind) : null,
  };
}
