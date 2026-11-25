import {
  fetchChatInbox,
  fetchConversation,
  fetchMessages,
  markConversationRead,
  markMessagesDelivered,
} from './chatApi';
import {cacheMessageMedia} from './chatMediaCache';
import {
  getCachedConversation,
  getCachedInbox,
  getCachedMessages,
  getNewestMessageCursor,
  getOldestMessageCursor,
  saveConversation,
  saveInbox,
  upsertMessages,
} from './chatRepository';
import {socketAckDelivered, socketAckRead} from './chatSocket';
import {ChatConversation, ChatInboxItem, ChatMessage} from './types';

export type ThreadHydration = {
  conversation: ChatConversation | null;
  messages: ChatMessage[];
  fromCache: boolean;
  nextBefore: string | null;
};

export async function hydrateInbox(): Promise<{
  items: ChatInboxItem[];
  fromCache: boolean;
}> {
  const cached = await getCachedInbox();
  return {items: cached, fromCache: cached.length > 0};
}

export async function syncInbox(): Promise<ChatInboxItem[]> {
  const data = await fetchChatInbox();
  const items = data.items || [];
  await saveInbox(items);
  return items;
}

export async function hydrateThread(
  conversationId: string,
): Promise<ThreadHydration> {
  const [conversation, messages] = await Promise.all([
    getCachedConversation(conversationId),
    getCachedMessages(conversationId, 80),
  ]);
  const oldest = messages.length ? messages[0].createdAt : null;
  return {
    conversation,
    messages,
    fromCache: Boolean(conversation || messages.length),
    nextBefore: oldest,
  };
}

export async function syncConversationMeta(
  conversationId: string,
): Promise<ChatConversation> {
  const data = await fetchConversation(conversationId);
  await saveConversation(data);
  return data;
}

/**
 * Silent catch-up: pull messages newer than local watermark, or initial page
 * when the local store is empty.
 */
export async function syncNewerMessages(
  conversationId: string,
  viewerId: string,
): Promise<{messages: ChatMessage[]; nextBefore: string | null}> {
  const after = await getNewestMessageCursor(conversationId);

  if (after) {
    const data = await fetchMessages(conversationId, {after, limit: 100});
    const items = data.items || [];
    if (items.length) {
      await upsertMessages(conversationId, items);
      await cacheMessageMedia(items);
      await ackIncoming(conversationId, items, viewerId);
    }
    const merged = await getCachedMessages(conversationId, 200);
    const oldest = await getOldestMessageCursor(conversationId);
    return {messages: merged, nextBefore: oldest};
  }

  const data = await fetchMessages(conversationId, {limit: 40});
  const items = data.items || [];
  if (items.length) {
    await upsertMessages(conversationId, items);
    await cacheMessageMedia(items);
    await ackIncoming(conversationId, items, viewerId);
  }
  await markConversationRead(conversationId).catch(() => undefined);
  socketAckRead(conversationId);
  return {
    messages: await getCachedMessages(conversationId, 200),
    nextBefore: data.nextBefore,
  };
}

export async function syncOlderMessages(
  conversationId: string,
  before: string,
): Promise<{messages: ChatMessage[]; nextBefore: string | null}> {
  const data = await fetchMessages(conversationId, {before, limit: 40});
  const items = data.items || [];
  if (items.length) {
    await upsertMessages(conversationId, items);
    await cacheMessageMedia(items);
  }
  return {
    messages: await getCachedMessages(conversationId, 500),
    nextBefore: data.nextBefore,
  };
}

export async function persistIncomingMessage(
  message: ChatMessage,
): Promise<ChatMessage[]> {
  await upsertMessages(message.conversationId, [
    {...message, localStatus: 'sent'},
  ]);
  await cacheMessageMedia([message]);
  return getCachedMessages(message.conversationId, 200);
}

async function ackIncoming(
  conversationId: string,
  items: ChatMessage[],
  viewerId: string,
) {
  const ids = items.filter(m => m.sender?.id !== viewerId).map(m => m.id);
  if (!ids.length) return;
  socketAckDelivered(conversationId, ids);
  markMessagesDelivered(conversationId, ids).catch(() => undefined);
  await markConversationRead(conversationId).catch(() => undefined);
  socketAckRead(conversationId);
}
