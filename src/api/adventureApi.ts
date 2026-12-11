import {apiRequest} from './client';

export type AdventureRouteSummary = {
  id: string;
  slug?: string | null;
  title: string;
  description?: string | null;
  category: string;
  difficulty: string;
  terrain?: string | null;
  distanceKm?: number | null;
  estimatedDurationMinutes?: number | null;
  region?: string | null;
  centerLatitude?: number | null;
  centerLongitude?: number | null;
  status: string;
  verificationStatus: string;
};

export type AdventureRouteDetail = AdventureRouteSummary & {
  geometry?: {type: string; coordinates: number[][]};
  waypoints?: unknown[];
  attributes?: Record<string, unknown>;
  approvedScouting?: Array<{
    id: string;
    title: string;
    observationType: string;
    verificationLabel: string;
    isOfficialSafetyFact: boolean;
    latitude?: number | null;
    longitude?: number | null;
    conditionNotes?: string | null;
    terrainNotes?: string | null;
    obstacleNotes?: string | null;
    observedAt?: string;
  }>;
};

export type GpsRecording = {
  id: string;
  status: string;
  title?: string | null;
  distanceM: number;
  durationSeconds: number;
  avgSpeedMps?: number | null;
  pointCount: number;
  track?: Array<{lat: number; lng: number; t: number; acc?: number | null}>;
};

export type OfflinePackSummary = {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  version: number;
  status: string;
  byteSize?: number | null;
  checksumSha256?: string | null;
  expiresAt?: string | null;
  containsMapTiles: boolean;
  offlineCapability: string;
};

export type RadarPayload = {
  asOf: string;
  location: {latitude: number; longitude: number; label?: string | null};
  weather: Record<string, unknown> | null;
  weatherError?: string | null;
  activityAssessments: Array<{
    activity: string;
    status: string;
    disclaimer: string;
  }>;
  communityReports: Array<Record<string, unknown>>;
  disclaimers: string[];
};

export type RecoveryRequest = {
  id: string;
  status: string;
  problemType: string;
  description?: string | null;
  disclaimer: string;
  tripId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  events?: Array<{
    id: string;
    fromStatus?: string | null;
    toStatus: string;
    note?: string | null;
    createdAt: string;
  }>;
};

export type ConvoySnapshot = {
  session: {
    id: string;
    tripId: string;
    status: string;
    staleAfterSeconds: number;
    tripTitle?: string;
  } | null;
  participants: Array<{
    userId: string;
    displayName?: string | null;
    locationSharingEnabled: boolean;
    isLive: boolean;
    isStale: boolean;
    connectionStatus: string;
    lastLocationAt?: string | null;
    latitude?: number;
    longitude?: number;
  }>;
  privacy?: {note: string; staleAfterSeconds: number};
};

export async function listAdventureRoutesRequest(params?: {
  category?: string;
  difficulty?: string;
  q?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.category) qs.set('category', params.category);
  if (params?.difficulty) qs.set('difficulty', params.difficulty);
  if (params?.q) qs.set('q', params.q);
  const q = qs.toString();
  return apiRequest<{items: AdventureRouteSummary[]}>(
    `/adventure/routes${q ? `?${q}` : ''}`,
  );
}

export async function getAdventureRouteRequest(id: string) {
  return apiRequest<AdventureRouteDetail>(`/adventure/routes/${id}`);
}

export async function startGpsRecordingRequest(body?: {
  title?: string;
  tripId?: string;
  adventureRouteId?: string;
  clientIdempotencyKey?: string;
}) {
  return apiRequest<GpsRecording>('/adventure/gps/recordings', {
    method: 'POST',
    body: JSON.stringify(body || {}),
  });
}

export async function appendGpsSamplesRequest(
  id: string,
  samples: Array<{lat: number; lng: number; t: number; accuracy?: number}>,
) {
  return apiRequest<{
    recording: GpsRecording;
    acceptedCount: number;
    rejectedCount: number;
  }>(`/adventure/gps/recordings/${id}/samples`, {
    method: 'POST',
    body: JSON.stringify({samples}),
  });
}

export async function pauseGpsRecordingRequest(id: string) {
  return apiRequest<GpsRecording>(`/adventure/gps/recordings/${id}/pause`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function resumeGpsRecordingRequest(id: string) {
  return apiRequest<GpsRecording>(`/adventure/gps/recordings/${id}/resume`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function finalizeGpsRecordingRequest(
  id: string,
  body?: {title?: string},
) {
  return apiRequest<GpsRecording>(`/adventure/gps/recordings/${id}/finalize`, {
    method: 'POST',
    body: JSON.stringify(body || {}),
  });
}

export async function discardGpsRecordingRequest(id: string) {
  return apiRequest<{id: string}>(`/adventure/gps/recordings/${id}/discard`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function listGpsRecordingsRequest() {
  return apiRequest<{items: GpsRecording[]}>('/adventure/gps/recordings');
}

export async function submitScoutingReportRequest(body: Record<string, unknown>) {
  return apiRequest('/adventure/scouting', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function listOfflinePacksRequest() {
  return apiRequest<{items: OfflinePackSummary[]}>('/adventure/packs');
}

export async function downloadOfflinePackRequest(id: string) {
  return apiRequest<OfflinePackSummary & {payload: Record<string, unknown>; downloadComplete: boolean}>(
    `/adventure/packs/${id}/download`,
  );
}

export async function getRadarRequest(params: {
  latitude?: number;
  longitude?: number;
  routeId?: string;
  tripId?: string;
  label?: string;
}) {
  const qs = new URLSearchParams();
  if (params.latitude != null) qs.set('latitude', String(params.latitude));
  if (params.longitude != null) qs.set('longitude', String(params.longitude));
  if (params.routeId) qs.set('routeId', params.routeId);
  if (params.tripId) qs.set('tripId', params.tripId);
  if (params.label) qs.set('label', params.label);
  return apiRequest<RadarPayload>(`/adventure/radar?${qs.toString()}`);
}

export async function createRecoveryRequest(body: Record<string, unknown>) {
  return apiRequest<RecoveryRequest>('/adventure/recovery', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function listRecoveryRequests() {
  return apiRequest<{items: RecoveryRequest[]}>('/adventure/recovery');
}

export async function getRecoveryRequest(id: string) {
  return apiRequest<RecoveryRequest>(`/adventure/recovery/${id}`);
}

export async function cancelRecoveryRequest(id: string) {
  return apiRequest<RecoveryRequest>(`/adventure/recovery/${id}/cancel`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function getTripLiveConvoyRequest(tripId: string) {
  return apiRequest<ConvoySnapshot>(`/adventure/convoy/trips/${tripId}`);
}

export async function startLiveConvoyRequest(tripId: string) {
  return apiRequest<ConvoySnapshot>(`/adventure/convoy/trips/${tripId}/start`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function joinLiveConvoyRequest(sessionId: string) {
  return apiRequest<ConvoySnapshot>(
    `/adventure/convoy/sessions/${sessionId}/join`,
    {method: 'POST', body: JSON.stringify({})},
  );
}

export async function leaveLiveConvoyRequest(sessionId: string) {
  return apiRequest(`/adventure/convoy/sessions/${sessionId}/leave`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function setConvoySharingRequest(
  sessionId: string,
  enabled: boolean,
) {
  return apiRequest(`/adventure/convoy/sessions/${sessionId}/sharing`, {
    method: 'POST',
    body: JSON.stringify({enabled}),
  });
}

export async function updateConvoyLocationRequest(
  sessionId: string,
  sample: {lat: number; lng: number; t: number; accuracy?: number},
) {
  return apiRequest(`/adventure/convoy/sessions/${sessionId}/location`, {
    method: 'POST',
    body: JSON.stringify(sample),
  });
}

export async function endLiveConvoyRequest(sessionId: string) {
  return apiRequest(`/adventure/convoy/sessions/${sessionId}/end`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}
