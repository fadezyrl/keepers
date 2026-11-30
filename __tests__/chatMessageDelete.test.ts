import {
  applyMessageDeleted,
  canDeleteOwnMessage,
  isProtectedChatSender,
  markMessagesDeleted,
} from '../src/chat/chatMerge';
import {ChatMessage} from '../src/chat/types';

function msg(
  partial: Partial<ChatMessage> & Pick<ChatMessage, 'id'>,
): ChatMessage {
  return {
    conversationId: 'c1',
    type: 'text',
    content: 'hello',
    attachments: [
      {
        id: 'a1',
        kind: 'image',
        mimeType: 'image/jpeg',
        byteSize: 10,
        url: 'https://example.com/a.jpg',
      },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    sender: {id: 'me', name: 'Me'},
    ...partial,
  };
}

describe('own message soft-delete helpers', () => {
  it('only allows deleting own sent server messages', () => {
    expect(
      canDeleteOwnMessage(
        msg({id: 'server-1', sender: {id: 'me', name: 'Me'}}),
        'me',
      ),
    ).toBe(true);
    expect(
      canDeleteOwnMessage(
        msg({id: 'server-1', sender: {id: 'other', name: 'Other'}}),
        'me',
      ),
    ).toBe(false);
    expect(
      canDeleteOwnMessage(
        msg({id: 'local-1', localStatus: 'sending'}),
        'me',
      ),
    ).toBe(false);
    expect(
      canDeleteOwnMessage(
        msg({
          id: 'server-1',
          deletedAt: '2026-01-01T00:00:01.000Z',
          content: null,
          attachments: [],
        }),
        'me',
      ),
    ).toBe(false);
  });

  it('protects admin senders from report/block affordances', () => {
    expect(
      isProtectedChatSender(
        msg({
          id: '1',
          sender: {id: 'admin', name: 'Admin', isAdmin: true},
        }),
      ),
    ).toBe(true);
    expect(
      isProtectedChatSender(
        msg({id: '1', sender: {id: 'admin', name: 'Admin'}}),
        [{id: 'admin', isAdmin: true}],
      ),
    ).toBe(true);
    expect(
      isProtectedChatSender(
        msg({id: '1', sender: {id: 'member', name: 'Member'}}),
        [{id: 'member', isAdmin: false}],
      ),
    ).toBe(false);
  });

  it('clears content and attachments when applying delete', () => {
    const deleted = applyMessageDeleted(
      msg({id: 'server-1'}),
      '2026-01-02T00:00:00.000Z',
    );
    expect(deleted.content).toBeNull();
    expect(deleted.attachments).toEqual([]);
    expect(deleted.deletedAt).toBe('2026-01-02T00:00:00.000Z');
  });

  it('updates matching messages in the thread list for realtime render', () => {
    const list = [
      msg({id: '1', content: 'keep'}),
      msg({id: '2', content: 'remove me'}),
    ];
    const next = markMessagesDeleted(list, '2', '2026-01-03T00:00:00.000Z');
    expect(next[0].content).toBe('keep');
    expect(next[1].content).toBeNull();
    expect(next[1].attachments).toEqual([]);
    expect(next[1].deletedAt).toBe('2026-01-03T00:00:00.000Z');
  });
});
