import {
  filterBlockedMessages,
  isSenderBlocked,
} from '../src/chat/blockFilter';
import {ChatMessage} from '../src/chat/types';

function msg(
  partial: Partial<ChatMessage> & Pick<ChatMessage, 'id'>,
): ChatMessage {
  return {
    conversationId: 'c1',
    type: 'text',
    content: 'hi',
    attachments: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

describe('chat block filter', () => {
  it('hides messages from blocked senders for the viewer', () => {
    const messages = [
      msg({id: '1', sender: {id: 'a', name: 'A'}, content: 'from a'}),
      msg({id: '2', sender: {id: 'b', name: 'B'}, content: 'from b'}),
      msg({id: '3', sender: {id: 'me', name: 'Me'}, content: 'mine'}),
    ];
    const filtered = filterBlockedMessages(messages, ['b'], 'me');
    expect(filtered.map(m => m.id)).toEqual(['1', '3']);
  });

  it('keeps own messages even if somehow blocked', () => {
    const messages = [
      msg({id: '1', sender: {id: 'me', name: 'Me'}, content: 'mine'}),
    ];
    expect(filterBlockedMessages(messages, ['me'], 'me')).toHaveLength(1);
  });

  it('returns original list when no blocks', () => {
    const messages = [
      msg({id: '1', sender: {id: 'a', name: 'A'}}),
    ];
    expect(filterBlockedMessages(messages, [], 'me')).toBe(messages);
  });

  it('detects blocked senders', () => {
    expect(isSenderBlocked('a', ['a', 'b'], 'me')).toBe(true);
    expect(isSenderBlocked('me', ['me'], 'me')).toBe(false);
    expect(isSenderBlocked(null, ['a'], 'me')).toBe(false);
  });
});
