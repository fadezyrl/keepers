import {API_BASE_URL} from '../config/api';
import {apiRequest} from './client';

export function communityAssetUrl(path?: string | null): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  const base = API_BASE_URL.replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

// —— Community ——

export type CommunityAuthor = {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  username?: string | null;
  avatarUrl?: string | null;
};

export type CommunityPostMedia = {
  id: string;
  mediaUrl: string;
  mediaType: 'image' | 'video' | string;
  thumbUrl?: string | null;
  sortOrder?: number;
};

export type CommunityPost = {
  id: string;
  authorId: string;
  author: CommunityAuthor;
  postType: string;
  body: string;
  category?: string | null;
  tripId?: string | null;
  adventureRouteId?: string | null;
  vehicleId?: string | null;
  status: string;
  likeCount: number;
  commentCount: number;
  bookmarkCount: number;
  media: CommunityPostMedia[];
  likedByMe?: boolean;
  bookmarkedByMe?: boolean;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
};

export type CommunityComment = {
  id: string;
  postId: string;
  parentId?: string | null;
  body: string;
  author: CommunityAuthor;
  createdAt: string;
  updatedAt?: string;
};

export type CommunityFollowMember = {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  username?: string | null;
  avatarUrl?: string | null;
  followedAt?: string;
};

export async function listCommunityFeedRequest(params?: {
  cursor?: string;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.cursor) qs.set('cursor', params.cursor);
  if (params?.limit != null) qs.set('limit', String(params.limit));
  const q = qs.toString();
  return apiRequest<{items: CommunityPost[]; nextCursor: string | null}>(
    `/community/feed${q ? `?${q}` : ''}`,
  );
}

export async function createCommunityPostRequest(body: {
  body: string;
  postType?: string;
  status?: 'draft' | 'published';
  tripId?: string | null;
  adventureRouteId?: string | null;
  vehicleId?: string | null;
  category?: string | null;
  media?: Array<{mediaUrl: string; mediaType?: string; thumbUrl?: string}>;
}) {
  return apiRequest<CommunityPost>('/community/posts', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function getCommunityPostRequest(id: string) {
  return apiRequest<CommunityPost>(`/community/posts/${id}`);
}

export async function updateCommunityPostRequest(
  id: string,
  body: {body?: string; category?: string | null; status?: string},
) {
  return apiRequest<CommunityPost>(`/community/posts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteCommunityPostRequest(id: string) {
  return apiRequest<{id: string; deleted: boolean}>(`/community/posts/${id}`, {
    method: 'DELETE',
  });
}

export async function toggleCommunityReactionRequest(
  postId: string,
  reaction: 'like' | 'fire' | 'support' = 'like',
) {
  return apiRequest<{postId: string; reaction: string; active: boolean}>(
    `/community/posts/${postId}/reactions`,
    {method: 'POST', body: JSON.stringify({reaction})},
  );
}

export async function listCommunityCommentsRequest(
  postId: string,
  params?: {limit?: number; offset?: number},
) {
  const qs = new URLSearchParams();
  if (params?.limit != null) qs.set('limit', String(params.limit));
  if (params?.offset != null) qs.set('offset', String(params.offset));
  const q = qs.toString();
  return apiRequest<{items: CommunityComment[]; limit: number; offset: number}>(
    `/community/posts/${postId}/comments${q ? `?${q}` : ''}`,
  );
}

export async function addCommunityCommentRequest(
  postId: string,
  body: {body: string; parentId?: string | null},
) {
  return apiRequest<CommunityComment>(`/community/posts/${postId}/comments`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function deleteCommunityCommentRequest(commentId: string) {
  return apiRequest<{id: string; deleted: boolean}>(
    `/community/comments/${commentId}`,
    {method: 'DELETE'},
  );
}

export async function toggleCommunityBookmarkRequest(postId: string) {
  return apiRequest<{postId: string; bookmarked: boolean}>(
    `/community/posts/${postId}/bookmark`,
    {method: 'POST', body: JSON.stringify({})},
  );
}

export async function followMemberRequest(userId: string) {
  return apiRequest<{followingId: string; following: boolean}>(
    `/community/follow/${userId}`,
    {method: 'POST', body: JSON.stringify({})},
  );
}

export async function unfollowMemberRequest(userId: string) {
  return apiRequest<{followingId: string; following: boolean}>(
    `/community/follow/${userId}`,
    {method: 'DELETE'},
  );
}

export async function listFollowersRequest(
  userId: string,
  params?: {limit?: number; offset?: number},
) {
  const qs = new URLSearchParams();
  if (params?.limit != null) qs.set('limit', String(params.limit));
  if (params?.offset != null) qs.set('offset', String(params.offset));
  const q = qs.toString();
  return apiRequest<{items: CommunityFollowMember[]}>(
    `/community/followers/${userId}${q ? `?${q}` : ''}`,
  );
}

export async function listFollowingRequest(
  userId: string,
  params?: {limit?: number; offset?: number},
) {
  const qs = new URLSearchParams();
  if (params?.limit != null) qs.set('limit', String(params.limit));
  if (params?.offset != null) qs.set('offset', String(params.offset));
  const q = qs.toString();
  return apiRequest<{items: CommunityFollowMember[]}>(
    `/community/following/${userId}${q ? `?${q}` : ''}`,
  );
}

export async function createCommunityReportRequest(body: {
  targetType: 'post' | 'comment' | 'profile' | 'media' | 'listing';
  targetId: string;
  reason?: string;
  details?: string;
}) {
  return apiRequest<{id: string}>('/community/reports', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// —— Passport ——

export type PassportStamp = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  category?: string | null;
  iconKey?: string | null;
  verificationStatus: string;
  sourceType?: string | null;
  sourceId?: string | null;
  issuedAt: string;
  isVerified: boolean;
};

export type PassportAchievement = {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  iconKey?: string | null;
  type?: string | null;
  awardedAt: string;
};

export type PassportTripEntry = {
  tripId: string;
  title: string;
  tripDate?: string | null;
  status: string;
  locationLabel?: string | null;
};

export type PassportCertificate = {
  id: string;
  certificateCode: string;
  manualTitle: string;
  manualSlug: string;
  issuedAt: string;
};

export type AdventurePassport = {
  member: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    username?: string | null;
    avatarUrl?: string | null;
    membershipNumber?: string | null;
    membershipDisplayName?: string | null;
    membershipCode?: string | null;
    membershipRank?: number | null;
    completedTrips: number;
  };
  stamps: PassportStamp[];
  progressionAchievements: PassportAchievement[];
  adventureHistory: PassportTripEntry[];
  academyCertificates: PassportCertificate[];
  privacy: {
    publicEnabled: boolean;
    hasShareToken: boolean;
  };
  note?: string;
};

export async function getMyPassportRequest() {
  return apiRequest<AdventurePassport>('/passport/me');
}

export async function getMemberPassportRequest(userId: string) {
  return apiRequest<AdventurePassport>(`/passport/members/${userId}`);
}

export async function listPassportStampDefinitionsRequest() {
  return apiRequest<{
    items: Array<{
      id: string;
      code: string;
      name: string;
      description?: string | null;
      category?: string | null;
      iconKey?: string | null;
      issuingRule?: string | null;
    }>;
  }>('/passport/stamps/definitions');
}

export async function setPassportPrivacyRequest(body: {publicEnabled: boolean}) {
  return apiRequest<{publicEnabled: boolean; shareToken?: string | null}>(
    '/passport/privacy',
    {method: 'POST', body: JSON.stringify(body)},
  );
}

// —— Rewards ——

export type RewardCatalogItem = {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  category?: string | null;
  pointsCost: number;
  inventory?: number | null;
  status: string;
  terms?: string | null;
  expiresAt?: string | null;
};

export type LoyaltyLedgerEntry = {
  id: string;
  entryType: string;
  points: number;
  balanceAfter: number;
  sourceType?: string | null;
  sourceId?: string | null;
  reason?: string | null;
  createdAt: string;
};

export type RewardRedemption = {
  id: string;
  userId?: string;
  rewardId: string;
  rewardTitle?: string;
  rewardCode?: string;
  pointsSpent: number;
  status: string;
  createdAt: string;
  fulfilledAt?: string | null;
};

export async function getRewardsLedgerRequest(params?: {
  limit?: number;
  offset?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.limit != null) qs.set('limit', String(params.limit));
  if (params?.offset != null) qs.set('offset', String(params.offset));
  const q = qs.toString();
  return apiRequest<{balance: number; items: LoyaltyLedgerEntry[]}>(
    `/rewards/ledger${q ? `?${q}` : ''}`,
  );
}

export async function listRewardsCatalogRequest(params?: {status?: string}) {
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  const q = qs.toString();
  return apiRequest<{items: RewardCatalogItem[]}>(
    `/rewards/catalog${q ? `?${q}` : ''}`,
  );
}

export async function redeemRewardRequest(rewardId: string) {
  return apiRequest<{
    id: string;
    status: string;
    pointsSpent: number;
    rewardId: string;
  }>(`/rewards/redeem/${rewardId}`, {method: 'POST', body: JSON.stringify({})});
}

export async function listRewardRedemptionsRequest(params?: {status?: string}) {
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  const q = qs.toString();
  return apiRequest<{items: RewardRedemption[]}>(
    `/rewards/redemptions${q ? `?${q}` : ''}`,
  );
}

// —— Marketplace ——

export type MarketplaceCategory = {
  id: string;
  slug: string;
  name: string;
};

export type MarketplaceSeller = {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  displayName: string;
  username?: string | null;
  avatarUrl?: string | null;
  membershipLabel?: string | null;
  membershipNumber?: string | null;
  memberSince?: string | null;
};

export type MarketplaceListing = {
  id: string;
  sellerId: string;
  categoryId?: string | null;
  categoryName?: string | null;
  title: string;
  description?: string | null;
  listingType: string;
  priceCents: number;
  currency: string;
  inventory: number;
  images: string[];
  status: string;
  condition?: 'new' | 'used' | null;
  locationText?: string | null;
  showContactPhone?: boolean;
  /** Present only when seller opted in; never invent. */
  contactPhone?: string | null;
  contactAvailable?: boolean;
  isFeatured?: boolean;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  seller?: MarketplaceSeller | null;
  favoritedByMe?: boolean;
};

export type MarketplaceCart = {
  items: Array<{
    id: string;
    listingId: string;
    title: string;
    quantity: number;
    unitPriceCents: number;
    currency: string;
    inventory: number;
    listingStatus: string;
    lineTotalCents: number;
    images: string[];
  }>;
  subtotalCents: number;
  currency: string;
};

export type MarketplaceOrder = {
  id: string;
  buyerId?: string;
  status: string;
  totalCents: number;
  currency: string;
  createdAt: string;
};

export async function listMarketplaceCategoriesRequest() {
  return apiRequest<{items: MarketplaceCategory[]}>('/marketplace/categories');
}

export async function listMarketplaceListingsRequest(params?: {
  categoryId?: string;
  q?: string;
  cursor?: string;
  limit?: number;
  status?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  condition?: 'new' | 'used';
}) {
  const qs = new URLSearchParams();
  if (params?.categoryId) qs.set('categoryId', params.categoryId);
  if (params?.q) qs.set('q', params.q);
  if (params?.cursor) qs.set('cursor', params.cursor);
  if (params?.limit != null) qs.set('limit', String(params.limit));
  if (params?.status) qs.set('status', params.status);
  if (params?.minPriceCents != null) {
    qs.set('minPriceCents', String(params.minPriceCents));
  }
  if (params?.maxPriceCents != null) {
    qs.set('maxPriceCents', String(params.maxPriceCents));
  }
  if (params?.condition) qs.set('condition', params.condition);
  const q = qs.toString();
  return apiRequest<{items: MarketplaceListing[]; nextCursor: string | null}>(
    `/marketplace/listings${q ? `?${q}` : ''}`,
  );
}

export async function getMarketplaceListingRequest(id: string) {
  return apiRequest<MarketplaceListing>(`/marketplace/listings/${id}`);
}

export async function listMyMarketplaceListingsRequest(params?: {
  status?: string;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  if (params?.limit != null) qs.set('limit', String(params.limit));
  const q = qs.toString();
  return apiRequest<{items: MarketplaceListing[]}>(
    `/marketplace/listings/mine${q ? `?${q}` : ''}`,
  );
}

export async function createMarketplaceListingRequest(body: {
  title: string;
  description?: string;
  categoryId?: string | null;
  listingType?: 'product' | 'service';
  priceCents: number;
  currency?: string;
  inventory?: number;
  images?: string[];
  status?: 'draft' | 'pending_review';
  condition?: 'new' | 'used' | null;
  locationText?: string | null;
  showContactPhone?: boolean;
  contactPhone?: string | null;
}) {
  return apiRequest<MarketplaceListing>('/marketplace/listings', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateMarketplaceListingRequest(
  id: string,
  body: {
    title?: string;
    description?: string | null;
    categoryId?: string | null;
    listingType?: 'product' | 'service';
    priceCents?: number;
    currency?: string;
    inventory?: number;
    images?: string[];
    status?: 'draft' | 'pending_review' | 'archived' | 'sold';
    submitForReview?: boolean;
    condition?: 'new' | 'used' | null;
    locationText?: string | null;
    showContactPhone?: boolean;
    contactPhone?: string | null;
  },
) {
  return apiRequest<MarketplaceListing>(`/marketplace/listings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function toggleMarketplaceFavoriteRequest(listingId: string) {
  return apiRequest<{listingId: string; favorited: boolean}>(
    `/marketplace/listings/${listingId}/favorite`,
    {method: 'POST', body: '{}'},
  );
}

export async function removeMarketplaceFavoriteRequest(listingId: string) {
  return apiRequest<{listingId: string; favorited: boolean}>(
    `/marketplace/listings/${listingId}/favorite`,
    {method: 'DELETE'},
  );
}

export async function listMarketplaceFavoritesRequest(params?: {
  cursor?: string;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.cursor) qs.set('cursor', params.cursor);
  if (params?.limit != null) qs.set('limit', String(params.limit));
  const q = qs.toString();
  return apiRequest<{items: MarketplaceListing[]; nextCursor: string | null}>(
    `/marketplace/favorites${q ? `?${q}` : ''}`,
  );
}

export async function listSimilarMarketplaceListingsRequest(
  listingId: string,
  limit = 6,
) {
  return apiRequest<{items: MarketplaceListing[]}>(
    `/marketplace/listings/${listingId}/similar?limit=${limit}`,
  );
}

export async function getMarketplaceListingContactRequest(listingId: string) {
  return apiRequest<{available: boolean; phone: string | null}>(
    `/marketplace/listings/${listingId}/contact`,
  );
}

export async function getMarketplaceCartRequest() {
  return apiRequest<MarketplaceCart>('/marketplace/cart');
}

export async function upsertMarketplaceCartItemRequest(body: {
  listingId: string;
  quantity?: number;
}) {
  return apiRequest<MarketplaceCart>('/marketplace/cart', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function removeMarketplaceCartItemRequest(listingId: string) {
  return apiRequest<MarketplaceCart>(`/marketplace/cart/${listingId}`, {
    method: 'DELETE',
  });
}

export async function createMarketplaceOrderRequest() {
  return apiRequest<{
    id: string;
    status: string;
    totalCents: number;
    currency: string;
    payment?: Record<string, unknown>;
  }>('/marketplace/orders', {method: 'POST', body: JSON.stringify({})});
}

export async function listMarketplaceOrdersRequest() {
  return apiRequest<{items: MarketplaceOrder[]}>('/marketplace/orders');
}

export async function getMarketplaceOrderRequest(id: string) {
  return apiRequest<MarketplaceOrder & {snapshot?: unknown}>(
    `/marketplace/orders/${id}`,
  );
}

// —— Academy assessment ——

export type AcademyAssessmentQuestion = {
  id: string;
  prompt: string;
  questionType: string;
  options: unknown;
  points: number;
};

export type AcademyAssessmentPack = {
  assessment: {
    id: string;
    manualId: string;
    title: string;
    passingScore: number;
    maxAttempts: number;
    isPublished: boolean;
  } | null;
  questions: AcademyAssessmentQuestion[];
};

export type AcademyAttemptResult = {
  id: string;
  score: number;
  passed: boolean;
  attemptNumber: number;
  passingScore: number;
};

export type AcademyCertificateItem = {
  id: string;
  certificateCode: string;
  manualTitle: string;
  manualSlug: string;
  issuedAt: string;
};

export async function getManualAssessmentRequest(manualId: string) {
  return apiRequest<AcademyAssessmentPack>(
    `/academy/manuals/${manualId}/assessment`,
  );
}

export async function submitAssessmentAttemptRequest(
  assessmentId: string,
  answers: Record<string, string | string[]>,
) {
  return apiRequest<AcademyAttemptResult>(
    `/academy/assessments/${assessmentId}/attempts`,
    {method: 'POST', body: JSON.stringify({answers})},
  );
}

export async function listMyAcademyCertificatesRequest() {
  return apiRequest<{items: AcademyCertificateItem[]}>(
    '/academy/certificates/me',
  );
}