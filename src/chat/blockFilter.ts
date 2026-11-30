import {ChatMessage} from './types';

/** Hide messages from blocked senders for the current viewer only. */
export function filterBlockedMessages(
  messages: ChatMessage[],
  blockedUserIds: Iterable<string> | null | undefined,
  viewerId?: string | null,
): ChatMessage[] {
  const blocked = new Set(
    Array.from(blockedUserIds || []).filter(Boolean),
  );
  if (!blocked.size) return messages;
  return messages.filter(message => {
    const senderId = message.sender?.id;
    if (!senderId) return true;
    if (viewerId && senderId === viewerId) return true;
    return !blocked.has(senderId);
  });
}

export function isSenderBlocked(
  senderId: string | null | undefined,
  blockedUserIds: Iterable<string> | null | undefined,
  viewerId?: string | null,
): boolean {
  if (!senderId) return false;
  if (viewerId && senderId === viewerId) return false;
  const blocked = new Set(Array.from(blockedUserIds || []).filter(Boolean));
  return blocked.has(senderId);
}
