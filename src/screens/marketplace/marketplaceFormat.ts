import type {MarketplaceCategory, MarketplaceListing} from '../../api/communityApi';
import type {IconName} from '../../components';

export type MarketplaceSegment = 'buy' | 'sell' | 'mine';

export function formatMarketplacePrice(cents: number, currency = 'AED') {
  const major = cents / 100;
  const formatted = Number.isInteger(major)
    ? major.toLocaleString('en-AE')
    : major.toLocaleString('en-AE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `${currency} ${formatted}`;
}

export function marketplaceSellerName(listing: MarketplaceListing) {
  if (listing.seller?.displayName?.trim()) return listing.seller.displayName.trim();
  const parts = [listing.seller?.firstName, listing.seller?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  if (parts) return parts;
  if (listing.seller?.username) return listing.seller.username;
  return 'Keepers Member';
}

export function marketplaceStatusLabel(status: string) {
  switch (status) {
    case 'draft':
      return 'Draft';
    case 'pending_review':
      return 'Pending approval';
    case 'published':
      return 'Active';
    case 'rejected':
      return 'Rejected';
    case 'archived':
      return 'Inactive';
    case 'sold':
      return 'Sold';
    default:
      return status.replace(/_/g, ' ');
  }
}

/** Primary category tiles shown on Buy (matched by slug). */
export const MARKETPLACE_PRIMARY_CATEGORY_SLUGS = [
  'jeep-accessories',
  'tires-wheels',
  'suspension',
  'recovery',
  'camping',
] as const;

export function marketplaceCategoryIcon(slug?: string | null): IconName {
  switch (slug) {
    case 'jeep-accessories':
    case 'used-parts':
    case 'merchandise':
      return 'car';
    case 'tires-wheels':
      return 'trips';
    case 'suspension':
      return 'settings';
    case 'recovery':
      return 'alert';
    case 'camping':
    case 'kayaks':
      return 'map-pin';
    case 'clothing':
      return 'user';
    case 'services':
      return 'badge';
    default:
      return 'star';
  }
}

export function marketplaceCategoryLabel(slug?: string | null, name?: string) {
  if (slug === 'jeep-accessories') return 'Accessories';
  if (slug === 'tires-wheels') return 'Tyres & Wheels';
  return name || 'Category';
}

export function pickPrimaryCategories(categories: MarketplaceCategory[]) {
  const bySlug = new Map(categories.map(c => [c.slug, c]));
  const primary = MARKETPLACE_PRIMARY_CATEGORY_SLUGS.map(slug => bySlug.get(slug)).filter(
    (c): c is MarketplaceCategory => Boolean(c),
  );
  if (primary.length > 0) return primary;
  return categories.slice(0, 5);
}

export function listingPostedLabel(listing: MarketplaceListing) {
  const raw = listing.publishedAt || listing.createdAt;
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-AE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
