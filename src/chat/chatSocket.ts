import {io, Socket} from 'socket.io-client';
import {chatSocketUrl, getAccessTokenForSocket} from './chatApi';
import {ChatMessage} from './types';

type Handlers = {
  onMessageNew?: (message: ChatMessage) => void;
  onMessageDeleted?: (payload: {
    messageId: string;
    conversationId: string;
  }) => void;
  onTyping?: (payload: {
    conversationId: string;
    userId: string;
    isTyping: boolean;
  }) => void;
  onReceipt?: (payload: {
    conversationId?: string;
    messageId?: string;
    messageIds?: string[];
    userId?: string;
    status?: string;
    deliveredAt?: string;
    readAt?: string;
  }) => void;
  onAccessRevoked?: (payload: {conversationId: string}) => void;
  onReady?: () => void;
  onDisconnect?: () => void;
  onReconnect?: () => void;
};

type JoinResult = {ok: boolean; error?: {message: string; code?: string}};

let socket: Socket | null = null;
let deviceId = `rn-${Date.now()}`;
let handlers: Handlers = {};
let connectPromise: Promise<Socket> | null = null;

/** Conversation the UI currently wants joined (survives reconnect). */
let desiredConversationId: string | null = null;
let desiredViewing = false;
let joinInFlight: Promise<JoinResult> | null = null;

export function getChatDeviceId() {
  return deviceId;
}

export function setChatDeviceId(id: string) {
  deviceId = id || deviceId;
}

export function isChatSocketConnected() {
  return Boolean(socket?.connected);
}

function bindCoreListeners(s: Socket) {
  s.off('connect');
  s.off('disconnect');
  s.off('chat:ready');
  s.off('chat:message.new');
  s.off('chat:message.deleted');
  s.off('chat:typing');
  s.off('chat:receipt.update');
  s.off('chat:access.revoked');

  s.on('connect', () => {
    handlers.onReady?.();
    handlers.onReconnect?.();
    rejoinDesiredConversation().catch(() => undefined);
  });

  s.on('disconnect', () => {
    handlers.onDisconnect?.();
  });

  s.on('chat:ready', () => {
    handlers.onReady?.();
    rejoinDesiredConversation().catch(() => undefined);
  });

  s.on('chat:message.new', (payload: {message: ChatMessage}) => {
    if (payload?.message) handlers.onMessageNew?.(payload.message);
  });
  s.on('chat:message.deleted', payload => handlers.onMessageDeleted?.(payload));
  s.on('chat:typing', payload => handlers.onTyping?.(payload));
  s.on('chat:receipt.update', payload => handlers.onReceipt?.(payload));
  s.on('chat:access.revoked', payload => handlers.onAccessRevoked?.(payload));
}

export function setChatSocketHandlers(next: Handlers) {
  handlers = {...handlers, ...next};
}

export async function connectChatSocket(nextHandlers: Handlers = {}) {
  setChatSocketHandlers(nextHandlers);
  const token = await getAccessTokenForSocket();
  if (!token) throw new Error('Not authenticated');

  if (socket?.connected) {
    return socket;
  }

  if (connectPromise) {
    return connectPromise;
  }

  connectPromise = new Promise<Socket>((resolve, reject) => {
    if (!socket) {
      socket = io(chatSocketUrl(), {
        path: '/socket.io',
        transports: ['websocket'],
        auth: {token, deviceId},
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 800,
        reconnectionDelayMax: 8000,
        timeout: 15000,
      });
      bindCoreListeners(socket);
    } else {
      socket.auth = {token, deviceId};
      if (!socket.connected) socket.connect();
    }

    const s = socket;
    const onOk = () => {
      cleanup();
      resolve(s);
    };
    const onErr = (err: Error) => {
      cleanup();
      // Keep socket for automatic reconnection; surface timeout only once.
      reject(err);
    };
    const timer = setTimeout(() => {
      onErr(new Error('Chat connection timed out'));
    }, 20000);

    const cleanup = () => {
      clearTimeout(timer);
      s.off('connect', onOk);
      s.off('connect_error', onConnectError);
      connectPromise = null;
    };

    const onConnectError = (err: Error) => {
      // Don't reject on every transient error while reconnecting; only if never connected.
      if (!s.connected && !s.active) {
        onErr(err);
      }
    };

    if (s.connected) {
      onOk();
      return;
    }
    s.once('connect', onOk);
    s.on('connect_error', onConnectError);
  });

  try {
    return await connectPromise;
  } catch (err) {
    connectPromise = null;
    throw err;
  }
}

export function waitForChatSocket(timeoutMs = 15000): Promise<Socket> {
  if (socket?.connected) return Promise.resolve(socket);
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const tryConnect = async () => {
      try {
        const s = await connectChatSocket();
        if (s.connected) {
          resolve(s);
          return;
        }
      } catch {
        // keep waiting until timeout
      }
      if (Date.now() - started >= timeoutMs) {
        reject(new Error('Chat socket not connected'));
        return;
      }
      setTimeout(tryConnect, 400);
    };
    tryConnect();
  });
}

async function emitJoin(conversationId: string): Promise<JoinResult> {
  const s = socket;
  if (!s?.connected) {
    return {ok: false, error: {message: 'Socket not connected', code: 'NOT_CONNECTED'}};
  }
  return new Promise(resolve => {
    s.emit('chat:join', {conversationId}, (ack: JoinResult) =>
      resolve(ack || {ok: false, error: {message: 'No ack'}}),
    );
  });
}

async function rejoinDesiredConversation() {
  if (!desiredConversationId || !socket?.connected) return;
  const join = await emitJoin(desiredConversationId);
  if (join.ok && desiredViewing) {
    socket.emit('chat:presence.viewing', {
      conversationId: desiredConversationId,
      viewing: true,
    });
  }
  return join;
}

/**
 * Waits for a live connection, then joins. Retries on reconnectable failures.
 * Does not treat "not connected yet" as a final user-facing error.
 */
export async function joinConversation(
  conversationId: string,
  options: {timeoutMs?: number; retries?: number} = {},
): Promise<JoinResult> {
  desiredConversationId = conversationId;
  const timeoutMs = options.timeoutMs ?? 20000;
  const retries = options.retries ?? 5;

  if (joinInFlight) {
    await joinInFlight.catch(() => undefined);
  }

  joinInFlight = (async () => {
    let last: JoinResult = {
      ok: false,
      error: {message: 'Unable to join chat'},
    };
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        await waitForChatSocket(timeoutMs);
      } catch {
        last = {
          ok: false,
          error: {
            message: 'Still connecting to chat…',
            code: 'CONNECTING',
          },
        };
        continue;
      }
      last = await emitJoin(conversationId);
      if (last.ok) return last;
      const code = last.error?.code || '';
      const msg = last.error?.message || '';
      const transient =
        code === 'NOT_CONNECTED' ||
        /not connected|timeout|temporarily/i.test(msg);
      if (!transient) return last;
      await new Promise<void>(r => setTimeout(() => r(), 500 * (attempt + 1)));
    }
    return last;
  })();

  try {
    return await joinInFlight;
  } finally {
    joinInFlight = null;
  }
}

export function leaveConversation(conversationId: string) {
  if (desiredConversationId === conversationId) {
    desiredConversationId = null;
    desiredViewing = false;
  }
  socket?.emit('chat:leave', {conversationId});
}

export function setViewing(conversationId: string, viewing: boolean) {
  if (desiredConversationId === conversationId) {
    desiredViewing = viewing;
  }
  if (!socket?.connected) return;
  socket.emit('chat:presence.viewing', {conversationId, viewing});
}

export function emitTyping(conversationId: string, isTyping: boolean) {
  if (!socket?.connected) return;
  socket.emit('chat:typing', {conversationId, isTyping});
}

export function getChatSocket() {
  return socket;
}

export function disconnectChatSocket() {
  desiredConversationId = null;
  desiredViewing = false;
  connectPromise = null;
  joinInFlight = null;
  if (!socket) return;
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
  handlers = {};
}

export function socketSendMessage(
  conversationId: string,
  payload: Record<string, unknown>,
) {
  return new Promise<{
    ok: boolean;
    message?: ChatMessage;
    error?: {code?: string; message: string};
  }>(resolve => {
    if (!socket?.connected) {
      resolve({
        ok: false,
        error: {message: 'Socket not connected', code: 'NOT_CONNECTED'},
      });
      return;
    }
    socket.emit(
      'chat:message.send',
      {conversationId, ...payload},
      (ack: any) => resolve(ack || {ok: false}),
    );
  });
}

export function socketAckDelivered(
  conversationId: string,
  messageIds: string[],
) {
  if (!socket?.connected || !messageIds.length) return;
  socket.emit('chat:receipt.delivered', {conversationId, messageIds});
}

export function socketAckRead(conversationId: string, upToMessageId?: string) {
  if (!socket?.connected) return;
  socket.emit('chat:receipt.read', {conversationId, upToMessageId});
}
