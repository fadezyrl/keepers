import NetInfo from '@react-native-community/netinfo';
import {sendChatMessageRest} from './chatApi';
import {
  bumpOutboxAttempt,
  enqueueOutbox,
  listOutbox,
  removeOutbox,
  replaceLocalDraft,
  updateLocalMessageStatus,
} from './chatRepository';
import {socketSendMessage} from './chatSocket';
import {ChatMessage} from './types';

let draining = false;
let started = false;
let netUnsub: (() => void) | null = null;

export async function queueOutgoingMessage(params: {
  conversationId: string;
  clientMessageId: string;
  payload: Record<string, unknown>;
  draft: ChatMessage;
}): Promise<void> {
  await enqueueOutbox({
    id: params.clientMessageId,
    conversationId: params.conversationId,
    clientMessageId: params.clientMessageId,
    payload: params.payload,
    draft: params.draft,
  });
}

async function deliverOne(entry: Awaited<ReturnType<typeof listOutbox>>[number]) {
  const viaSocket = await socketSendMessage(entry.conversationId, entry.payload);
  if (viaSocket.ok && viaSocket.message) {
    await replaceLocalDraft(
      entry.conversationId,
      entry.clientMessageId,
      viaSocket.message,
    );
    await removeOutbox(entry.id);
    return {ok: true as const, message: viaSocket.message};
  }

  try {
    const saved = await sendChatMessageRest(entry.conversationId, entry.payload);
    await replaceLocalDraft(entry.conversationId, entry.clientMessageId, saved);
    await removeOutbox(entry.id);
    return {ok: true as const, message: saved};
  } catch (err) {
    const message =
      err && typeof err === 'object' && 'message' in err
        ? String((err as {message: string}).message)
        : 'Send failed';
    await bumpOutboxAttempt(entry.id, message);
    await updateLocalMessageStatus(
      entry.conversationId,
      entry.clientMessageId,
      'failed',
    );
    return {ok: false as const, error: message};
  }
}

export async function drainChatOutbox(): Promise<{
  sent: number;
  failed: number;
}> {
  if (draining) return {sent: 0, failed: 0};
  draining = true;
  let sent = 0;
  let failed = 0;
  try {
    const net = await NetInfo.fetch();
    const online = Boolean(
      net.isConnected && net.isInternetReachable !== false,
    );
    if (!online) return {sent: 0, failed: 0};

    const pending = await listOutbox(40);
    for (const entry of pending) {
      const result = await deliverOne(entry);
      if (result.ok) sent += 1;
      else failed += 1;
    }
  } finally {
    draining = false;
  }
  return {sent, failed};
}

export function startChatOutboxWatcher() {
  if (started) return;
  started = true;
  netUnsub = NetInfo.addEventListener(state => {
    const online = Boolean(
      state.isConnected && state.isInternetReachable !== false,
    );
    if (online) {
      drainChatOutbox().catch(() => undefined);
    }
  });
  drainChatOutbox().catch(() => undefined);
}

export function stopChatOutboxWatcher() {
  started = false;
  netUnsub?.();
  netUnsub = null;
}
