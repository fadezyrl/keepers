import {API_BASE_URL} from '../config/api';
import {apiRequest, apiUpload} from './client';
import {
  AppNotification,
  ClubMember,
  GalleryItem,
  GarageVehicle,
  HeroSlide,
  HomeAnnouncement,
  JoinTripOptions,
  MemberProgress,
  MemberTripHistoryPage,
  MemberTripPerformance,
  MembershipLevel,
  Sponsor,
  Trip,
  UserProfile,
} from '../types';
import {mapSpecialization} from '../utils/marshallSpecializations';

/** Prefer API display name; fall back to readable legacy aliases. */
function asMembership(value?: string | null): MembershipLevel {
  if (!value) return 'Junior 1';
  const raw = String(value).trim();
  const lower = raw.toLowerCase();
  if (lower === 'junior') return 'Junior 1';
  if (lower === 'intermediate') return 'Intermediate 1';
  if (lower === 'advanced') return 'Advanced 1';
  // Already a display name or code like junior_2 / marshall_1
  if (/^[a-z_]+_\d$/.test(lower)) {
    return raw
      .replace(/_/g, ' ')
      .replace(/\bplus\b/gi, '+')
      .replace(/\bpre marshall\b/gi, 'Pre-Ranger')
      .replace(/\bpre ranger\b/gi, 'Pre-Ranger')
      .replace(/\bmarshall\b/gi, 'Ranger')
      .replace(/\b(\w)/g, c => c.toUpperCase())
      .replace(/\+\s/g, '+ ');
  }
  return raw
    .replace(/\bPre-Marshall\b/gi, 'Pre-Ranger')
    .replace(/\bMarshall\b/gi, 'Ranger');
}

export function mapMeToProfile(me: any): UserProfile {
  return {
    id: me.id,
    firstName: me.firstName || '',
    lastName: me.lastName || '',
    username: me.username || '',
    email: me.email || '',
    phone: me.phone || '',
    nationality: me.nationality || '',
    gender: me.gender || '',
    emergencyContact: me.emergencyContacts?.[0]?.phone || '',
    avatar: me.avatar || '',
    membership: asMembership(
      me.membershipDisplayName || me.membership || me.membershipCode,
    ),
    membershipRank:
      me.membershipRank != null ? Number(me.membershipRank) : null,
    membershipNumber: me.membershipNumber || null,
    interests: Array.isArray(me.interests) ? me.interests : [],
    homepagePreferences: me.homepagePreferences || {},
    completedTrips: me.completedTrips || 0,
    vehicle: {
      manufacturer: me.vehicle?.manufacturer || '',
      model: me.vehicle?.model || '',
      year: me.vehicle?.year || '',
      vin: me.vehicle?.vin || '',
      image: me.vehicle?.image || '',
    },
    social: {
      instagram: me.social?.instagram || '',
      facebook: me.social?.facebook || '',
      tiktok: me.social?.tiktok || '',
    },
    notificationPrefs: me.notificationPrefs || {
      trips: true,
      events: true,
      club: true,
      registrations: true,
      ratings: true,
      community: true,
      rewards: true,
      marketplace: true,
      academy: true,
    },
    privacy: me.privacy || {showVehicle: true, showSocial: true},
    roles: me.roles || [],
    permissions: me.permissions || [],
    status: me.status,
  };
}

/** Prefer civil YYYY-MM-DD; recover local calendar day from ISO datetimes. */
function mapTripDate(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const isoDay = value.match(/^(\d{4}-\d{2}-\d{2})/);
    // Bare date prefix is only safe when the value is not a shifted UTC midnight.
    if (isoDay && !/[T\s]\d{2}:/.test(value)) return isoDay[1];
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
    return value.slice(0, 10);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return String(value).slice(0, 10);
}

export function mapApiTrip(t: any): Trip {
  return {
    id: t.id,
    title: t.title,
    description: t.description || '',
    destination: t.destination,
    meetingPoint: t.meetingPoint || '',
    date: mapTripDate(t.date),
    time: t.time ? String(t.time).slice(0, 5) : '',
    difficulty: t.difficulty || 'Moderate',
    category:
      (Array.isArray(t.categories) && t.categories[0]) ||
      t.category ||
      t.tripType ||
      'Events',
    categories: Array.isArray(t.categories)
      ? t.categories.filter((c: unknown): c is string => typeof c === 'string')
      : t.category
        ? [String(t.category)]
        : ['Events'],
    tripType: t.tripType || t.category || '',
    requiredMembership: asMembership(
      t.requiredMembership || t.requiredMembershipCode,
    ),
    requiredMembershipRank:
      t.requiredMembershipRank != null
        ? Number(t.requiredMembershipRank)
        : null,
    minTripsRequired: t.minTripsRequired || 0,
    coverImage: t.coverImage || '',
    gallery: t.gallery || [],
    videos: Array.isArray(t.media)
      ? t.media
          .filter((m: any) => m?.media_type === 'video' && m?.public_url)
          .map((m: any) => m.public_url as string)
      : t.videos || [],
    mediaItems: Array.isArray(t.media)
      ? t.media
          .filter((m: any) => m?.id && m?.public_url)
          .map((m: any) => ({
            id: String(m.id),
            mediaType: (m.media_type === 'video' ? 'video' : 'image') as
              | 'image'
              | 'video',
            url: String(m.public_url),
            caption: m.caption ?? null,
          }))
      : undefined,
    maxParticipants: t.maxParticipants || 0,
    registeredCount: t.registeredCount || 0,
    pendingCount: t.pendingCount || 0,
    vehicleRequirements: t.vehicleRequirements || '',
    instructions: t.instructions || '',
    location: (() => {
      const label = t.location?.label || t.destination || '';
      const latRaw = t.location?.latitude;
      const lngRaw = t.location?.longitude;
      const latitude =
        latRaw != null && Number.isFinite(Number(latRaw))
          ? Number(latRaw)
          : null;
      const longitude =
        lngRaw != null && Number.isFinite(Number(lngRaw))
          ? Number(lngRaw)
          : null;
      // Treat missing/Null-Island placeholders as unset so Maps uses text search.
      if (
        latitude == null ||
        longitude == null ||
        (latitude === 0 && longitude === 0)
      ) {
        return {label, latitude: null, longitude: null};
      }
      return {label, latitude, longitude};
    })(),
    organizer: {
      name: t.organizer?.name || 'Organizer',
      role: t.organizer?.role || 'Ranger',
      avatar: t.organizer?.avatar || '',
      phone: t.organizer?.phone || '',
    },
    organizerId: t.organizerId || t.organizer?.id,
    createdBy: t.createdBy || undefined,
    participants: (t.participants || []).map((p: any) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      vehicle: p.vehicle,
      registrationId: p.registrationId || p.registration_id,
      registrationStatus: p.registrationStatus || p.registration_status,
      registeredAt: p.registeredAt || p.registered_at,
      attended:
        p.attended == null ? null : Boolean(p.attended),
      attendanceStatus: p.attendanceStatus || p.attendance_status || null,
      attendanceStatusLabel:
        p.attendanceStatusLabel || p.attendance_status_label || null,
      attendanceMarkedAt:
        p.attendanceMarkedAt || p.attendance_marked_at || null,
      attendanceNotes: p.attendanceNotes || p.attendance_notes || null,
      readinessChecklist: Array.isArray(p.readinessChecklist)
        ? p.readinessChecklist.map((item: any) => ({
            id: String(item.id),
            code: String(item.code || ''),
            label: String(item.label || ''),
            selected: Boolean(item.selected),
            submittedAt: item.submittedAt
              ? String(item.submittedAt)
              : undefined,
          }))
        : undefined,
    })),
    status: t.status,
    publishStatus: t.publishStatus || undefined,
    myRegistration: t.myRegistration
      ? {
          id: t.myRegistration.id,
          status: t.myRegistration.status,
          registeredAt: t.myRegistration.registered_at || t.myRegistration.registeredAt,
        }
      : null,
    routeSummary: t.routeSummary || '',
  };
}

export async function permanentlyDeleteTripRequest(tripId: string) {
  return apiRequest<{
    id: string;
    permanentlyDeleted: boolean;
    title?: string;
  }>(`/trips/${tripId}/permanent`, {
    method: 'DELETE',
  });
}

function mapReputationDimension(raw: any) {
  if (!raw) return null;
  return {
    code: String(raw.code || ''),
    label: String(raw.label || ''),
    average: raw.average == null ? null : Number(raw.average),
    percentage: raw.percentage == null ? null : Number(raw.percentage),
    sampleSize: Number(raw.sampleSize || 0),
    criteria: Array.isArray(raw.criteria)
      ? raw.criteria.map((c: any) => ({
          criterionId: c.criterionId || c.id,
          code: String(c.code || ''),
          name: String(c.name || ''),
          average: c.average == null ? null : Number(c.average),
          sampleSize: Number(c.sampleSize || 0),
        }))
      : undefined,
    breakdown: raw.breakdown
      ? {
          early: Number(raw.breakdown.early || 0),
          onTime: Number(raw.breakdown.onTime || 0),
          late: Number(raw.breakdown.late || 0),
          absent: Number(raw.breakdown.absent || 0),
          excused: Number(raw.breakdown.excused || 0),
        }
      : undefined,
  };
}

export function mapReputation(raw: any) {
  if (!raw) return null;
  return {
    drivingSkills: mapReputationDimension(raw.drivingSkills)!,
    respectBehaviour: mapReputationDimension(raw.respectBehaviour)!,
    attendancePunctuality: mapReputationDimension(raw.attendancePunctuality)!,
  };
}

export function mapMemberDetail(m: any): ClubMember {
  const vehicle = m.vehicle || null;
  const ratings = m.ratings || null;
  const attendance = m.attendance || null;
  const progression = m.progressionHistory || null;

  return {
    id: m.id,
    name: m.name || `${m.firstName || ''} ${m.lastName || ''}`.trim(),
    username: m.username,
    avatar: m.avatar || '',
    membership: asMembership(m.membership || m.membershipCode),
    membershipCode: m.membershipCode || undefined,
    membershipRankGroup:
      m.membershipRankGroup || m.rankGroup || m.membership_rank_group || null,
    gender: m.gender || undefined,
    vehicle: vehicle
      ? `${vehicle.manufacturer || ''} ${vehicle.model || ''}`.trim()
      : '',
    vehicleYear: vehicle?.year ? String(vehicle.year) : undefined,
    vehicleVin: vehicle?.vin ? String(vehicle.vin) : undefined,
    vehicleImage: vehicle?.image || m.vehicles?.[0]?.image,
    joinedAt: m.createdAt || '',
    nationality: m.nationality,
    bio: m.bio,
    social: m.social,
    roles: Array.isArray(m.roles) ? m.roles : [],
    marshallSpecializations: Array.isArray(m.marshallSpecializations)
      ? m.marshallSpecializations
          .map((item: any) => mapSpecialization(item))
          .filter(Boolean)
      : [],
    ratings: ratings
      ? {
          ratingsReceived: Number(ratings.ratingsReceived || 0),
          overallAverage:
            ratings.overallAverage == null
              ? null
              : Number(ratings.overallAverage),
          categoryAverages: Array.isArray(ratings.categoryAverages)
            ? ratings.categoryAverages.map((c: any) => ({
                criterionId: c.criterionId,
                code: c.code,
                name: c.name,
                average: c.average == null ? null : Number(c.average),
                sampleSize: Number(c.sampleSize || 0),
              }))
            : [],
        }
      : undefined,
    attendance: attendance
      ? {
          total: Number(attendance.total || 0),
          completedTrips: Number(
            attendance.completedTrips ?? m.completedTrips ?? 0,
          ),
          punctuality: attendance.punctuality
            ? {
                early: Number(attendance.punctuality.early || 0),
                onTime: Number(attendance.punctuality.onTime || 0),
                late: Number(attendance.punctuality.late || 0),
                absent: Number(attendance.punctuality.absent || 0),
                excused: Number(attendance.punctuality.excused || 0),
                percentage:
                  attendance.punctuality.percentage == null
                    ? null
                    : Number(attendance.punctuality.percentage),
                markedTotal: Number(attendance.punctuality.markedTotal || 0),
              }
            : undefined,
        }
      : undefined,
    reputation: mapReputation(m.reputation),
    marshallReviews: m.marshallReviews
      ? {
          reviewCount: Number(m.marshallReviews.reviewCount || 0),
          averageScore:
            m.marshallReviews.averageScore == null
              ? null
              : Number(m.marshallReviews.averageScore),
          dimensions: {
            leadership:
              m.marshallReviews.dimensions?.leadership == null
                ? null
                : Number(m.marshallReviews.dimensions.leadership),
            communication:
              m.marshallReviews.dimensions?.communication == null
                ? null
                : Number(m.marshallReviews.dimensions.communication),
            safetyManagement:
              m.marshallReviews.dimensions?.safetyManagement == null
                ? null
                : Number(m.marshallReviews.dimensions.safetyManagement),
            drivingGuidance:
              m.marshallReviews.dimensions?.drivingGuidance == null
                ? null
                : Number(m.marshallReviews.dimensions.drivingGuidance),
            overallPerformance:
              m.marshallReviews.dimensions?.overallPerformance == null
                ? null
                : Number(m.marshallReviews.dimensions.overallPerformance),
          },
        }
      : undefined,
    achievements: Array.isArray(m.achievements)
      ? m.achievements.map((item: any) => ({
          id: String(item.id),
          awardedAt: item.awardedAt,
          sourceType: item.sourceType,
          sourceId: item.sourceId,
          achievement: {
            id: item.achievement?.id,
            code: String(item.achievement?.code || ''),
            title: String(item.achievement?.title || ''),
            description: item.achievement?.description || null,
            iconKey: item.achievement?.iconKey || 'badge_star',
            achievementType: item.achievement?.achievementType || null,
          },
        }))
      : undefined,
    progressionHistory: progression
      ? {
          junior: Number(progression.junior || 0),
          intermediate: Number(progression.intermediate || 0),
          advanced: Number(progression.advanced || 0),
          preMarshall: Number(progression.preMarshall || 0),
          marshall: Number(progression.marshall || 0),
        }
      : undefined,
  };
}

export async function fetchAuthBranding() {
  return apiRequest<{loginHeroUrl?: string | null}>('/content/auth-branding', {
    method: 'GET',
    auth: false,
    timeoutMs: 15000,
  });
}

export async function loginRequest(email: string, password: string) {
  return apiRequest<{
    session: {access_token: string; refresh_token: string};
    user: any;
    accessBlocked?: boolean;
  }>('/auth/login', {
    method: 'POST',
    auth: false,
    // Cold Render can still be waking if /health raced; allow long auth wait.
    timeoutMs: 90000,
    body: JSON.stringify({email, password}),
  });
}

export async function signupRequest(payload: Record<string, unknown>) {
  return apiRequest('/auth/signup', {
    method: 'POST',
    auth: false,
    timeoutMs: 90000,
    body: JSON.stringify(payload),
  });
}

export type SignupLevelOptionDto = {
  id?: string;
  code: string;
  name?: string;
  displayName?: string;
  rank?: number;
  rankGroup?: string | null;
  rankGroupLabel?: string | null;
  levelNumber?: number | null;
};

export async function fetchSignupLevels() {
  return apiRequest<{levels: SignupLevelOptionDto[]; total?: number}>(
    '/auth/signup-levels',
    {
      method: 'GET',
      auth: false,
      timeoutMs: 30000,
    },
  );
}

export async function fetchMe() {
  return apiRequest<any>('/auth/me');
}

export async function fetchHome() {
  return apiRequest<{
    heroSlides: HeroSlide[];
    upcomingTrips: any[];
    sponsors: Sponsor[];
    gallery: GalleryItem[];
    announcements?: HomeAnnouncement[];
    welcome?: {
      greeting?: string;
      firstName?: string | null;
      membershipNumber?: string | null;
      membership?: string | null;
      interests?: string[];
    };
    stats?: {
      completedTrips?: number;
      upcomingRegistrations?: number;
    };
    myUpcomingRegistrations?: Array<{
      tripId: string;
      title: string;
      tripDate: string;
      destination?: string;
      status: string;
    }>;
    sectionVisibility?: {
      showAnnouncements?: boolean;
      showSponsors?: boolean;
      showFeatured?: boolean;
      showStats?: boolean;
      showGallery?: boolean;
    };
  }>('/content/home');
}

export type ContentVersionsPayload = {
  heroSlides: string | null;
  sponsors: string | null;
  gallery: string | null;
  trips: string | null;
  registrations: string | null;
  attendance: string | null;
  documents: string | null;
  announcements: string | null;
  events: string | null;
  membershipLevels: string | null;
  members: string | null;
  vehicles: string | null;
  notifications: string | null;
  upgrades: string | null;
  ratingCriteria: string | null;
  ratings: string | null;
  tripMedia: string | null;
  checkedAt?: string;
};

/** Lightweight module timestamps — prefer this over re-downloading full payloads. */
export async function fetchContentVersions() {
  return apiRequest<ContentVersionsPayload>('/content/versions');
}

export async function fetchSponsors(
  activeOnly = true,
  placement?: 'home' | 'partners' | 'both',
) {
  const qs = new URLSearchParams();
  qs.set('activeOnly', activeOnly ? 'true' : 'false');
  if (placement) qs.set('placement', placement);
  return apiRequest<Sponsor[]>(`/content/sponsors?${qs.toString()}`);
}

function mapGarageVehicle(row: any): GarageVehicle {
  return {
    id: String(row.id),
    manufacturer: String(row.manufacturer || ''),
    model: String(row.model || ''),
    year: row.year != null ? String(row.year) : null,
    vin: row.vin || null,
    image: row.image || null,
    isPrimary: Boolean(row.isPrimary ?? row.is_primary),
    color: row.color || null,
    notes: row.notes || null,
    driveType: row.driveType || row.drive_type || null,
    tireSize: row.tireSize || row.tire_size || null,
    recoveryGear: row.recoveryGear || row.recovery_gear || null,
    modifications: row.modifications || null,
  };
}

export async function fetchMyVehicles() {
  const data = await apiRequest<any[]>('/vehicles');
  return (data || []).map(mapGarageVehicle);
}

export async function createVehicleRequest(payload: Record<string, unknown>) {
  const data = await apiRequest<any>('/vehicles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapGarageVehicle(data);
}

export async function updateVehicleRequest(
  id: string,
  payload: Record<string, unknown>,
) {
  const data = await apiRequest<any>(`/vehicles/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return mapGarageVehicle(data);
}

export async function deleteVehicleRequest(id: string) {
  return apiRequest<{id: string; deleted: boolean}>(`/vehicles/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchEvents() {
  const data = await apiRequest<
    Array<{
      id: string;
      title: string;
      description?: string;
      date: string;
      location?: string;
      image?: string;
      status?: string;
    }>
  >('/events');
  return (data || []).map(e => ({
    id: e.id,
    title: e.title,
    description: e.description || '',
    date: typeof e.date === 'string' ? String(e.date).slice(0, 10) : String(e.date),
    location: e.location || '',
    image: e.image || '',
  }));
}

export async function fetchTrips(
  params: {
    filter?: string;
    q?: string;
    category?: string;
    from?: string;
    to?: string;
  } = {},
) {
  const qs = new URLSearchParams();
  if (params.filter) qs.set('filter', params.filter);
  if (params.q) qs.set('q', params.q);
  if (params.category) qs.set('category', params.category);
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  const data = await apiRequest<{items: any[]}>('/trips?' + qs.toString());
  return (data.items || []).map(mapApiTrip);
}

export type TripCategoryCatalogItem = {
  id?: string | null;
  code: string;
  name: string;
  description?: string;
  eyebrow?: string;
  imageUrl?: string | null;
  displayOrder?: number;
  isActive?: boolean;
};

export async function fetchTripCategories(): Promise<TripCategoryCatalogItem[]> {
  const data = await apiRequest<{items: TripCategoryCatalogItem[]}>(
    '/trips/categories',
  );
  return Array.isArray(data.items) ? data.items : [];
}

export async function fetchTripWeather(tripId: string) {
  return apiRequest<{
    available: boolean;
    kind: string | null;
    summary: string | null;
    date: string | null;
    locationLabel: string | null;
    temperatureMaxC: number | null;
    temperatureMinC: number | null;
    precipitationProbability: number | null;
    weatherLabel: string | null;
    message: string | null;
  }>(`/trips/${tripId}/weather`);
}

export async function fetchCalendar(params: {from?: string; to?: string} = {}) {
  const qs = new URLSearchParams();
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  const data = await apiRequest<{items: any[]}>(
    '/trips/calendar?' + qs.toString(),
  );
  return (data.items || []).map(mapApiTrip);
}

export async function fetchTrip(id: string) {
  const data = await apiRequest<any>(`/trips/${id}`);
  return mapApiTrip(data);
}

function mapConvoyMember(raw: any) {
  return {
    id: String(raw?.id || ''),
    name: String(raw?.name || ''),
    avatar: raw?.avatar || null,
    membershipLevel: raw?.membershipLevel || null,
    clubRoles: Array.isArray(raw?.clubRoles) ? raw.clubRoles.map(String) : [],
  };
}

function mapConvoyEntry(raw: any) {
  if (!raw) return null;
  return {
    position: Number(raw.position || 0),
    role: raw.role as 'leader' | 'support' | 'driver',
    member: mapConvoyMember(raw.member || {}),
  };
}

export async function fetchReviewEligibility(tripId: string) {
  return apiRequest<{
    tripId: string;
    tripStatus: string;
    tripTitle: string;
    completed: boolean;
    attended: boolean;
    canReviewTrip: boolean;
    myTripReview: {
      id: string;
      overallRating: number;
      comment?: string | null;
      highlights?: string | null;
      status: string;
    } | null;
    marshalls: Array<{
      id: string;
      name: string;
      username?: string;
      avatar?: string;
      roleLabel?: string;
      alreadyReviewed: boolean;
      canReview: boolean;
    }>;
  }>(`/trips/${tripId}/reviews/eligibility`);
}

export async function fetchTripReviews(tripId: string) {
  return apiRequest<{
    items: Array<{
      id: string;
      overallRating: number;
      comment?: string | null;
      highlights?: string | null;
      createdAt: string;
      reviewer: {
        id: string;
        name: string;
        username?: string | null;
        avatar?: string | null;
      };
    }>;
  }>(`/trips/${tripId}/reviews`);
}

export async function fetchTripReviewSummary(tripId: string) {
  return apiRequest<{
    tripId: string;
    reviewCount: number;
    averageRating: number | null;
  }>(`/trips/${tripId}/reviews/summary`);
}

export async function submitTripReviewRequest(
  tripId: string,
  payload: {
    overallRating: number;
    comment?: string;
    highlights?: string;
    allowUpdate?: boolean;
  },
) {
  return apiRequest(`/trips/${tripId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitMarshallReviewRequest(
  tripId: string,
  payload: {
    marshallId: string;
    scores: {
      leadership: number;
      communication: number;
      safetyManagement: number;
      drivingGuidance: number;
      overallPerformance: number;
    };
    comment?: string;
    allowUpdate?: boolean;
  },
) {
  return apiRequest(`/trips/${tripId}/marshall-reviews`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMarshallPublicReviews(memberId: string) {
  return apiRequest<{
    marshall: {id: string; name: string; username?: string; avatar?: string};
    summary: {
      reviewCount: number;
      averageScore: number | null;
      dimensions: Record<string, number | null>;
    };
    items: Array<{
      id: string;
      overallScore: number | null;
      comment?: string | null;
      createdAt: string;
      tripTitle?: string;
      reviewer: {id: string; name: string; avatar?: string | null};
      scores: Record<string, number>;
    }>;
  }>(`/reviews/marshall/${memberId}`);
}

export async function fetchTripConvoy(tripId: string) {
  const data = await apiRequest<any>(`/trips/${tripId}/convoy`);
  return {
    tripId: String(data.tripId || tripId),
    trip: {
      id: String(data.trip?.id || tripId),
      title: String(data.trip?.title || ''),
      status: String(data.trip?.status || ''),
      organizerId: data.trip?.organizerId || null,
    },
    leader: mapConvoyEntry(data.leader),
    support: mapConvoyEntry(data.support),
    drivers: Array.isArray(data.drivers)
      ? data.drivers.map((d: any) => mapConvoyEntry(d)!).filter(Boolean)
      : [],
    lineup: Array.isArray(data.lineup)
      ? data.lineup.map((d: any) => mapConvoyEntry(d)!).filter(Boolean)
      : [],
    myPosition: data.myPosition
      ? {
          role: data.myPosition.role,
          position:
            data.myPosition.position == null
              ? null
              : Number(data.myPosition.position),
          label: String(data.myPosition.label || ''),
        }
      : null,
    totalMembers: Number(data.totalMembers || 0),
    version: data.version || null,
    updatedAt: data.updatedAt || data.version || null,
    canManage: Boolean(data.canManage),
    supportCandidates: Array.isArray(data.supportCandidates)
      ? data.supportCandidates.map(mapConvoyMember)
      : [],
  };
}

export async function updateTripConvoyRequest(
  tripId: string,
  payload: {
    supportUserId?: string | null;
    driverUserIds: string[];
    expectedVersion?: string | null;
  },
) {
  const data = await apiRequest<any>(`/trips/${tripId}/convoy`, {
    method: 'PUT',
    body: JSON.stringify({
      supportUserId: payload.supportUserId ?? null,
      driverUserIds: payload.driverUserIds,
      expectedVersion: payload.expectedVersion ?? undefined,
    }),
  });
  return {
    tripId: String(data.tripId || tripId),
    trip: {
      id: String(data.trip?.id || tripId),
      title: String(data.trip?.title || ''),
      status: String(data.trip?.status || ''),
      organizerId: data.trip?.organizerId || null,
    },
    leader: mapConvoyEntry(data.leader),
    support: mapConvoyEntry(data.support),
    drivers: Array.isArray(data.drivers)
      ? data.drivers.map((d: any) => mapConvoyEntry(d)!).filter(Boolean)
      : [],
    lineup: Array.isArray(data.lineup)
      ? data.lineup.map((d: any) => mapConvoyEntry(d)!).filter(Boolean)
      : [],
    myPosition: data.myPosition
      ? {
          role: data.myPosition.role,
          position:
            data.myPosition.position == null
              ? null
              : Number(data.myPosition.position),
          label: String(data.myPosition.label || ''),
        }
      : null,
    totalMembers: Number(data.totalMembers || 0),
    version: data.version || null,
    updatedAt: data.updatedAt || data.version || null,
    canManage: Boolean(data.canManage),
    supportCandidates: Array.isArray(data.supportCandidates)
      ? data.supportCandidates.map(mapConvoyMember)
      : [],
  };
}

export async function fetchMyOrganizedTrips() {
  const data = await apiRequest<{items: any[]}>('/trips/mine/organized');
  return (data.items || []).map(row => ({
    ...mapApiTrip(row),
    accessMode: (row.accessMode || 'organizer') as 'organizer' | 'assigned',
  }));
}

export async function fetchMyAssignedTrips() {
  const data = await apiRequest<{items: any[]}>('/trips/mine/assigned');
  return (data.items || []).map(row => ({
    ...mapApiTrip(row),
    accessMode: 'assigned' as const,
  }));
}

export async function fetchReadinessRequirements() {
  const data = await apiRequest<{items: any[]}>('/trips/readiness-requirements');
  return (data.items || []).map(item => ({
    id: String(item.id),
    code: String(item.code || ''),
    label: String(item.label || ''),
    displayOrder: Number(item.displayOrder || 0),
  }));
}

export async function joinTripRequest(
  id: string,
  requirementIdsOrOptions: string[] | JoinTripOptions = [],
) {
  const options: JoinTripOptions = Array.isArray(requirementIdsOrOptions)
    ? {requirementIds: requirementIdsOrOptions}
    : requirementIdsOrOptions || {};
  const data = await apiRequest<any>(`/trips/${id}/join`, {
    method: 'POST',
    body: JSON.stringify({
      requirementIds: options.requirementIds || [],
      vehicleId: options.vehicleId || undefined,
      passengersCount: options.passengersCount ?? 0,
      childrenCount: options.childrenCount ?? 0,
      petsCount: options.petsCount ?? 0,
      campingMode: options.campingMode || undefined,
      meetingPointNote: options.meetingPointNote || undefined,
      safetyAccepted: options.safetyAccepted === true,
      emergencyConfirmed: options.emergencyConfirmed === true,
    }),
  });
  return mapApiTrip(data);
}

export async function cancelTripRequest(id: string) {
  const data = await apiRequest<any>(`/trips/${id}/cancel`, {
    method: 'POST',
    body: '{}',
  });
  return mapApiTrip(data);
}

export async function fetchDirectory(
  params: {
    q?: string;
    membership?: string;
    specialization?: string;
    role?: string;
  } = {},
) {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.membership) qs.set('membership', params.membership);
  if (params.specialization) qs.set('specialization', params.specialization);
  if (params.role) qs.set('role', params.role);
  const data = await apiRequest<{items: any[]}>(
    `/members/directory?${qs.toString()}`,
  );
  return (data.items || []).map(mapMemberDetail);
}

export async function fetchMarshallSpecializations() {
  const data = await apiRequest<{items: any[]}>('/members/specializations');
  return (data.items || []).map(mapSpecialization).filter(Boolean);
}

export async function fetchMember(id: string) {
  const data = await apiRequest<any>(`/members/${id}`);
  return mapMemberDetail(data);
}

export async function fetchMyProgress() {
  return apiRequest<MemberProgress>('/members/me/progress');
}

export async function fetchPendingCelebrations() {
  return apiRequest<{items: any[]}>('/members/me/celebrations/pending');
}

export async function fetchMyAchievements() {
  return apiRequest<{items: any[]}>('/members/me/achievements');
}

export async function openCelebrationRequest(celebrationId: string) {
  return apiRequest<any>(`/members/me/celebrations/${celebrationId}/open`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function dismissCelebrationRequest(celebrationId: string) {
  return apiRequest<any>(`/members/me/celebrations/${celebrationId}/dismiss`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function fetchMyTripHistory(params: {
  filter?: string;
  page?: number;
  limit?: number;
} = {}) {
  const qs = new URLSearchParams();
  if (params.filter) qs.set('filter', params.filter);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<MemberTripHistoryPage>(`/members/me/trips${suffix}`);
}

export async function fetchMyTripPerformance(tripId: string) {
  return apiRequest<MemberTripPerformance>(`/members/me/trips/${tripId}`);
}

export async function updateProfileRequest(payload: Record<string, unknown>) {
  return apiRequest<any>('/members/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchNotifications() {
  const data = await apiRequest<any[]>('/content/notifications');
  return (data || []).map(
    (n): AppNotification => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      timestamp: n.timestamp,
      read: n.read,
      data: n.data || {},
    }),
  );
}

export async function registerPushDeviceRequest(payload: {
  fcmToken: string;
  platform: 'android' | 'ios';
  deviceId?: string;
  appVersion?: string;
}) {
  return apiRequest('/content/notifications/devices/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deactivatePushDevicesRequest(payload?: {
  fcmToken?: string;
}) {
  return apiRequest('/content/notifications/devices/deactivate', {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });
}

export async function markNotificationReadRequest(id: string) {
  return apiRequest(`/content/notifications/${id}/read`, {
    method: 'POST',
    body: '{}',
  });
}

export async function markAllNotificationsReadRequest() {
  return apiRequest('/content/notifications/read-all', {
    method: 'POST',
    body: '{}',
  });
}

export type AppDocument = {
  id: string;
  slug: string;
  title: string;
  content: string;
  document_type?: string;
  file_url?: string | null;
  version?: string | null;
};

export async function fetchDocument(slug: string) {
  return apiRequest<AppDocument>(`/content/documents/${slug}`);
}

export type AcademyLessonProgressStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed';

export type AcademyLessonSummary = {
  id: string;
  manualId?: string;
  lessonNumber: number;
  slug: string;
  title: string;
  subtitle?: string;
  pageNumber?: number;
  sections?: Array<{heading: string; body: string}>;
  illustrationNotes?: string[];
  discussionPrompt?: string;
  isPublished?: boolean;
  illustrationUrl?: string | null;
  status: AcademyLessonProgressStatus;
  startedAt?: string | null;
  completedAt?: string | null;
  lastAccessedAt?: string | null;
};

export type AcademyManual = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  volumeLabel?: string;
  tagline?: string;
  brandName?: string;
  publisher?: string;
  editionNote?: string;
  disclaimer?: string;
  vehicleGuidance?: string;
  furtherLearningNote?: string;
  checklist?: {
    title?: string;
    items?: Array<{heading: string; body: string}>;
    resources?: Array<{label: string; url: string}>;
    closing?: string;
  };
  lessonCount: number;
  isPublished?: boolean;
  coverImageUrl?: string | null;
  pdfUrl?: string | null;
  welcomeImageUrl?: string | null;
  checklistImageUrl?: string | null;
};

export type AcademyProgressSummary = {
  totalLessons: number;
  completedLessons: number;
  inProgressLessons: number;
  percentComplete: number;
  overallStatus: AcademyLessonProgressStatus;
  resumeLessonId: string | null;
  resumeLessonNumber: number | null;
  resumeLessonSlug?: string | null;
};

export type AcademyManualPack = {
  manual: AcademyManual;
  lessons: AcademyLessonSummary[];
  progress: AcademyProgressSummary;
};

const DEFAULT_ACADEMY_SLUG = 'off-road-essentials-vol-01';

export function academyAssetUrl(path?: string | null): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  const base = API_BASE_URL.replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function fetchAcademyManual(
  slug: string = DEFAULT_ACADEMY_SLUG,
): Promise<AcademyManualPack> {
  return apiRequest<AcademyManualPack>(`/academy/manuals/${slug}`);
}

export async function fetchAcademyLesson(
  manualSlug: string,
  lessonSlug: string,
) {
  return apiRequest<{
    manual: AcademyManual;
    lesson: AcademyLessonSummary;
    progress: AcademyProgressSummary;
    lessons: Array<{
      id: string;
      slug: string;
      lessonNumber: number;
      title: string;
      status: AcademyLessonProgressStatus;
    }>;
  }>(`/academy/manuals/${manualSlug}/lessons/${lessonSlug}`);
}

export async function updateAcademyLessonProgress(
  lessonId: string,
  status: AcademyLessonProgressStatus,
) {
  return apiRequest<AcademyManualPack>(`/academy/lessons/${lessonId}/progress`, {
    method: 'POST',
    body: JSON.stringify({status}),
  });
}

export {DEFAULT_ACADEMY_SLUG};

export type ProgressionLevelOption = {
  id: string;
  code: string;
  name: string;
  displayName?: string;
  rank: number;
  rankGroup?: string | null;
  rankGroupLabel?: string | null;
  levelNumber?: number | null;
};

export type ProgressionHierarchy = {
  levels: ProgressionLevelOption[];
  groups: Array<{
    code: string;
    label: string;
    levels: ProgressionLevelOption[];
  }>;
  totalLevels?: number;
};

export async function fetchProgressionLevels() {
  return apiRequest<ProgressionHierarchy>('/progression/levels');
}

export async function createTripRequest(payload: Record<string, unknown>) {
  return apiRequest<any>('/trips', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateTripRequest(
  tripId: string,
  payload: Record<string, unknown>,
) {
  const data = await apiRequest<any>(`/trips/${tripId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return mapApiTrip(data);
}

export async function attachTripMediaRequest(
  tripId: string,
  payload: {url: string; mediaType: 'image' | 'video'; caption?: string},
) {
  const data = await apiRequest<{media: any; trip: any}>(
    `/trips/${tripId}/media`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  return {
    media: data.media,
    trip: data.trip ? mapApiTrip(data.trip) : null,
  };
}

export async function deleteTripMediaRequest(tripId: string, mediaId: string) {
  return apiRequest<{id: string; tripId: string; deleted: boolean}>(
    `/trips/${tripId}/media/${mediaId}`,
    {method: 'DELETE'},
  );
}

export async function reviewRegistrationRequest(
  registrationId: string,
  payload: {status: 'registered' | 'rejected' | 'waitlist' | 'cancelled' | 'pending'; notes?: string},
) {
  return apiRequest(`/trips/registrations/${registrationId}/review`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function markAttendanceRequest(
  tripId: string,
  body: {
    userId: string;
    attendanceStatus?: string;
    attended?: boolean;
    notes?: string;
    reason?: string;
  },
) {
  return apiRequest(`/trips/${tripId}/attendance`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function markAttendanceBulkRequest(
  tripId: string,
  body: {
    userIds?: string[];
    attendanceStatus?: string;
    items?: Array<{
      userId: string;
      attendanceStatus?: string;
      notes?: string;
    }>;
    notes?: string;
  },
) {
  return apiRequest(`/trips/${tripId}/attendance/bulk`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function fetchAttendanceHistory(
  tripId: string,
  params: {userId?: string; limit?: number} = {},
) {
  const qs = new URLSearchParams();
  if (params.userId) qs.set('userId', params.userId);
  if (params.limit) qs.set('limit', String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<{items: any[]}>(
    `/trips/${tripId}/attendance/history${suffix}`,
  );
}

export async function fetchRatingCriteria() {
  return apiRequest<any[]>('/ratings/criteria');
}

export async function submitRatingRequest(payload: Record<string, unknown>) {
  return apiRequest('/ratings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMyUpgradeRequests(status: string = 'all') {
  return apiRequest<any[]>(`/ratings/upgrades/mine?status=${encodeURIComponent(status)}`);
}

export async function forgotPasswordRequest(
  email: string,
  redirectTo = 'keepers://auth/reset-password',
) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    auth: false,
    body: JSON.stringify({email, redirectTo}),
  });
}

export async function changePasswordRequest(
  currentPassword: string,
  nextPassword: string,
) {
  return apiRequest('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({currentPassword, nextPassword}),
  });
}

export async function resetPasswordWithTokenRequest(
  accessToken: string,
  password: string,
) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    auth: false,
    body: JSON.stringify({accessToken, password}),
  });
}

export async function deleteAccountRequest(password: string) {
  return apiRequest('/auth/delete-account', {
    method: 'POST',
    body: JSON.stringify({password}),
  });
}

export async function uploadMediaRequest(
  file: {uri: string; name: string; type: string},
  bucket: 'avatars' | 'vehicles' | 'trips' | 'gallery' | 'sponsors' | 'documents',
  onProgress?: (progress: {
    loaded: number;
    total: number;
    percent: number;
  }) => void,
  cancelHandle?: import('./client').UploadCancelHandle,
) {
  return apiUpload<{path: string; publicUrl: string; bucket: string}>(
    '/content/media/upload',
    file,
    {bucket},
    onProgress,
    cancelHandle,
  );
}
