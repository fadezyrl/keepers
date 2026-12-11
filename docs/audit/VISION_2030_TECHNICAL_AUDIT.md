# Keepers Adventures — Vision 2030 Technical Audit

**Document type:** Stage 1 — Complete Existing Project Audit (audit-only)  
**Audit date:** 2026-05-10  
**Repositories inspected:**
- `D:\Mobie-Apps\keepers` — React Native mobile application
- `D:\Mobie-Apps\keepers-admin-portal` — Next.js admin portal + Express API + SQL migrations

**Audit mode:** Read-only. No source code, schemas, migrations, packages, or features were modified.

**Evidence standard:**
- **Verified** — confirmed in repository source, migrations, configs, or screenshots present on disk
- **Recommendation** — engineering judgment for Vision 2030 delivery; not current fact
- **Unknown** — cannot be confirmed from available artifacts

> **Stage 2 supersession (2026-05-10):** Official references are now at `docs/reference/KEEPERS_VISION_2030.pdf` and `docs/reference/KEEPERS_VISION_2030_UI.png.jpeg`. PDF-exact coverage matrix, conflict updates, and the reviewed **P1.1 implementation plan** live in [`VISION_2030_STAGE2_VALIDATION_AND_P1.1_PLAN.md`](./VISION_2030_STAGE2_VALIDATION_AND_P1.1_PLAN.md). Prefer Stage 2 for requirement coverage and P1.1 execution gating.

---

## 0. Source material availability

| Reference claimed in brief | Status | Evidence |
|----------------------------|--------|----------|
| Vision 2030 requirements document | **Resolved in Stage 2** — now at `docs/reference/KEEPERS_VISION_2030.pdf` | Stage 1 search had not found it; Stage 2 revalidation completed |
| Vision 2030 mobile UI concept image | **Resolved in Stage 2** — `docs/reference/KEEPERS_VISION_2030_UI.png.jpeg` | Dark 18-screen Vision board |
| Closest UI references found (Stage 1) | Verified historical | `keepers/docs-trips-*.png`; Downloads phone screenshots; `assets/client-data/` |
| Vision 2030 naming in code | Verified (brand/theme only) | `keepers/src/theme/colors.ts`, `typography.ts`, `surfaces.ts`, `spacing.ts`; admin `frontend/app/globals.css` comment |

**Implication (Stage 1):** §3 below was module-level against the brief. **Use Stage 2 §1 for PDF-exact coverage.**

---

## 1. Existing architecture overview

### 1.1 System topology (verified)

```
┌────────────────────────────┐     Bearer JWT      ┌─────────────────────────────────┐
│ keepers (React Native CLI) │ ──────────────────► │ keepers-admin-portal/backend     │
│ Mobile app                 │ ◄── Socket.IO ───── │ Express API (keepers-api)        │
│ FCM client                 │                     │ routes → services → pg / Supabase│
└────────────────────────────┘                     └──────────────┬──────────────────┘
                                                                   │
┌────────────────────────────┐     Bearer JWT                      │
│ keepers-admin-portal/      │ ────────────────────────────────────┤
│ frontend (Next.js App      │                                     │
│ Router admin UI)           │                                     ▼
└────────────────────────────┘                     ┌─────────────────────────────────┐
                                                   │ Supabase                         │
                                                   │ • Auth (JWT sessions)            │
                                                   │ • Postgres (+ RLS defense-in-depth)│
                                                   │ • Storage buckets                │
                                                   └─────────────────────────────────┘
                                                   ┌─────────────────────────────────┐
                                                   │ Firebase Cloud Messaging (FCM)   │
                                                   │ Optional Redis (chat presence)   │
                                                   └─────────────────────────────────┘
```

**Correction to assumed stack:** Mobile does **not** embed `@supabase/supabase-js`. Auth tokens are Supabase-shaped but obtained and refreshed only through Express. Admin frontend also talks **only** to Express (no direct Supabase client).

### 1.2 Mobile application (`keepers`)

| Item | Verified fact |
|------|----------------|
| Framework | Bare React Native **0.88.1**, React **19.3.0** — **not Expo** |
| Navigation | React Navigation 7 — auth stack + root stack + bottom tabs |
| Tabs (current) | Discover, Members, Gallery, Profile (`MainTabNavigator.tsx`) |
| State | `AppContext` + TanStack Query v5 (AsyncStorage persistence) |
| API | `src/api/client.ts` + `keepersApi.ts` → `API_BASE_URL` (fallback Render host) |
| Chat | Socket.IO client + `@op-engineering/op-sqlite` local DB/outbox |
| Push | `@react-native-firebase/messaging` 27.1.1 |
| Maps | **No** maps SDK — deep-links to OS maps (`mapsLinks.ts`) |
| Brand theme | Dark-first charcoal `#121212` / accent `#FF6B00` labeled Vision 2030 |

### 1.3 Admin portal (`keepers-admin-portal/frontend`)

| Item | Verified fact |
|------|----------------|
| Framework | Next.js **16.4.6** App Router, React 19.3, Tailwind 4 |
| Auth | Client-side gate (`useAuth`); token in `localStorage`; **no** `middleware.ts` |
| Data | Calls Express via `NEXT_PUBLIC_API_URL`; one Next route `POST /api/revalidate` |
| Shell | Sidebar modules: dashboard, members, marshalls, progression, roles, ratings, reviews, trips, categories, calendar, registrations, events, chat, carousel, gallery, media, sponsors, announcements, documents, academy, settings |

### 1.4 Backend (`keepers-admin-portal/backend`)

| Item | Verified fact |
|------|----------------|
| Runtime | Express **5.3.0**, Node, `pg` pool |
| Pattern | `routes/` → `services/` → `config/db` / Supabase — **no controllers folder** |
| Auth | `supabase.auth.getUser(token)` + RBAC from Postgres |
| Realtime | Socket.IO on same HTTP server (`/socket.io`) |
| Push | `firebase-admin` + `device_tokens` |
| Jobs | **No** cron/queue workers found |
| Migrations | 29 SQL files under `backend/migrations/` (note duplicate prefix `022_*`) |

### 1.5 Database

Postgres on Supabase. Core domains: members/RBAC, trips/registrations/attendance/convoy, ratings/reviews/progression, content (hero/gallery/sponsors/docs/announcements), notifications, chat, academy, celebrations/achievements, account deletion requests. RLS enabled broadly; API uses service-role / direct SQL and treats RLS as defense-in-depth.

### 1.6 Deployment (inferred — config not in repo)

| Surface | Evidence | Unknown |
|---------|----------|---------|
| Admin frontend | Vercel hostnames in env defaults | No `vercel.json` in repo |
| API | Render referenced in docs + client wake/timeout copy | No `render.yaml` / Dockerfile / PM2 |
| Mobile | Native Android/iOS release docs (`docs/RELEASE.md`); Gradle signing via `keystore.properties` | No EAS/Fastlane |
| IaC / CI | **None found** (no GitHub Actions workflows in portal) | Live pipeline unknown |

---

## 2. Existing feature inventory

Status legend:
- **Full** — UI + API + DB evidence; unit coverage may still be thin
- **Partial** — real implementation with clear gaps
- **UI-only / Backend-only** — one side missing
- **Absent** — no implementation found
- **Mocked** — presented as live but hardcoded/demo (none found for core product paths)

### 2.1 Mobile features

| Feature | Status | Evidence |
|---------|--------|----------|
| Auth (signup/login/refresh/reset/delete) | Full | `AppContext`, `auth` screens, `/api/auth/*` |
| Pending/blocked access gating | Full | Login blocks `pending` / `ACCESS_BLOCKED` |
| Discover / home (hero, categories, featured, sponsors) | Full | `HomeScreen`, `GET /content/home` |
| Trips list / detail / join / cancel | Full | `TripsScreen`, `TripDetailsScreen`, trip APIs |
| Registration readiness checklist | Full | readiness APIs + join sheet |
| Eligibility by membership level | Full | Detail CTA states (e.g. Not Eligible concept + API gates) |
| Calendar device export | Partial | `react-native-calendar-events` |
| Club events | Partial | API + About screen only; not first-class tab |
| Member directory + public profiles | Full | Members tab + `MemberProfileScreen` |
| Edit profile + vehicle fields | Partial | Profile vehicle fields; **no My Garage module** |
| Gallery + trip media | Full | Gallery tab; marshall media manage |
| Chat (group/private, blocks, reports) | Full | chat screens + Socket.IO + SQLite |
| In-app notifications + FCM | Full | Notifications screen, prefs, device register |
| Ranger hub (create drive, participants, attendance, convoy order, ratings, upgrades) | Full | `screens/marshall/*` |
| Progress / adventure history / trip performance | Full | `screens/progress/*` |
| Adventure Academy | Full | Academy hub/lesson + `/api/academy/*` |
| Celebrations / achievements | Full | celebration bootstrap + APIs |
| Weather on trip detail | Full | `GET /trips/:id/weather` |
| Offline mode | Partial | NetInfo banner + RQ persist + chat outbox — not full offline adventure |
| In-app maps / live GPS convoy | Absent | Deep-link maps only; convoy = ordered lineup |
| Keepers AI / Radar / Passport / Marketplace / Command Center / Recovery Assist | Absent | No screens, deps, or APIs |
| Trooper role | Absent | Grep empty across both repos |

### 2.2 Admin portal features

| Capability | Status | Evidence |
|------------|--------|----------|
| Member lifecycle (approve/reject/suspend/delete) | Full | `/members`, member APIs |
| Roles & permissions matrix | Full | `/roles`, dashboard roles API |
| Trips / registrations / attendance / convoy | Full | trips pages + APIs |
| Progression & role promotions | Full | `/progression` |
| Ratings & reviews moderation | Full | `/ratings`, `/reviews` |
| Content CMS (carousel, gallery, sponsors, docs, announcements) | Full | content pages |
| Events | Full | `/events` |
| Chat moderation | Full | `/chat` |
| Academy publish/progress | Full | `/academy` |
| Settings / rating criteria | Full | `/settings` |
| Dedicated notifications console | Partial | Backend exists; admin fan-out via announcements |
| Dedicated audit log page | Partial | Dashboard recent activity only |
| Marketplace / partners module (beyond sponsors) | Absent | Sponsors page only (“partners” copy) |

### 2.3 Hardcoded / demo / placeholder findings

| Item | Assessment |
|------|------------|
| Mobile login demo credentials | **Removed** from runtime; README still mentions demo — **docs debt** |
| `demoAuth.ts` | Stub comment only |
| `seed-demo-content.js` | Optional backend seed script — not production path |
| Local brand image fallbacks | `src/data/images.ts` — asset fallbacks, not fake trip data |
| Privacy/support pages | Static hardcoded legal copy (expected for store listing) |

---

## 3. Vision 2030 feature coverage matrix

> Modules named from the audit brief. Detailed acceptance criteria inside an unseen Vision 2030 PDF are **Unknown**. Coverage is against **existing implementation evidence**.

| Vision 2030 module | Coverage | Mobile | Backend/DB | Admin | Notes |
|--------------------|----------|--------|------------|-------|-------|
| User account types | **Partial** | Roles + 21 driving levels | RBAC + `membership_levels` | Members/roles/progression | Codes: `member`, `pre_marshall`, `marshall`, `admin`, `super_admin`. Display: Member / Pre-Ranger / Ranger. **No Trooper.** |
| Intelligent homepage | **Partial** | Discover home with hero/categories/featured/sponsors | `/content/home` | Carousel/categories/sponsors | Not AI-personalized; CMS-driven |
| Keepers AI | **Not implemented** | Absent | Absent | Absent | No LLM deps or endpoints |
| Keepers Radar | **Not implemented** | Absent | Absent | Absent | Name collision risk with unrelated apps; scope Unknown |
| Explorer Map | **Not implemented** | Maps deep-links only | Static trip lat/lng + geocode | Trip location fields | No in-app map, GPX, or place graph |
| Smart Adventure Discovery | **Partial** | Categories + search on trips | Filters/list APIs | Categories | No recommendation engine |
| Member Digital Profile | **Partial / strong** | Edit + public profile + progress | `member_profiles`, vehicles, social, emergency | Members detail | Garage/passport modules incomplete |
| My Garage | **Partial** | Vehicle fields + vehicle photo upload | `vehicles` table | Via member edit | No multi-vehicle garage UX |
| Advanced Adventure Registration | **Partial / strong** | Join + readiness + eligibility | Registrations, readiness items, reviews | Registrations admin | Advanced waivers/payments Unknown/absent |
| Adventure Passport | **Partial** | Progress + history + achievements | completed_trips, achievements, celebrations | Progression | Not a dedicated passport artifact/credential |
| Keepers Academy | **Full (v1)** | Hub + lessons | Academy tables + signed media | Publish/progress | Local PDF assets + HMAC media |
| Trooper Command Center | **Not implemented** | Absent | Absent | Absent | Closest: Ranger hub (`MarshallHub`) |
| Live Convoy Tracking | **Partial (order only)** | Convoy lineup UI | `trip_convoy_positions` | Trip convoy | **Not live GPS tracking** |
| Offline Adventure Mode | **Partial** | Cache + chat outbox | N/A server | N/A | No offline maps/routes/sync protocol for adventures |
| Recovery Assist | **Not implemented** | Absent | Absent | Absent | Readiness gear checklist exists; no assist workflow |
| Keepers Community | **Partial / strong** | Chat + directory + gallery | Chat + members + content | Chat moderation | No social feed/forum beyond chat |
| Intelligent Media System | **Partial** | Gallery, trip media, chat attachments, compress | Storage buckets + media APIs | Media/gallery | No AI tagging/moderation vision |
| Official Partners and Sponsors | **Partial** | Sponsors strip | `sponsors` | Sponsors (“partners” copy) | No formal partner program module |
| Marketplace | **Not implemented** | Absent | Absent | Absent | — |
| Rewards | **Partial** | Achievements/celebrations | achievements, celebrations | Via progression | Not a points/store rewards economy |
| Administrator Control Center | **Partial / strong** | N/A | Full ops APIs | Admin shell | Missing dedicated notif/audit/marketplace consoles |
| Advanced Notifications | **Partial / strong** | In-app + FCM + prefs | devices, notifications, prefs | Announcements fan-out | No rich segmentation console |
| Future Technology Integrations | **Not implemented** | — | — | — | Scope Unknown without Vision PDF |
| Design Direction | **Partial** | Dark Vision 2030 palette in code | N/A | Matching charcoal/orange CSS | Conflicts with light UI concept screenshots — see §4 |
| Technical Requirements | **Partial** | RN + FCM + SQLite | Express + Supabase + Socket.IO | Next.js | Gaps: observability, backups, secure token storage, IaC |

---

## 4. UI/UX gap analysis

### 4.1 Visual references used

| Artifact | Role |
|----------|------|
| `Keepers_Android_Phone_Screenshots/01_discover.jpg` … `08_settings.jpg` | Closest multi-screen UI concept pack (light theme; Discover/Members/Gallery/Profile) |
| `keepers/docs-trips-*.png` | Earlier Adventures list/detail concepts (tabs Home/Trips/Settings/About; “Marshall” label) |
| `assets/client-data/*` | Official brand photography, flag/sticker, community manifesto poster — **not app chrome** |
| Current app theme | Dark charcoal + safety orange (`colors.ts`) |

**Unknown:** Whether a separate “Vision 2030 UI concept” board exists beyond these files.

### 4.2 Navigation comparison

| Concept (screenshots pack) | Current app (verified) | Gap |
|----------------------------|------------------------|-----|
| Tabs: Discover / Members / Gallery / Profile | Same four tabs | Aligned |
| Older docs-trips: Home / Trips / Settings / About | Trips moved off primary tabs into stack; About under Profile/settings | Older concept superseded |
| Header: logo + Instagram + chat + notifications | Present in current Discover-oriented chrome (push/chat entry points exist) | Verify Instagram deep-link behavior still matches concept |
| Light beige surfaces | Product default **dark** Vision 2030 | **Major visual divergence** from concept screenshots |

### 4.3 Screen coverage vs concept pack

| Concept screen | Existing? | Notes |
|----------------|-----------|-------|
| Discover | Yes | Hero, categories, featured — dark theme |
| Member profile | Yes | |
| Trip details | Yes | |
| Members directory | Yes | |
| Progress | Yes | Stack route |
| Chat | Yes | |
| Gallery | Yes | |
| Settings / profile hub | Yes | |
| Adventures list (upcoming/past/mine) | Yes | Via Trips stack, not tab |
| My Garage | No dedicated screen | Vehicle fields only |
| Map / Radar / AI / Marketplace / Command Center / Recovery / Passport | No | |

### 4.4 Interaction & state quality (verified samples)

| Area | Finding |
|------|---------|
| Loading | Skeletons on Home (`HeroCarouselSkeleton`, trip skeletons) — good pattern |
| Error | `ErrorState` used on Home |
| Empty | Trips empty states exist (concept docs-trips-mine shows empty UX already designed) |
| Offline | `OfflineBanner` present; not full offline UX for all modules |
| Accessibility | Semantic patterns vary; **no** dedicated a11y audit artifacts found — **Unknown completeness** |
| Responsive | Phone-first RN layouts; tablet optimization Unknown |

### 4.5 Branding

- Official wordmark/emblem assets exist under `assets/brand/` and `assets/brand/source/` — **must be preserved**.
- Client manifesto poster emphasizes inclusivity and “No politics / no ego” culture — product copy should remain consistent.
- Accent conflict to resolve with client: concept screenshots = light + black; current product = dark + orange `#FF6B00`; lifestyle brand photography often uses red accents.

---

## 5. Database and API inventory

### 5.1 Migrations (verified list)

Path: `keepers-admin-portal/backend/migrations/`

`001_initial_schema` → `002_seed_defaults` → `003_scope_closure` → `004_production_readiness` → `005_pre_marshall_assignments` → `006_account_deletion_retention` → `007_member_progress` → `008_device_tokens_and_push` → `009_chat_messaging` → `010_vehicle_readiness` → `011_trip_categories` → `012_driver_progression_21_levels` → `013_chat_ugc_moderation` → `014_auth_user_delete_set_null` → `015_trip_convoy_positions` → `016_attendance_punctuality` → `017_member_reputation_dimensions` → `018_trip_and_marshall_reviews` → `019_promotion_celebrations` → `020_completed_trips_and_review_rls` → `021_mobile_login_hero` → **`022_account_deletion_requests` + `022_progression_stage_thresholds` (duplicate numeric prefix)** → `023_marshall_specializations` → `024_trip_category_assignments` → `025_academy` → `026_ranger_terminology` → `027_backfill_trip_category_assignments` → `028_trip_category_branding`

### 5.2 Principal tables (grouped)

- **Identity / RBAC:** `member_profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `membership_levels`, `membership_history`
- **Profile extensions:** `vehicles`, `social_links`, `emergency_contacts`, `notification_preferences`
- **Adventures:** `trips`, `trip_registrations`, `trip_attendance`, `trip_attendance_history`, `trip_media`, `trip_pre_marshall_assignments`, `trip_convoy_positions`, readiness tables, `trip_categories` + assignments
- **Quality:** `rating_criteria`, `trip_ratings` + scores + history, `trip_reviews`, `marshall_reviews` (+ histories), upgrade/role promotion requests
- **Content:** `hero_slides`, `gallery_items`, `sponsors`, `events`, `announcements`, `notifications`, `documents`, `app_settings`, `member_media`
- **Chat:** conversations, participants, messages, attachments, receipts, reports, blocks, moderation actions
- **Push:** `device_tokens`
- **Academy:** manuals, lessons, member progress
- **Rewards-ish:** `achievements`, `member_achievements`, `promotion_celebrations`
- **Ops:** `audit_logs`, `account_deletion_requests`, `schema_migrations`

### 5.3 API surface (summary)

Mounted under `/api`: `auth`, `members`, `trips`, `ratings`, `reviews`, `content`, `events`, `dashboard`, `chat`, `progression`, `academy`, `health`.

Full method/path inventory was extracted from route modules during audit (see agent exploration notes). Highest-sensitivity endpoints include member directory, emergency contacts, permanent delete, chat moderation, media upload, and unauthenticated academy media HMAC.

### 5.4 Storage buckets

| Bucket | Public? | Use |
|--------|---------|-----|
| avatars, vehicles, trips, gallery, sponsors | Public (migration 001) | Media |
| documents | Private | Club docs |
| chat | Private | Chat attachments |

Academy lesson media also served from **local filesystem** via signed `/api/academy/media`.

---

## 6. Production readiness assessment

| Area | Status | Evidence-based notes |
|------|--------|----------------------|
| Auth | Usable with gaps | Supabase Auth via API; mobile tokens in AsyncStorage; admin token in localStorage |
| Authorization | Strong on writes | `requirePermission` / `requireRole`; `super_admin` bypass |
| RLS | Defense-in-depth | Enabled; incomplete policies; safe if PostgREST not client-exposed |
| Validation | Mixed | Zod on key auth/trip/chat paths; many mutations service-validated only |
| Error handling | Centralized | `AppError` + `errorHandler` |
| Indexes/constraints | Present | Extensive FK/status/unique indexes in migrations |
| Upload security | Partial | MIME allowlists + size; no magic-byte sniff; SVG allowed on content upload |
| Sensitive data | Mixed | Emergency gated; directory exposes email/phone to approved members |
| Realtime scale | Partial | Socket.IO; optional Redis presence; no horizontal playbook in repo |
| Background processing | Weak | No workers/cron; request-driven + DB triggers only |
| Offline sync | Partial | Cache + chat outbox; no adventure offline protocol |
| Logging/monitoring | Weak | morgan + console; audit_logs domain trail; no APM/Sentry |
| Backup/recovery | Unknown / undocumented | No runbook in repo |
| Env separation | Partial | `.env.example` present; multi-project prod/staging Unknown |
| Deploy/rollback | Weak in-repo | Hosts inferred; no IaC/rollback docs |

**Automated tests:** Mobile Jest unit suite (`keepers/__tests__`); backend Node test suite (`backend/__tests__`); frontend few unit tests. **No E2E** suite found.

---

## 7. Security and privacy risk register

| ID | Severity | Risk | Evidence | Vision 2030 relevance |
|----|----------|------|----------|------------------------|
| S1 | Critical | Mobile JWTs in AsyncStorage | `src/api/client.ts`, `src/config/api.ts` | Worsens with live location / emergency features |
| S2 | High | Admin JWT in localStorage + client-only route guard | `frontend/lib/api.ts`, `auth.tsx` | Admin Control Center expansion |
| S3 | High | Academy media unauthenticated HMAC; secret fallback can be service-role or hardcoded dev string | `academyRoutes.js`, `academyService.js` | Academy content leakage |
| S4 | High | Member directory returns email/phone to any approved member | `memberService` directory | Community privacy |
| S5 | High | Public storage buckets for most media | migration 001 | Intelligent media / UGC |
| S6 | High | Upload trust of client MIME; SVG allowed | `contentRoutes.js` | XSS if SVG rendered unsafely |
| S7 | Medium | Weak password policy (min 8) | validators | Account security |
| S8 | Medium | Limited rate limits on forgot/reset/signup | `server.js`, auth routes | Abuse |
| S9 | Medium | DB SSL `rejectUnauthorized: false` | `config/db.js` | Transport |
| S10 | Medium | No continuous GPS today — **but** Live Convoy Tracking would create major new risk | convoy = order only | Must design consent, TTL, encryption, emergency disclosure |
| S11 | Medium | PII in device caches (RQ + chat SQLite) | cache + chatDb | Offline mode |
| S12 | Low/Med | No documented backups / inactivity purge | docs gap; no six-month policy in code | Retention conflicts (§9) |
| S13 | Low | Health may expose Firebase init error strings | `/api/health` | Ops hygiene |

**Emergency contacts:** API enforces self or `members.emergency.read` (admin/super_admin seeded). Table has RLS enabled with no policies (deny for direct client access).

---

## 8. External integration inventory

| Integration | Purpose today | Required for Vision modules | Cost note |
|-------------|---------------|-----------------------------|-----------|
| Supabase (Auth, Postgres, Storage) | Core platform | Foundation for all modules | **Do not invent pricing** — confirm plan (Pro/Team) with client |
| Firebase Cloud Messaging | Push | Advanced Notifications | Confirm Blaze/usage; no invented pricing |
| Socket.IO (+ optional Redis) | Chat realtime | Community; Live Convoy if websocket-based | Redis hosting if multi-instance |
| Open-Meteo or equivalent (via weather service) | Trip weather | Smart discovery / adventure detail | Verify provider in `weatherService.js` before cost claims |
| OS Maps URL schemes | Open location externally | Temporary until Explorer Map | Free OS handlers |
| Device calendar | Add trip to calendar | Convenience | OS permission only |
| Vercel | Admin hosting (inferred) | Admin Control Center | Confirm plan |
| Render | API hosting (inferred) | API | Free-tier cold starts observed in client copy — production risk |
| Maps SDK (Google/Mapbox/Apple) | **Not integrated** | Explorer Map, Live Convoy, Radar(?) | Requires API keys + ToS + cost verification |
| LLM provider | **Not integrated** | Keepers AI | Requires provider selection + data policy |
| Payments (Stripe/etc.) | **Not integrated** | Marketplace / paid adventures | Unknown requirement |
| Offline maps tiles | **Not integrated** | Offline Adventure Mode | Licensing Unknown |

---

## 9. Requirement conflicts and open decisions

**Do not silently choose.** These require explicit client confirmation.

| ID | Topic | Existing product (verified) | Vision 2030 brief signal | Decision needed |
|----|-------|-----------------------------|--------------------------|-----------------|
| D1 | Marshall / Ranger / Trooper | Internal codes `marshall` / `pre_marshall`; UI **Ranger / Pre-Ranger** (migration 026). **Trooper absent.** | Brief names Trooper Command Center; prior product used Marshall | Confirm canonical role names for members vs leaders vs Vision “Trooper” |
| D2 | Pre-Marshall / Pre-Ranger / Pre-Trooper | Codes `pre_marshall`; display Pre-Ranger | Brief mentions Pre-Trooper terminology | Confirm whether Pre-Trooper replaces Pre-Ranger or is a new tier |
| D3 | Driving progression | 21 levels; stage gates lifetime completed_trips with thresholds **[3, 6, 15]** per rank group; upgrades need Ranger recommendation + admin approval; optional `min_average_rating` | “Practical assessment rules” in brief | Confirm if practical assessments / exams replace or supplement trip-count gates |
| D4 | Six-month inactivity + deletion | **No inactivity auto-delete in code/SQL.** Account deletion is explicit (self or admin) with **history retention / PII scrub** (migration 006) | Brief calls out six-month inactivity deletion | Confirm retention policy vs current “scrub but keep club history” |
| D5 | Account types | member + Pre-Ranger + Ranger + admin + super_admin + driving levels | Vision account types Unknown without PDF | Align taxonomy before schema changes |
| D6 | Design system | Dark charcoal + orange shipping in app | Light beige concept screenshots + red lifestyle accents | Confirm Vision 2030 visual source of truth |
| D7 | Convoy meaning | Ordered lineup / roles | “Live Convoy Tracking” implies GPS | Confirm live tracking scope, consent, and liability |
| D8 | Partners vs Sponsors | Sponsors CMS | Official Partners and Sponsors | Confirm partner program vs sponsor logos only |
| D9 | Events vs Trips/Adventures | Both exist; mobile events secondary | Naming Unknown | Unify product language |

---

## 10. Dependency-aware development roadmap

### Architecture recommendation (extend, don’t rewrite)

Keep the existing modular boundary:

1. **Postgres schema modules** (migrations)  
2. **Express service modules** behind `/api`  
3. **RN feature folders** under `src/screens` + `src/api`  
4. **Admin App Router pages** consuming the same API  

Avoid replacing RN/Next/Express/Supabase unless a Vision requirement proves impossible on this stack (none found that *requires* replacement; maps/AI/payments are additive).

### Module dependency graph (recommended)

```
Foundation (identity, security, observability, design tokens)
    ├── Member Digital Profile / My Garage
    ├── Advanced Registration (extends trips)
    ├── Intelligent Homepage / Smart Discovery (CMS + ranking)
    ├── Keepers Academy (exists — harden)
    ├── Community (chat/directory — exists — extend)
    ├── Intelligent Media (extends storage)
    ├── Rewards / Passport (extends progression)
    ├── Partners/Sponsors (extends sponsors)
    │
    ├── Explorer Map ──────────────► Live Convoy Tracking
    │                                      │
    │                                      ▼
    │                               Offline Adventure Mode
    │                                      │
    │                                      ▼
    │                               Recovery Assist
    │
    ├── Advanced Notifications (cross-cutting)
    ├── Administrator Control Center expansions
    ├── Marketplace (payments + catalog; independent after identity)
    ├── Keepers AI (needs data contracts + privacy review)
    └── Keepers Radar / Future tech (define after PDF)
```

### Phased milestones (client four phases)

#### Phase 1 — Foundation

| Milestone | Scope | DB | Backend | Mobile | Admin | External | Security | Testing | Acceptance | Complexity / blockers |
|-----------|-------|----|---------|--------|-------|----------|----------|---------|------------|------------------------|
| **P1.1 Security & privacy baseline** | Token storage, rate limits, directory PII review, academy HMAC secret, upload hardening | Possibly preferences/consent tables | Auth/content/academy fixes | Secure storage migration | HttpOnly cookie or hardened auth **(decision)** | None | S1–S8 | Unit + auth regression | Tokens not in plaintext stores; directory policy agreed | **Blocker:** client privacy decision D4/D7 |
| **P1.2 Observability & environments** | Staging vs prod, logging, health, backup runbook | None or env metadata | Structured logs, health | Crash/analytics hooks if approved | Same | Hosting logs | Ops | Smoke deploys | Documented rollback + backup restore drill | Unknown current hosting access |
| **P1.3 Design system lock** | Confirm dark vs light; brand assets | Optional theme settings | Auth branding | Theme tokens + logo usage audit | Portal theme parity | None | Brand integrity | Visual QA | Signed-off design tokens | **Blocker:** D6 |
| **P1.4 Role taxonomy decision pack** | Resolve D1–D5 without code churn beyond display | Maybe display-only | roleDisplay | Labels | Labels | None | Avoid premature schema renames | Snapshot tests | Written decision record | Client workshop |

#### Phase 2 — Adventure Intelligence

| Milestone | Scope | DB | Backend | Mobile | Admin | External | Security | Testing | Acceptance | Complexity / blockers |
|-----------|-------|----|---------|--------|-------|----------|----------|---------|------------|------------------------|
| **P2.1 Profile + My Garage v1** | Multi-vehicle garage, readiness linkage | Extend `vehicles` | Member APIs | Garage screens | Member vehicle admin | Storage | Upload ACL | API + UI tests | Member can manage ≥1 vehicle end-to-end | Low–Med |
| **P2.2 Registration advanced** | Waivers/checklist/eligibility UX polish | Possibly waiver tables | Trip join rules | Registration flows | Config | None | Audit trail | E2E join | Rules match agreed policy | Med; depends D3 |
| **P2.3 Passport + Rewards v1** | Formalize passport from progress/achievements | Passport views or tables | Progression APIs | Passport UI | Progression tools | None | Anti-cheat on completed_trips | Progression tests | Passport reflects verified attendance only | Med |
| **P2.4 Smart Discovery v1** | Ranking/filters (non-AI) | Indexes / preferences | Discovery endpoints | Discover enhancements | Category/campaign CMS | None | No PII leakage in rankings | Integration | Deterministic ranking documented | Med |
| **P2.5 Explorer Map v1** | In-app map for trip locations | Geo indexes | Geo APIs | Maps SDK screens | Trip map editor | Maps provider | Key restriction | Map QA | Trip opens in-app map with coords | **Blocker:** provider choice + cost |
| **P2.6 Academy harden** | Fix S3; expand curriculum tooling | Minor | Academy | Academy UX | Academy admin | None | Signed+auth media | Security tests | No unauthenticated curriculum leak | Med |

#### Phase 3 — Community Ecosystem

| Milestone | Scope | DB | Backend | Mobile | Admin | External | Security | Testing | Acceptance | Complexity / blockers |
|-----------|-------|----|---------|--------|-------|----------|----------|---------|------------|------------------------|
| **P3.1 Community extensions** | Profiles social, moderation, gallery intelligence | Possible feed tables | Content/chat | Community UX | Moderation | None | UGC policy | Moderation tests | Report→action SLA met | Med |
| **P3.2 Partners program** | Beyond sponsor logos | partners tables | Partner APIs | Partner surfaces | Partner CMS | None | Contractual content | CMS tests | Partner CRUD live | Med; D8 |
| **P3.3 Advanced notifications** | Segments, templates, digests | templates/segments | Notification service | Prefs UX | Notifications console | FCM | Consent | Push E2E | Segmented send works | Med |
| **P3.4 Marketplace v1** | Catalog only **or** paid — per decision | catalog (+ payments if yes) | Marketplace APIs | Shop UI | Catalog admin | Payments if required | PCI/outsource | Purchase tests | Agreed MVP purchasable or browse-only | **High**; payments blocker |
| **P3.5 Admin Control Center gaps** | Audit log page, notif console, ops dashboards | Views | Dashboard APIs | N/A | New pages | None | RBAC | Admin E2E | Admins can audit sensitive actions | Med |

#### Phase 4 — Vision 2030

| Milestone | Scope | DB | Backend | Mobile | Admin | External | Security | Testing | Acceptance | Complexity / blockers |
|-----------|-------|----|---------|--------|-------|----------|----------|---------|------------|------------------------|
| **P4.1 Live Convoy Tracking** | Real-time member locations during active trip | location events, consent, TTL | Realtime ingest + ACL | Background location UX | Live ops map | Maps + possibly Redis | **Critical privacy** | Field tests | Opt-in tracking only for active convoy; auto-expire | **High**; legal/D7 |
| **P4.2 Offline Adventure Mode** | Offline maps/routes/checklists sync | sync tables | Conflict rules | Offline packs | Pack publisher | Offline map licensing | Local encryption | Offline field test | Core adventure usable offline | High |
| **P4.3 Recovery Assist** | Assisted recovery workflow | assist cases | Workflow + notify Rangers | SOS/assist UI | Ops console | SMS/voice? Unknown | Emergency PII | Safety drills | Assist request reaches Rangers with location | High; liability |
| **P4.4 Keepers AI** | Scoped assistants (discovery, safety Q&A, etc.) | prompt logs policy | AI gateway | AI surfaces | Prompt/config | LLM vendor | Data minimization | Eval harness | No hallucinated safety advice unmarked | High; D-privacy |
| **P4.5 Keepers Radar + future tech** | Define after Vision PDF | TBD | TBD | TBD | TBD | TBD | TBD | TBD | Written scope from client PDF | **Blocked** on missing document |
| **P4.6 Trooper Command Center** | Leader ops beyond Ranger hub | Possibly new perms | Ops APIs | Command UI | Ops admin | Map/live deps | Role ACL | Ops E2E | Replaces/extends Marshall hub per D1 | Depends P4.1 + D1 |

---

## 11. Recommended first implementation milestone

### Milestone: **P1.1 — Security & privacy baseline** (recommended start)

**Why first:** Unlocks safe delivery of location, emergency, community, and admin expansions without compounding Critical/High risks already present. Does not rewrite working club features.

**Scope (proposed):**
1. Migrate mobile tokens from AsyncStorage → platform secure storage.  
2. Harden admin session storage / add server-side session strategy (decision required).  
3. Fix academy media auth/HMAC secret fallbacks.  
4. Agree and implement member directory PII minimization.  
5. Tighten upload MIME sniffing / disallow SVG if rendered unsafely.  
6. Add dedicated rate limits for signup/forgot/reset.  
7. Produce backup/restore and staging/prod checklist (ops).  

**Out of scope for P1.1:** New Vision modules (AI, map, marketplace, live GPS).

**Acceptance criteria:**
- Access/refresh tokens not readable from AsyncStorage after upgrade path.  
- Academy curriculum not fetchable with weak/dev secrets.  
- Written privacy decision for directory fields.  
- Staging environment documented; backup restore drill recorded.  
- Existing login, trips join, chat, and Ranger hub smoke-tested green.

**Blockers before coding:** Client confirmation on D4 (retention), D6 (design source of truth), and whether admin auth may change cookie strategy.

---

## 12. Appendix — Evidence index

### Mobile paths
- `App.tsx`, `src/navigation/*`, `src/context/AppContext.tsx`
- `src/api/client.ts`, `src/api/keepersApi.ts`
- `src/theme/colors.ts` (Vision 2030 palette)
- `src/constants/roleLabels.ts` (Ranger display mapping)
- `src/screens/**` feature screens
- `docs/RELEASE.md`, `docs/FIREBASE_PUSH.md`, `docs/MOBILE_API.md`

### Admin / API paths
- `keepers-admin-portal/docs/SETUP.md`, `API.md`, `MIGRATIONS.md`
- `backend/src/server.js`, `middleware/auth.js`, `routes/*`, `services/*`
- `backend/migrations/*.sql`
- `frontend/app/(admin)/**`, `frontend/lib/api.ts`, `frontend/components/admin/Sidebar.tsx`

### UI / brand references on disk
- `keepers/docs-trips-*.png`
- `C:\Users\cz 3\Downloads\Keepers_Android_Phone_Screenshots\*.jpg`
- `keepers/assets/brand/**`, `keepers/assets/client-data/**`

---

## 13. Audit conclusion

The existing Keepers platform is a **real, production-oriented club operations system** (auth, trips, registrations, Ranger tools, chat, push, academy, progression, admin CMS) — not a stub. Vision 2030 modules that are **intelligence / map / live safety / marketplace / AI** are largely **absent** and should be built as additive modules on the current Express + Supabase + RN + Next stack.

**Critical audit caveat:** The official Vision 2030 requirements document was **not present** in the workspace. This report maps the **named modules from the Stage 1 brief** and verified code. Supply the Vision 2030 PDF/DOC and any dedicated UI concept board to re-run §3, §4, and §9 at requirement-line granularity before Phase 2 build approval.

---

*End of Stage 1 Technical Audit — awaiting approval before any implementation.*
