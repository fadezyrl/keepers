import {Image} from 'react-native';
import {getMediaCacheEntry, saveMediaCacheEntry} from './chatRepository';
import {ChatAttachment, ChatMessage} from './types';

/**
 * Persist attachment URL metadata by stable attachment id and prefetch images.
 * Signed URLs rotate; we refresh stored remote_url on every sync and reuse
 * Image HTTP disk cache while the URL remains valid.
 */
export async function cacheMessageMedia(messages: ChatMessage[]): Promise<void> {
  for (const msg of messages) {
    for (const att of msg.attachments || []) {
      await cacheAttachment(att);
    }
  }
}

export async function cacheAttachment(att: ChatAttachment): Promise<void> {
  if (!att?.id) return;
  await saveMediaCacheEntry({
    attachmentId: att.id,
    remoteUrl: att.url || null,
    kind: att.kind,
  });
  if (att.kind === 'image' && att.url) {
    Image.prefetch(att.url).catch(() => undefined);
  }
}

export async function resolveAttachmentUri(
  att: ChatAttachment,
): Promise<string | null> {
  if (!att?.id) return att?.url || null;
  const cached = await getMediaCacheEntry(att.id);
  if (cached?.localUri) return cached.localUri;
  if (att.url) {
    await saveMediaCacheEntry({
      attachmentId: att.id,
      remoteUrl: att.url,
      kind: att.kind,
    });
    return att.url;
  }
  return cached?.remoteUrl || null;
}
