jest.mock('../src/chat/chatApi', () => ({
  chatSocketUrl: () => 'http://localhost:3000',
  getAccessTokenForSocket: jest.fn(async () => 'token'),
}));

describe('chatSocket lifecycle', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  it('waits for connection before joining and does not fail immediately', async () => {
    const sio = require('socket.io-client');
    const sock = sio.__socket;
    const handlers = sio.__handlers;
    sock.connected = false;
    sock.emit.mockClear();
    sio.io.mockClear();

    const {
      connectChatSocket,
      joinConversation,
      disconnectChatSocket,
    } = require('../src/chat/chatSocket');

    const connectPromise = connectChatSocket();
    setTimeout(() => {
      sock.connected = true;
      handlers.connect?.();
    }, 20);
    await connectPromise;

    sock.emit.mockImplementation(
      (event: string, _payload: unknown, ack?: Function) => {
        if (event === 'chat:join' && typeof ack === 'function') {
          ack({ok: true});
        }
      },
    );

    const join = await joinConversation('conv-1', {
      timeoutMs: 5000,
      retries: 2,
    });
    expect(join.ok).toBe(true);
    expect(sio.io).toHaveBeenCalled();
    disconnectChatSocket();
  });

  it('socketSendMessage returns NOT_CONNECTED when offline without throwing', async () => {
    const sio = require('socket.io-client');
    sio.__socket.connected = false;
    const {socketSendMessage, disconnectChatSocket} = require('../src/chat/chatSocket');
    const result = await socketSendMessage('conv-1', {
      messageType: 'text',
      content: 'hi',
      clientMessageId: 'x',
    });
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('NOT_CONNECTED');
    disconnectChatSocket();
  });
});