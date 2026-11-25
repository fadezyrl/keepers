import {mergeMessages, newestCreatedAt} from '../src/chat/chatMerge';
import {ChatMessage} from '../src/chat/types';

function msg(partial: Partial<ChatMessage> & Pick<ChatMessage, 'id'>): ChatMessage {
  return {
    conversationId: 'c1',
    type: 'text',
    content: 'hi',
    attachments: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

describe('mergeMessages', () => {
  it('dedupes by clientMessageId replacing local draft', () => {
    const local = msg({
      id: 'local-abc',
      clientMessageId: 'abc',
      content: 'hello',
      localStatus: 'sending',
      createdAt: '2026-01-01T00:00:01.000Z',
    });
    const server = msg({
      id: 'server-1',
      clientMessageId: 'abc',
      content: 'hello',
      localStatus: 'sent',
      createdAt: '2026-01-01T00:00:01.100Z',
    });
    const merged = mergeMessages([local], [server]);
    expect(merged).toHaveLength(1);
    expect(merged[0].id).toBe('server-1');
    expect(merged[0].localStatus).toBe('sent');
  });

  it('dedupes by id and preserves order', () => {
    const a = msg({id: '1', content: 'a', createdAt: '2026-01-01T00:00:01.000Z'});
    const b = msg({id: '2', content: 'b', createdAt: '2026-01-01T00:00:02.000Z'});
    const b2 = msg({
      id: '2',
      content: 'b-updated',
      createdAt: '2026-01-01T00:00:02.000Z',
      receipt: {delivered: 1, read: 0, total: 2},
    });
    const merged = mergeMessages([a, b], [b2]);
    expect(merged.map(m => m.id)).toEqual(['1', '2']);
    expect(merged[1].content).toBe('b-updated');
    expect(merged[1].receipt?.delivered).toBe(1);
  });

  it('newestCreatedAt picks max watermark', () => {
    const merged = mergeMessages(
      [],
      [
        msg({id: '1', createdAt: '2026-01-01T00:00:01.000Z'}),
        msg({id: '2', createdAt: '2026-01-01T00:00:05.000Z'}),
      ],
    );
    expect(newestCreatedAt(merged)).toBe('2026-01-01T00:00:05.000Z');
  });
});
