# P3 — Adventure Intelligence Audit

**Date:** 2026-12-11  
**Repos:** `keepers` (mobile), `keepers-admin-portal` (Express API + Next.js admin)  
**Mode:** Read + implement (local codebase only; no remote migrate/deploy)  
**Sources:** Vision 2030 PDF (`docs/reference/KEEPERS_VISION_2030.pdf`), UI board, P2 architecture/closure, live code

---

## 0. Scope lock (product rules)

| Rule | Status |
|------|--------|
| 21-level progression, thresholds `[3, 6, 15]` | **Preserve** — P3 must not alter |
| Ranger / Pre-Ranger terminology (internal `marshall` / `pre_marshall`) | **Preserve** — Vision “Trooper” is display-mapped only |
| Dark charcoal + orange (`#121212` / `#FF6B00`) | **Preserve** |
| P2 Garage, registration options, notifications, audit | **Reuse, do not break** |
| Staging / production migrate | **Not in scope** for this session (P2 staging still NO-GO) |

**P2 closure note:** Staging identity remains unconfirmed. P3 proceeds as **local implementation only** (migrations authored, not applied remotely).

---

## 1. Vision 2030 Phase 2 mapping (PDF-exact)

Vision roadmap §27 Phase 2 — Adventure Intelligence maps to this P3 brief:

| Vision module | PDF definition (summary) | P3 module |
|---------------|--------------------------|-----------|
| Interactive Explorer Map | Desert/mountain/wadis/beaches/… markers; satellite/terrain; GPX; filters; community reports | MODULE 1 |
| Route recording (map + scouting) | GPS routes, waypoints, obstacles, terrain | MODULE 2 (+ scouting) |
| Scouting mode (Trooper Command) | Record routes/photos/conditions; submit for approval | MODULE 3 |
| Offline Adventure Mode | Download packs: routes, meeting points, checklist, safety — **not** guaranteed messaging | MODULE 4 |
| Live Convoy Tracking | Opt-in live positions; last-known; stale distinction; auto-disable at end | MODULE 5 |
| Keepers Radar | **Adventure conditions** (weather, wind, visibility, warnings, community reports) — **not** V2V hardware radar | MODULE 6 |
| Recovery Assist | Breakdown assist workflow; distinguish from emergency services | MODULE 7 |

### Radar clarification (mandatory)

Official Radar = **intelligent adventure conditions system** (weather + forecasts + community reports + source/timestamps).  
**Out of scope:** vehicle-to-vehicle radar, obstacle sensors, OBD hardware, satellite messengers (architecture boundary only).

### Ambiguities (documented, not invented)

| Topic | Decision for P3 |
|-------|------------------|
| Vision “Trooper” vs product Ranger | Keep Ranger UX; authorize via existing `marshall` / `pre_marshall` / admin roles |
| Offline map **tiles** | Provider terms usually forbid tile caching (Google). P3 ships **offline route-data packs** (GeoJSON + metadata), not proprietary tiles |
| Map provider | None installed today → `react-native-maps` + native key config; abstraction for provider swap |
| GPX import/export | Supported at API/metadata level where feasible; full GIS editor deferred if time-constrained |
| Live convoy distance/ETA | Compute from consented locations when available; never invent positions |

---

## 2. Existing implementation status

| Area | Status | Evidence |
|------|--------|----------|
| Maps SDK | **Absent** | No `react-native-maps` / Mapbox; deep-links only (`mapsLinks.ts`) |
| Device location permissions | **Absent / placeholder** | Android: no fine/coarse location; iOS: empty usage string |
| Trip lat/lng + weather | **Present** | `trips.latitude/longitude`; Open-Meteo `weatherService` |
| Convoy | **Lineup only** | `trip_convoy_positions` — not live GPS |
| Socket.IO | **Chat only** | `realtime/chatSocket.js` |
| FCM | **Present** | `notificationService` + device tokens |
| Offline | **Partial** | RQ persist + chat outbox — no adventure packs |
| Scout / Recovery / Radar product | **Absent** | Copy in Vision/academy only |
| Garage / join options / audit / notify | **P2 present (local)** | Migration `029` authored; staging apply blocked |

---

## 3. Reusable components and services

| Asset | Reuse |
|-------|-------|
| Auth middleware (`authenticate`, `requirePermission`, roles) | All P3 APIs |
| `ok` / `fail` / `AppError` / `asyncHandler` | Response contract |
| `writeAudit` | Admin moderation, recovery assignment, session terminate |
| `createNotification` + FCM | Recovery, convoy alerts, scout status |
| `weatherService` + `geocodeService` | Radar conditions |
| Convoy lineup ACL (`canManageTripConvoy`, registration checks) | Live session membership gates |
| Chat Socket.IO JWT + room ACL pattern | New convoy rooms (separate events) |
| Mobile theme, navigation, `keepersApi` / `apiRequest` | Screens + API client |
| Admin Sidebar / dark portal shell | New Adventure Intelligence pages |
| TanStack Query + AsyncStorage | Offline pack metadata cache |
| op-sqlite (chat) | Optional local pack store if needed |

---

## 4. Missing functionality (to implement)

1. Adventure route catalog + explorer map UI  
2. GPS track recording (start/pause/resume/stop/save) + validation  
3. Scouting reports + admin moderation + verification labels  
4. Offline adventure pack publish/download (route data; no illegal tiles)  
5. Live convoy sessions + opt-in location + Socket.IO + stale handling  
6. Radar conditions API + mobile UI (weather + reports)  
7. Recovery assist lifecycle + notifications + admin management  
8. Permissions, RLS, migrations, tests, ops docs  

---

## 5. Required database changes

Additive migration **`030_adventure_intelligence.sql`** (local only):

- `adventure_routes` (+ geometry JSONB, attributes, publish status)  
- `gps_recordings` (+ track JSONB / summary metrics)  
- `scouting_reports` (+ media refs, review status)  
- `offline_adventure_packs` (+ versions, size, checksum)  
- `convoy_live_sessions` / `convoy_live_participants` / recent `convoy_location_samples`  
- `recovery_requests` / `recovery_request_events`  
- P3 permissions + role grants  
- RLS defense-in-depth policies  

No duplication of `trip_convoy_positions` (lineup remains P2).

---

## 6. Required API changes

New mounts under `/api/adventure/*` (and trip-scoped live convoy where natural):

| Domain | Endpoints (conceptual) |
|--------|-------------------------|
| Routes | CRUD/list/detail (admin write; members read published) |
| GPS | create recording, append samples (rate-limited), finalize |
| Scouting | submit, list mine, admin review |
| Packs | list, download manifest, admin publish |
| Convoy live | start/join/leave/end, share opt-in, location update, snapshot |
| Radar | conditions for lat/lng or route/trip |
| Recovery | create, ack, assign, status, resolve/cancel, history |

Socket events: `convoy:join`, `convoy:location`, `convoy:leave`, `convoy:ended` (ACL on every event).

---

## 7. Mobile UI requirements

| Screen / flow | Notes |
|---------------|-------|
| Explorer Map | Filters, markers, route detail, loading/empty/permission/error |
| Route detail | Attributes + approved scout notes (labeled) |
| GPS Recorder | State machine + map polyline + save |
| Scout submit | Observation form + photos + location |
| Offline packs | Download/progress/cancel/delete/offline open |
| Live convoy | Participant list, share toggle, stale badges |
| Radar | Conditions cards + disclaimers + sources/timestamps |
| Recovery Assist | Request form, status, emergency disclaimer |

Entry points: Discover / Profile / Ranger Hub / Trip detail (as appropriate). Preserve 4-tab IA.

---

## 8. Admin requirements

| Workflow | Notes |
|----------|-------|
| Adventure routes | Create/edit/publish/archive |
| Scouting moderation | Approve/reject; verification flag |
| Offline packs | Publish version, size, activate |
| Live convoy monitor | Active sessions only; no covert tracking |
| Recovery assist | Ack/assign/close; audit |
| Audit trail | Sensitive actions |

Location privacy: admins without operational need must not receive live coordinates.

---

## 9. Technical risks

| Risk | Mitigation |
|------|------------|
| No map API keys | Abstraction + env templates; list/detail works without tiles |
| Offline tile licensing | Route-data packs only; document limitation |
| Background GPS | Foreground (+ documented background if OS config incomplete) — no false claims |
| Location abuse | Opt-in, participant ACL, rate limits, retention cleanup |
| Socket overload | Separate rooms; throttle location emits |
| Staging DB unknown | Local migrations only |
| Native module link failures | Document; keep JS fallbacks (list UIs) |
| Large GPS payloads | Cap samples; reject invalid accuracy/speed jumps |

---

## 10. Implementation sequence

| Phase | Work |
|-------|------|
| A | This audit + architecture docs |
| B | Migration 030 + services + core APIs |
| C | Map provider + Explorer + GPS recording |
| D | Scouting + offline packs |
| E | Live convoy + Radar + Recovery |
| F | Mobile + Admin polish + FCM hooks |
| G | Tests, builds, coverage/security reports |

**Sequence adjustment:** Backend + migration first so mobile never ships dead buttons.

---

## 11. Audit verdict

| Question | Answer |
|----------|--------|
| Can P3 be built on existing architecture? | **Yes** |
| Are maps/GPS greenfield? | **Yes** |
| Is Radar weather/conditions (PDF)? | **Yes** |
| Staging/production ready after this session? | **No** — local code + tests only |
| Start implementation? | **Yes** — proceed Phase B |

---

*End of P3 Adventure Intelligence audit.*
