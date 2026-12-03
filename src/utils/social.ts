export type SocialNetwork = 'instagram' | 'facebook' | 'tiktok';

/** Build a shareable profile URL from a handle or raw URL. */
export function socialUrl(network: SocialNetwork, value: string): string {
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const handle = trimmed.replace(/^@/, '').replace(/\s+/g, '');
  switch (network) {
    case 'instagram':
      return `https://instagram.com/${handle}`;
    case 'facebook':
      return `https://facebook.com/${encodeURIComponent(handle)}`;
    case 'tiktok':
      return `https://www.tiktok.com/@${handle}`;
    default:
      return trimmed;
  }
}

/** Persist handles without forcing full URLs; keep valid absolute URLs as-is. */
export function normalizeSocialInput(
  network: SocialNetwork,
  value: string,
): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return trimmed.replace(/^@/, '').replace(/\s+/g, '');
}

export function validateSocialInput(
  network: SocialNetwork,
  value: string,
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      if (!/^https?:$/i.test(url.protocol)) {
        return 'Enter a valid http(s) URL';
      }
      const host = url.hostname.toLowerCase();
      if (network === 'instagram' && !host.includes('instagram.com')) {
        return 'Use an Instagram URL or @handle';
      }
      if (network === 'facebook' && !host.includes('facebook.com') && !host.includes('fb.com')) {
        return 'Use a Facebook URL or name';
      }
      if (network === 'tiktok' && !host.includes('tiktok.com')) {
        return 'Use a TikTok URL or @handle';
      }
      return undefined;
    } catch {
      return 'Enter a valid URL or handle';
    }
  }
  if (trimmed.length < 2) {
    return 'Handle is too short';
  }
  if (/\s/.test(trimmed)) {
    return 'Remove spaces from the handle';
  }
  return undefined;
}
