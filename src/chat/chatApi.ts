import {apiRequest, apiUpload, loadStoredAccessToken} from '../api/client';
import {API_BASE_URL} from '../config/api';
import {ChatAttachment, ChatConversation, ChatInboxItem, ChatMessage} from './types';

export async function fetchChatInbox() {
  return apiRequest<{items: ChatInboxItem[]}>('/chat/inbox');
}

export async function fetchConversation(id: string) {
  return apiRequest<ChatConversation>(`/chat/conversations/${id}`);
}

export async function fetchMessages(
  conversationId: string,
  params: {before?: string; after?: string; limit?: number} = {},
) {
  const qs = new URLSearchParams();
  if (params.before) qs.set('before', params.before);
  if (params.after) qs.set('after', params.after);
  if (params.limit) qs.set('limit', String(params.limit));
  const suffix = qs.toString() ? `?${qs}` : '';
  return apiRequest<{
    items: ChatMessage[];
    nextBefore: string | null;
    nextAfter?: string | null;
  }>(`/chat/conversations/${conversationId}/messages${suffix}`);
}

export async function openTripGroupChat(tripId: string) {
  return apiRequest<ChatConversation>(`/chat/trips/${tripId}/group`, {
    method: 'POST',
    body: '{}',
  });
}

export async function openTripPrivateChat(tripId: string) {
  return apiRequest<ChatConversation>(`/chat/trips/${tripId}/private`, {
    method: 'POST',
    body: '{}',
  });
}

export async function openPrivateAsMarshall(tripId: string, memberId: string) {
  return apiRequest<ChatConversation>(
    `/chat/trips/${tripId}/private/${memberId}`,
    {method: 'POST', body: '{}'},
  );
}

export async function openListingChat(listingId: string) {
  return apiRequest<ChatConversation>(
    `/chat/listings/${listingId}/conversation`,
    {method: 'POST', body: '{}'},
  );
}

export async function sendChatMessageRest(
  conversationId: string,
  payload: Record<string, unknown>,
) {
  return apiRequest<ChatMessage>(`/chat/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function uploadChatAttachment(
  conversationId: string,
  file: {uri: string; name: string; type: string},
  fields: Record<string, string>,
  onProgress?: (progress: {
    loaded: number;
    total: number;
    percent: number;
  }) => void,
) {
  const {prepareMediaForUpload} = await import('../utils/mediaCompress');
  const prepared = await prepareMediaForUpload(file);
  return apiUpload<ChatAttachment>(
    `/chat/conversations/${conversationId}/attachments`,
    prepared,
    fields,
    onProgress,
  );
}

export async function markConversationRead(
  conversationId: string,
  upToMessageId?: string,
) {
  return apiRequest(`/chat/conversations/${conversationId}/read`, {
    method: 'POST',
    body: JSON.stringify({upToMessageId: upToMessageId || null}),
  });
}

export async function markMessagesDelivered(
  conversationId: string,
  messageIds: string[],
) {
  return apiRequest(`/chat/conversations/${conversationId}/delivered`, {
    method: 'POST',
    body: JSON.stringify({messageIds}),
  });
}

export async function deleteChatMessage(messageId: string, reason?: string) {
  return apiRequest<{
    id: string;
    deleted: boolean;
    conversationId?: string;
    alreadyDeleted?: boolean;
  }>(`/chat/messages/${messageId}`, {
    method: 'DELETE',
    body: JSON.stringify({reason: reason || 'user_delete'}),
  });
}

export async function reportChatMessage(
  messageId: string,
  payload: {reason: string; details?: string | null},
) {
  return apiRequest(`/chat/messages/${messageId}/report`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function reportChatMember(
  userId: string,
  payload: {
    reason: string;
    details?: string | null;
    conversationId?: string | null;
  },
) {
  return apiRequest(`/chat/members/${userId}/report`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchChatMemberModeration(userId: string) {
  return apiRequest<{
    userId: string;
    isAdmin: boolean;
    canReportOrBlock: boolean;
  }>(`/chat/members/${userId}/moderation`);
}

export async function fetchBlockedUsers() {
  return apiRequest<{
    items: Array<{
      id: string;
      blockedUserId: string;
      reason?: string | null;
      createdAt: string;
      user: {id: string; name: string; avatar?: string | null};
    }>;
  }>('/chat/blocks');
}

export async function blockChatUser(
  userId: string,
  reason?: string | null,
) {
  return apiRequest('/chat/blocks', {
    method: 'POST',
    body: JSON.stringify({userId, reason: reason || null}),
  });
}

export async function unblockChatUser(userId: string) {
  return apiRequest(`/chat/blocks/${userId}`, {
    method: 'DELETE',
  });
}

export function chatSocketUrl() {
  // API_BASE_URL ends with /api — Socket.IO mounts on the HTTP origin root.
  return API_BASE_URL.replace(/\/api\/?$/, '');
}

export async function getAccessTokenForSocket() {
  return loadStoredAccessToken();
}
