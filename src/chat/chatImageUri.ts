import type {ChatAttachment} from './types';

/**
 * Prefer the original/full-resolution chat image URL for the viewer.
 * Falls back to thumbnail only when the full URL is missing.
 */
export const resolveChatImageViewerUri = (
  att: Pick<ChatAttachment, 'url' | 'thumbnailUrl'>,
): string | null => {
  const full = typeof att.url === 'string' ? att.url.trim() : '';
  if (full) {
    return full;
  }
  const thumb =
    typeof att.thumbnailUrl === 'string' ? att.thumbnailUrl.trim() : '';
  return thumb || null;
};

/**
 * Bubble preview may use a smaller thumbnail when present; otherwise the main URL.
 */
export const resolveChatImagePreviewUri = (
  att: Pick<ChatAttachment, 'url' | 'thumbnailUrl'>,
): string | null => {
  const thumb =
    typeof att.thumbnailUrl === 'string' ? att.thumbnailUrl.trim() : '';
  if (thumb) {
    return thumb;
  }
  const full = typeof att.url === 'string' ? att.url.trim() : '';
  return full || null;
};
