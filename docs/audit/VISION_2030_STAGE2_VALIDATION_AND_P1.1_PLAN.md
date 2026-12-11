# Keepers Vision 2030 — Stage 2 Pre-Implementation Validation & P1.1 Plan

**Document type:** Validation + implementation plan only  
**Date:** 2026-05-10  
**Status:** Awaiting approval — **no code, migrations, packages, credentials, or infrastructure changes executed**

**Official references used:**
- `docs/reference/KEEPERS_VISION_2030.pdf` (19 pages — text extracted for audit)
- `docs/reference/KEEPERS_VISION_2030_UI.png.jpeg` (filename on disk; brief expected `.png`)

**Prior audit:** `docs/audit/VISION_2030_TECHNICAL_AUDIT.md`

**Evidence labels:** Verified | Recommendation | Client decision required | Unknown

---

## 0. Reference confirmation

| Artifact | Status |
|----------|--------|
| Vision 2030 PDF | **Verified present** — all 28 numbered sections read |
| UI concept board | **Verified present** — 18-screen dark UI board + feature sidebar |
| Six-month inactivity deletion | **Not present** in official Vision 2030 PDF (was only in Stage 1 brief) |
| Design source of truth | PDF §25 lists black/white/warm cream + subtle orange + dark mode; **UI board is dark + orange** and matches shipping app direction more closely than older light screenshots |

---

## 1. Revalidated feature coverage matrix

Each row uses **exact requirements from the official PDF**. No inferred requirements.

Status: **Full** | **Partial** | **Not implemented** | **Conflicts with existing**

### 1.1 User account types (PDF §2)

| Exact requirement | Existing implementation | Missing | Required technical changes | Dependencies | Acceptance criteria |
|-------------------|-------------------------|---------|-----------------------------|--------------|---------------------|
| Five account types: Guest, Member, Trooper, Official Partner/Sponsor, Administrator | Roles: `member`, `pre_marshall`, `marshall`, `admin`, `super_admin`. Display: Member / Pre-Ranger / Ranger. No Guest mode; no Partner account; no Trooper code | Guest browsing; Trooper rename/role; Partner accounts; configurable permission matrix already partially exists | Role taxonomy migration **only after client decision**; Guest auth/public APIs; partner portal | RBAC seed, mobile auth gates, admin roles UI | Documented mapping approved; each type can perform listed capabilities without code deploy for permission tweaks |
| Permissions configurable without code changes | `roles` / `permissions` / `role_permissions` + admin Roles page | Partner-specific perms; Guest capability flags | Extend permission catalog; feature flags for Guest | Admin Control Center | Admin can assign/revoke listed perms via UI |

### 1.2 Intelligent homepage (PDF §3)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Personalized welcome | Partial greeting patterns may exist; not full personalization | Preference-driven layout | Homepage composition API + member prefs | Profile prefs | Welcome uses member name + configurable sections |
| Current location & adventure conditions | Trip weather only | Location + Radar widget on home | Radar module + location consent | Keepers Radar, Privacy | Conditions widget with source + timestamp |
| Upcoming / recommended adventures | Upcoming/featured CMS | Preference-based recommendations | Ranking service | Profile interests, Garage | Recommendations explainable from stated inputs |
| Live Keepers activities | Absent | Live activity feed strip | Activity events | Community / trips | Shows verified live club activity |
| Categories, map, weekend recs, community highlights, personal stats, partner offers, emergency/recovery access | Categories + sponsors partial; others absent | Map widget, stats, offers, recovery CTA, customization | Home modules + flags | Explorer Map, Partners, Recovery | Member can show/hide sections; premium minimalist retained |
| Customize homepage sections | Absent | Prefs storage + UI | `homepage_preferences` (or settings JSON) | Profile | Persist per member |

### 1.3 Keepers AI (PDF §4)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Text/voice Q&A assistant using weather, routes, prefs, vehicle, community knowledge | Absent | Entire module | AI gateway, retrieval over approved data, voice I/O, Trooper trip-prep helpers | Weather, Map, Garage, privacy policy, LLM vendor | Answers cite sources; disclaimer that AI ≠ emergency/professional judgment; no unverified safety guarantees |

### 1.4 Keepers Radar (PDF §5)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Conditions system: weather, rain, wind, visibility, temp, sun, marine, tides, warnings, closures, community reports; favorable/unfavorable by activity; source + last-updated; never guarantee safety | Trip weather endpoint only | Multi-source Radar, activity scoring, community reports | Radar service + UI widgets | Weather providers, Map, moderation | Each condition shows source + timestamp; safety disclaimer visible |

### 1.5 Interactive Explorer Map (PDF §6)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Dedicated map with listed POI categories; satellite/terrain/topo; elevation; distance; GPX I/O; route record; offline downloads; saved locations; navigation; difficulty filters; community reports; protect sensitive locations | Static lat/lng + OS maps deep-links; no maps SDK | Full map product | Maps SDK, POI schema, GPX, offline packs, ACL for restricted locations | Provider keys, Offline Mode | All listed map functions work for authorized users; restricted locations not public without auth |

### 1.6 Smart Adventure Discovery (PDF §7)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Find My Adventure with listed filters + Surprise Me | Category browse + trip search | Dedicated wizard + Surprise Me | Discovery API + UI | Profile, Garage, trips | Returns only approved adventures matching filters; Surprise Me documented |

### 1.7 Member Digital Profile (PDF §8)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Identity fields, membership number, language, interests, history, training, level, badges, gallery, favorites, contributions, digital membership QR | Profile + progress + gallery partial | Membership number/QR, interests, favorites, contributions, richer training history | Profile schema + QR | Academy, Passport | Profile shows required fields; QR verifies membership |
| Emergency/medical optional, private, authorized-only | Emergency phone gated (`members.emergency.read` / self); medical Unknown | Medical fields + stricter ACL UX | Optional medical vault | Privacy policy | Unauthorized users cannot read emergency/medical |

### 1.8 My Garage (PDF §9)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Full vehicle digital profile fields + photos + maintenance/mod history; compatibility vs adventure requirements; reminders; wishlist; partner services; Trooper verification for technical drives | Basic vehicle fields + photo | Most fields, multi-vehicle UX, compatibility engine, reminders, verification | Extend `vehicles` + Garage UI + comparison service | Registration, Partners, Trooper tools | Incompatible vehicle warns; technical drives require Trooper verify |

### 1.9 Advanced Adventure Registration (PDF §10)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Vehicle select, passengers, children, pets, camping/day, meeting point, equipment, safety accept, emergency confirm, waitlist, cancel; waitlist auto-notify; prep reminders | Join/cancel, readiness checklist, waitlist setting exists historically | Many registration option fields + auto waitlist notify + prep reminders | Registration schema + notification jobs | Garage, Notifications | Waitlisted member notified when space opens |

### 1.10 Digital Adventure Passport (PDF §11)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Stats across adventure types, km, countries, camping nights, training, contributions; stamps/achievements encouraging safe participation | completed_trips, achievements, celebrations | Typed stats, km, stamps set, passport UI | Passport aggregates + badges catalog | Attendance integrity | Passport only counts verified attendance; no risk-promoting badges |

### 1.11 Keepers Academy (PDF §12)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Categories listed; videos, diagrams, quizzes, practical training registration, certificates | PDF/image lessons + progress (v1) | Most formats, quizzes, practical booking, certificates | Curriculum expansion | Media, Notifications | Progress tracked; certificate issuable |
| Levels: Junior → … → Pre-Trooper → Trooper; sublevels admin-configurable; **progression based on practical assessments, not simply drive counts** | 21 levels with **lifetime trip-count gates [3,6,15]**; Pre-Ranger/Ranger labels; upgrades via recommendation + admin | Practical assessment workflow; Pre-Trooper/Trooper naming | **Client decision** then assessment tables replacing/supplementing trip gates | Trooper tools, Admin | Assessment-based promotion path live; trip count alone insufficient |

### 1.12 Trooper Command Center (PDF §13)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Adventure creation fields listed; statuses draft/review/published/active/completed/cancelled | Create drive + trip status (partial field set) | Many fields (emergency exits, risk assessment, support team, etc.) | Trip schema + Trooper UI | Map, Weather, Sponsors | All creation fields persist; status workflow enforced |
| Scouting mode (GPS record, waypoints, obstacles, offline scout, submit for approval) | Absent | Entire scouting module | Scout sessions + media | Map, Offline | Scout package submittable for approval |
| Convoy management (lead/support/sweep, sub-convoys, attendance, equipment, comms, delays, route modify) | Convoy **order** + attendance + chat | Live roles semantics, sub-convoys, equipment confirm, delay/breakdown records | Extend convoy model | Live Tracking, Chat | Lead/support/sweep assignable; attendance digital |
| Post-adventure reporting | Attendance, media, ratings/reviews partial | Private incidents, training recommends, summary | Report APIs | Admin incidents | Post-trip report completable privately |

### 1.13 Live Convoy Tracking (PDF §14)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Opt-in live map; vehicles, positions, last known, distances, route, waypoint, ETA, connection; separation/stop/deviate alerts; consent; auto-disable at end; distinguish live vs stale | Convoy lineup only — **no GPS sharing** | Full live tracking | Location ingest, ACL, TTL, mobile background location | Map, Consent, Trooper tools | Tracking off when adventure ends; stale clearly labeled |

### 1.14 Offline Adventure Mode (PDF §15)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Pre-download adventure pack; GPS/local recording where supported; sync later; must not imply offline emergency messaging | RQ cache + chat outbox | Adventure packs, offline maps, sync protocol, UX disclaimers | Pack builder + sync | Map, Registration | Pack usable offline; UI states no offline emergency transmit |

### 1.15 Recovery Assist (PDF §16)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Assist requests with location, vehicle, problem, photos, passengers, comms; notify Troopers/partners; distinguish non-emergency vs official emergency; no pressure beyond capability | Absent (readiness gear only) | Entire assist workflow | Assist cases + notify | Notifications, Garage, Partners | Non-emergency vs emergency clearly separated in UX |

### 1.16 Keepers Community (PDF §17)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Feed, media share, albums, comments/reactions, connections, DMs, activity groups, buy/sell, announcements, polls; moderation/report/block/privacy | Trip chat + directory + gallery + announcements; chat moderation | Social feed, groups, polls, in-app marketplace listing social, connections | Community schema + UI | Media, Moderation | Report/block work; reduce WhatsApp dependence measurable |

### 1.17 Intelligent Media System (PDF §18)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Auto album per adventure; upload/download; tag consenting participants; filter; collections; branded share; future AI highlights with consent | Trip media + gallery | Auto albums, tagging consent, collections, branded share, AI later | Media pipeline | Storage, Community | Album auto-created on adventure; tagging requires consent |

### 1.18 Official Partners and Sponsors (PDF §19)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Business profiles, offers, discount codes, sponsored adventures, giveaways, inquiry, member QR card, sponsor dashboard analytics; no private member data without consent | Sponsors CMS (logo/link style) | Partner accounts, offers, codes, analytics, QR verify | Partner domain + portal | Auth account type, Marketplace | Sponsor cannot see private member PII without consent |

### 1.19 Marketplace (PDF §20)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Categories listed; member listings; partner verified profiles; future payments subject to commercial requirements | Absent | Entire marketplace | Catalog + messaging (+ payments later) | Community, Partners | Listing CRUD; payments explicitly out of MVP unless approved |

### 1.20 Rewards (PDF §21)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Points for safe/community actions; redeem for discounts/merch/training/benefits; must not encourage dangerous activities | Achievements/celebrations only | Points ledger + redemption | Rewards service | Partners, Academy | No points for speed/risk behaviors |

### 1.21 Administrator Control Center (PDF §22)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Web dashboard analytics + CMS + verification + roles + route approvals + moderation + exports + feature config without app release | Strong ops admin exists | Richer analytics, partner/trooper metrics, revenue, incidents, exports, feature flags | Extend dashboard | All modules | Admin can change homepage/sponsors/categories without mobile release |

### 1.22 Advanced Notifications (PDF §23)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Personalized examples listed; category/frequency controls; critical vs promotional distinction | FCM + in-app + prefs (subset) | Richer triggers, critical channel, frequency | Notification rules engine | Trips, Radar, Garage | Prefs respected; critical visually distinct |

### 1.23 Future technology integrations (PDF §24)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Architecture supports CarPlay, Android Auto, Watch, Garmin, satcom, OBD-II, external GPS, weather, maps, payments, QR, AI — subject to approvals | Modular Express/RN/Next base | Integration adapters as needed | Interface contracts only in foundation | Vendor agreements | Documented extension points; no fake integrations |

### 1.24 Design direction (PDF §25 + UI board)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| Official logo; black/white/warm cream; subtle orange; large photography; clean type; animations; maps; dark mode; accessible; large outdoor buttons; reduced-distraction driving mode; avoid clutter/ads | Dark charcoal + `#FF6B00`; official logos present; no driving mode | Cream light theme polish; driving mode; map UI; outdoor tap targets audit | Design system lock | Client design decision | Matches approved design tokens; logo preserved |
| UI board IA: Home / Explore / (+) / Community / Profile; Ask Keepers AI; Adventure Radar; Live map; Trooper tools; Marketplace; Passport badges; etc. | Tabs: Discover / Members / Gallery / Profile; no center (+); no Radar/AI | Navigation IA redesign | Nav restructure (later phase) | Most modules | Nav matches approved prototype when features exist |

### 1.25 Technical requirements (PDF §26)

| Exact requirement | Existing | Missing | Changes | Dependencies | Acceptance |
|-------------------|----------|---------|---------|--------------|------------|
| iOS/Android; web admin; secure auth; RBAC; encrypted sensitive data; secure storage; offline; APIs; **DB backups**; audit logs; feature flags; multilingual + Arabic RTL; privacy/location controls; account deletion + **data export**; performance monitoring; automated testing; **dev/test/prod environments**; business retains ownership/access | Partial across stack | Backups runbook, staging, data export, RTL, feature flags, monitoring, stronger encryption/token storage | P1.1 + P1.2 foundation | Ops access | Checklist signed off |

### 1.26 Roadmap alignment note (PDF §27)

Official PDF phases differ from Stage 1 audit brief phases:

| PDF Phase | PDF contents |
|-----------|--------------|
| 1 Foundation | Homepage, profiles, Garage, registration, Trooper dashboard, Admin, sponsors, notifications |
| 2 Adventure Intelligence | Map, GPS scout, offline packs, live convoy, Radar, Recovery |
| 3 Community Ecosystem | Feed, Passport, Academy, Rewards, Marketplace, media |
| 4 Vision 2030 | AI, personalization, wearables, vehicle integrations, international, partner analytics |

**Recommendation:** Keep PDF §27 as client roadmap authority. Treat Stage 1 audit P1.1 security baseline as a **pre-Phase-1 engineering gate**, not a Vision feature phase.

---

## 2. UI concept board — gap summary (official image)

**Board verified themes:** Dark UI, orange accents, 5-tab shell (Home, Explore, center +, Community, Profile), Trooper terminology, Ask Keepers AI, Adventure Radar, Live Map & Convoy, Route Planning/GPX, Social Feed, Marketplace, Partners, Adventure Passport badges, Trooper Tools, Admin analytics, Alerts (incl. Recovery Request).

| Board screen / capability | Current app | Gap |
|---------------------------|-------------|-----|
| Home + Ask Keepers AI + Radar | Discover CMS home | AI + Radar missing; IA differs |
| Explore Adventures filters | Trips list/categories | Difficulty/terrain chips incomplete vs board |
| Events & Calendar | Events secondary | Not primary calendar UX |
| Route Planning / GPX | Absent | Full miss |
| Live Map & Convoy | Convoy order only | Live GPS miss |
| Convoy Members Lead/Support/Sweep | Convoy positions exist | Role labels Trooper vs Ranger conflict |
| Social Feed / Create Post | Chat + gallery | Feed miss |
| Media Gallery Community/Official/My | Gallery exists | Taxonomy miss |
| Profile Trooper + Garage tabs | Profile + vehicle fields | Trooper + Garage IA miss |
| Achievements Passport ring | Achievements partial | Passport UI miss |
| Marketplace / Partners ecosystem | Sponsors only | Miss |
| Trooper Tools / Admin dashboard (mobile) | Marshall hub; admin is web | Naming + scouting/live/recovery miss |
| Messages / Alerts | Chat + notifications | Recovery alert type miss |
| Settings Privacy & Location / Vehicles | Prefs partial | Location privacy center miss |
| Bottom nav 5 items + center + | 4 tabs floating | Structural nav gap |

**Design conflict to confirm (do not change silently):** PDF cream language vs dark UI board vs shipping dark theme. **Recommendation for later (not P1.1):** treat UI board + current dark tokens as interim visual target; confirm cream light mode as secondary appearance.

---

## 3. Requirement conflicts requiring client confirmation

| ID | Conflict | Existing (verified) | Official Vision 2030 | Action |
|----|----------|---------------------|----------------------|--------|
| C1 | Leader role name | `marshall` / Pre-Ranger–Ranger display | **Trooper** / **Pre-Trooper** | Confirm rename vs alias; do not migrate codes in P1.1 |
| C2 | Progression rules | Lifetime completed_trips gates `[3,6,15]` | **Practical assessments, not simply drive counts** | Confirm assessment model before changing gates |
| C3 | Account types | member / pre_marshall / marshall / admin / super_admin | Guest / Member / Trooper / Partner / Administrator | Mapping workshop |
| C4 | Six-month inactivity deletion | Not in code | **Not in Vision PDF** (only Stage 1 brief) | Treat as **non-requirement** unless client reintroduces |
| C5 | Retention on delete | Scrub PII, retain club history | PDF requires account deletion + data export; no TTL stated | Keep current retention until client decides; add export later |
| C6 | Design | Dark + orange shipping | PDF cream + dark mode; UI board dark | Confirm before theme rewrite |
| C7 | Admin auth architecture | Bearer + localStorage | PDF: secure auth (non-specific) | **P1.1 must not silently switch to cookies** without approval |
| C8 | Nav IA | 4 tabs | 5 tabs + center action | Defer to feature phases |

---

## 4. P1.1 Security & Privacy Baseline — finding dossiers

### 4.1 Mobile token storage

| Field | Detail |
|-------|--------|
| **Affected files** | `keepers/src/api/client.ts` (`setTokens`, `loadStoredAccessToken`, `clearTokens`, `refreshAccessToken`); `keepers/src/config/api.ts` (`STORAGE_KEYS`); `keepers/src/context/AppContext.tsx` (login/logout/bootstrap); `keepers/package.json` (AsyncStorage only) |
| **Current behavior** | Access + refresh JWTs persisted in AsyncStorage (`@keepers/access_token`, `@keepers/refresh_token`) plus in-memory access cache. No Keychain/Keystore/SecureStore usage found. |
| **Risk** | **Critical** — tokens readable on rooted devices, some backups, malware with storage access. Amplifies future location/emergency features. |
| **Recommended fix** | Introduce platform secure storage (e.g. Keychain/Keystore via an approved RN secure-storage library **after package approval**). Store refresh (and preferably access) tokens there. One-time migration: read AsyncStorage → write secure → delete plaintext keys. Keep `memoryAccessToken` pattern. |
| **Compatibility** | Existing sessions continue if migration runs on launch before API calls. Older app versions unaffected until update. |
| **Migration requirements** | **No DB migration.** Client-only storage migration on app start. |
| **Test cases** | Fresh login stores tokens only in secure storage; AsyncStorage keys absent; kill/relaunch session restores; logout clears secure + memory; failed migration does not brick login; 401 refresh still works. |

**Client decision:** Approve adding a secure-storage dependency (name/version TBD at implementation).

---

### 4.2 Admin authentication

| Field | Detail |
|-------|--------|
| **Affected files** | `keepers-admin-portal/frontend/lib/api.ts` (`keepers_admin_token`); `frontend/lib/auth.tsx` (`keepers_admin_user`, `hasAdminAccess`); `frontend/app/(admin)/layout.tsx` (client redirect); **no** `middleware.ts` |
| **Current behavior** | Access token in `localStorage`; user JSON cached; no refresh-token persistence; Bearer header; client-only route guard; CORS `credentials: true` but unused for cookies. |
| **Risk** | **High** — XSS ⇒ full admin session; no Next middleware defense-in-depth. |
| **Recommended fix (phased, no silent architecture swap)** | **P1.1a (allowed without architecture change):** harden CSP/headers, reduce persisted user blob, ensure logout clears all keys, short idle re-check `/auth/me`, document XSS threat model. **P1.1b (requires client approval):** HttpOnly Secure SameSite cookies + Next middleware + CSRF strategy; or BFF session. |
| **Compatibility** | 4.2a compatible with current mobile Bearer model. 4.2b may need CORS/cookie domain changes and separate admin session path. |
| **Migration** | 4.2a none. 4.2b requires coordinated frontend+API cookie auth — **out of silent scope**. |
| **Test cases** | 4.2a: unauthenticated `/dashboard` redirects; logout clears keys; revoked user cleared on `/me` fail. 4.2b (if approved): cookie not readable from JS; middleware blocks. |

**Client decision required before 4.2b.** Default P1.1 plan includes **4.2a only**.

---

### 4.3 Academy media authentication & HMAC

| Field | Detail |
|-------|--------|
| **Affected files** | `backend/src/services/academyService.js` (`signingSecret`, `signMedia`, `verifyMediaSignature`, `mediaUrl`, `openSignedAcademyAsset`); `backend/src/routes/academyRoutes.js` (`GET /media` **before** `authenticate`); `backend/__tests__/academyService.test.js`; `backend/src/config/env.js` (`REVALIDATE_SECRET`) |
| **Current behavior** | HMAC-SHA256 over `path:exp`, TTL 1h. `/media` public if signature valid. Secret fallback: `revalidateSecret` → `supabaseJwtSecret` → **`supabaseServiceRoleKey`** → **`'keepers-academy-dev-secret'`**. Path traversal blocked. |
| **Risk** | **High** — curriculum leak if URL leaked or weak/dev secret used; service-role reuse expands blast radius. |
| **Recommended fix** | 1) Require dedicated `ACADEMY_MEDIA_SIGNING_SECRET` (or fail closed if `REVALIDATE_SECRET` missing) — **remove hardcoded + service-role fallbacks**. 2) Prefer `authenticate` + approved member **or** signed cookie for media, while keeping short-lived HMAC for CDN-style URLs. 3) Audit logging of media fetch optional. |
| **Compatibility** | Mobile academy URLs must be regenerated after secret rotation; force app refresh of lesson payloads. |
| **Migration** | **No SQL.** Env var addition in `.env.example`; rotate secret in Render. |
| **Test cases** | Missing secret refuses sign in production; invalid/expired sig 403; `..` path rejected; authenticated curriculum still loads; old sig after rotation fails. |

---

### 4.4 Member directory PII exposure

| Field | Detail |
|-------|--------|
| **Affected files** | `backend/src/services/memberService.js` (`listMembers` SELECT + map includes `email`/`phone`; `directory` wrapper); `backend/src/routes/memberRoutes.js` `GET /directory` (`requireApprovedMember`); `GET /:id` also returns email/phone to approved members; mobile `mapMemberDetail` does not surface email/phone in UI but still receives payload |
| **Current behavior** | Any approved member can call directory/detail and receive **email and phone** for other members. Emergency contacts separately gated. Admin list legitimately needs email. |
| **Risk** | **High** — contradicts PDF §8 privacy intent for sensitive contact data; directory scraping. |
| **Recommended fix** | Split DTOs: **public directory DTO** omits `email`/`phone`; admin list keeps them behind `members.read`/`members.manage`. Optionally show phone only with explicit member consent flag (future). |
| **Compatibility** | Admin UI continues. Mobile unchanged visually. Any unofficial client relying on directory email breaks (acceptable). |
| **Migration** | **No SQL required** for omit-from-API. Optional later `show_phone_in_directory` column — **client decision**. |
| **Test cases** | Approved member directory JSON lacks email/phone; admin `/members` still has them; self `/auth/me` still has own contact fields; emergency rules unchanged. |

**Aligns with Vision §8 / §26 privacy — safe to implement in P1.1 after brief confirmation that directory should not expose email/phone.**

---

### 4.5 Upload validation & SVG handling

| Field | Detail |
|-------|--------|
| **Affected files** | `backend/src/routes/contentRoutes.js` (`ALLOWED_MIME` includes `image/svg+xml`; mimetype check only); chat upload path (no SVG; still no magic-byte sniff); multer `MAX_UPLOAD_BYTES` |
| **Current behavior** | Trusts client `mimetype`. SVG allowed on content upload. Chat tighter MIME + size caps. |
| **Risk** | **High/Medium** — MIME spoofing; SVG XSS if rendered as document/scriptable image in web admin. |
| **Recommended fix** | Remove `image/svg+xml` from content allowlist unless there is a verified need. Add magic-byte sniffing (approved library after package approval) for images/pdf. Keep chat restrictions. Serve images with safe `Content-Type` + CSP on admin. |
| **Compatibility** | Breaks intentional SVG sponsor logos if any — verify DB/storage for SVG usage before remove. |
| **Migration** | No SQL. Possibly re-upload replacements if SVGs exist. |
| **Test cases** | SVG upload rejected; JPEG with wrong extension still accepted if sniff OK; executable disguised as JPEG rejected; chat SVG rejected; size limits enforced. |

---

### 4.6 Signup / forgot-password / reset-password rate limits

| Field | Detail |
|-------|--------|
| **Affected files** | `backend/src/server.js` (login 30/15m; global API 300/min); `backend/src/routes/authRoutes.js` (signup/forgot/reset **no** dedicated limiter; deletion limiters exist) |
| **Current behavior** | Signup/forgot/reset only constrained by global 300/min. Refresh also unlimited beyond global. |
| **Risk** | **Medium** — email spam via forgot-password; signup abuse; reset token stuffing. |
| **Recommended fix** | Dedicated limiters e.g. signup 10/hour/IP; forgot-password 5/15m/IP (+ per-email soft limit); reset-password 10/15m/IP; refresh 30/15m/IP (tune with client). Uniform JSON error shape. |
| **Compatibility** | Legitimate users unaffected at normal rates. Shared NATs may hit IP limits — monitor. |
| **Migration** | None (code only). Optional Redis store for multi-instance later. |
| **Test cases** | Exceeding forgot limit returns 429; login limiter still 30/15m; deletion limiters unchanged; health unaffected. |

---

### 4.7 Staging, backups, recovery procedures

| Field | Detail |
|-------|--------|
| **Affected files / docs** | `keepers-admin-portal/docs/SETUP.md`, `FIREBASE_PUSH.md`; audit gap notes. **No** backup/PITR/staging runbook found. Hosting inferred: Vercel (admin), Render (API), Supabase (DB). |
| **Current behavior** | Production-oriented single environments implied; backups rely on undocumented platform defaults. |
| **Risk** | **High (ops)** — Vision §26 explicitly requires DB backups and dev/test/prod environments. |
| **Recommended fix (docs + process, not silent infra mutation)** | Author `docs/ops/ENVIRONMENTS_AND_BACKUP.md` describing: required three environments; Supabase backup/PITR checklist; Render/Vercel promotion; secret inventory; restore drill steps; RPO/RTO targets **to be filled by client**. Do **not** create cloud resources or change credentials in P1.1 without approval. |
| **Compatibility** | Documentation-only until infra approval. |
| **Migration** | None in app DB. |
| **Test cases** | Checklist completed; tabletop restore drill recorded; staging API URL documented for mobile `.env` profiles. |

---

## 5. P1.1 Implementation plan (approval-gated)

### 5.1 Goal

Satisfy Vision §26 security/privacy foundation items that are actionable **without** changing account retention, design themes, role taxonomy, or admin auth architecture (unless client explicitly approves 4.2b).

### 5.2 Workstreams

#### A. Source-code changes (proposed)

| ID | Work | Repos | Notes |
|----|------|-------|-------|
| A1 | Secure token storage + AsyncStorage migration | `keepers` | Needs package approval |
| A2 | Admin auth hardening 4.2a only | `keepers-admin-portal/frontend` | No cookie cutover |
| A3 | Academy HMAC secret fail-closed + optional auth on media | `backend` | Env + route/service |
| A4 | Directory/public member DTO omit email/phone | `backend` (+ mobile types if needed) | Confirm with client |
| A5 | Remove SVG (pending inventory) + MIME sniff | `backend` | Needs package approval for sniff lib |
| A6 | Auth rate limiters | `backend` | signup/forgot/reset/refresh |
| A7 | Tests for A3–A6; mobile tests for A1 | both | Expand `__tests__` |

#### B. Database changes

| ID | Work | Decision |
|----|------|----------|
| B1 | **None required for P1.1 core** | — |
| B2 | Optional consent column for directory phone | **Client decision — defer default** |

#### C. Infrastructure / ops (no execution without approval)

| ID | Work |
|----|------|
| C1 | Add `ACADEMY_MEDIA_SIGNING_SECRET` (or ensure strong `REVALIDATE_SECRET`) on API host |
| C2 | Document staging vs production projects (Supabase/Render/Vercel) |
| C3 | Confirm Supabase backup/PITR enabled; record restore drill |
| C4 | Rotate academy signing secret after deploy |
| C5 | **Do not** change production credentials in this stage’s coding phase without change ticket |

#### D. Client decisions before/during P1.1

| ID | Decision | Default if deferred |
|----|----------|---------------------|
| D-SEC-1 | Approve secure-storage library on mobile | Block A1 |
| D-SEC-2 | Admin cookie/middleware cutover (4.2b)? | **No — do 4.2a only** |
| D-SEC-3 | Confirm directory must hide email/phone from members | Recommended **Yes** |
| D-SEC-4 | Allow SVG uploads? | Recommended **No** |
| D-SEC-5 | Rate limit numeric targets | Use plan defaults |
| D-OPS-1 | Provide staging project access / backup confirmation | Docs remain checklist |
| D-PROD-1 | Role rename Trooper / assessment progression / theme / retention | **Out of P1.1** |

### 5.3 Suggested implementation order

1. A6 rate limits (low risk)  
2. A3 academy HMAC fail-closed  
3. A4 directory PII DTO split (after D-SEC-3)  
4. A5 upload hardening (after D-SEC-4 + package approval)  
5. A2 admin 4.2a  
6. A1 mobile secure storage (after D-SEC-1 + package approval)  
7. C1–C4 ops checklist documentation + client-executed infra  

### 5.4 Explicit non-goals for P1.1

- No Trooper/Ranger rename  
- No progression gate changes  
- No Guest/Partner account types  
- No theme/ credesign to cream or UI-board nav  
- No live location / Recovery / AI / Map features  
- No retention TTL / six-month inactivity job  
- No silent admin cookie authentication  
- No production secret rotation by the agent without approval  
- No package installs until approved  

### 5.5 P1.1 acceptance criteria (release gate)

1. **Mobile:** After upgrade path, access/refresh tokens are not present in AsyncStorage plaintext keys; session survives relaunch; logout clears secure storage.  
2. **Admin:** 4.2a hardening merged; still Bearer+localStorage unless 4.2b approved; unauthenticated admin routes redirect.  
3. **Academy:** Production process fails closed without strong signing secret; hardcoded/dev and service-role fallbacks removed; media not fetchable with forged weak sig.  
4. **Directory:** Approved-member directory/detail responses omit other members’ email/phone; admin list unchanged.  
5. **Uploads:** SVG rejected (if D-SEC-4=No); non-matching magic bytes rejected for covered types.  
6. **Rate limits:** Dedicated 429 behavior on signup/forgot/reset (and refresh) under abuse simulation.  
7. **Ops:** `ENVIRONMENTS_AND_BACKUP.md` exists with filled owner fields **or** explicit Unknowns listed for client; restore drill date recorded when access available.  
8. **Regression:** Login, trip join, chat send, academy lesson open, admin members list smoke-tested.  
9. **Vision alignment:** Changes support PDF §8 privacy and §26 secure auth/backups/testing — without altering §2 account taxonomy.

### 5.6 Test plan summary

| Layer | Cases |
|-------|-------|
| Backend unit | HMAC secret missing; sig verify; directory DTO fields; MIME/SVG; rate limiter helpers |
| Backend HTTP | `/academy/media`, `/members/directory`, `/content/media/upload`, auth flood |
| Mobile unit/integration | Token migration; secure read/write; logout |
| Admin | Logout clears storage; `/me` failure clears session |
| Manual | Academy lesson images; admin member email still visible |

### 5.7 Rollback

- Feature flags not required if changes are security fixes; keep previous API build on Render for quick revert.  
- Token storage migration should remain backward-compatible (read secure first, fallback read AsyncStorage once, then upgrade).  
- HMAC secret rotation: keep brief dual-verify window **only if** explicitly engineered; default single secret with coordinated mobile cache refresh.

---

## 6. Recommended decision package for client (before coding)

Please confirm:

1. **Proceed with P1.1 as scoped in §5** (security baseline only)?  
2. **D-SEC-2:** Cookie/middleware admin auth now, or later? (Plan default: later)  
3. **D-SEC-3:** Hide email/phone from member directory API? (Plan default: yes)  
4. **D-SEC-4:** Disallow SVG uploads? (Plan default: yes)  
5. **D-SEC-1:** Approve adding a mobile secure-storage package?  
6. Acknowledge **C1–C3, C6** (Trooper naming, assessments, account types, design) remain open and **out of P1.1**.  

---

## 7. Updates relative to Stage 1 audit

| Stage 1 item | Stage 2 update |
|--------------|----------------|
| Vision PDF missing | **Resolved** — PDF + UI board available |
| Coverage matrix module-level | **Replaced** with PDF-exact requirement matrix (§1) |
| Six-month inactivity conflict | **Demoted** — not in official PDF |
| Trooper terminology | **Confirmed** as official Vision language |
| Practical assessments vs trip counts | **Confirmed** conflict with PDF §12 |
| P1.1 recommendation | **Expanded** into executable plan with non-goals and acceptance criteria |
| UI concept | Official board is **dark**, 5-tab, Trooper-centric — supersedes older light `docs-trips` screenshots for Vision targeting |

---

*End of Stage 2 validation. No implementation performed. Awaiting approval.*
