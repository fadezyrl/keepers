# P4 — Implementation Plan

**Date:** 2026-12-11  
**Based on:** `P4_COMMUNITY_ECOSYSTEM_AUDIT.md`  
**Repos:** `keepers` (mobile), `keepers-admin-portal` (API + admin)  
**Mode:** Local implementation only — no remote migrate or production deploy

---

## Locked product rules (unchanged)

| Rule | Status |
|------|--------|
| 21-level progression, thresholds **`[3, 6, 15]`** | **Preserved** — `progressionService` / `019` tables untouched |
| **Ranger / Pre-Ranger** (`marshall` / `pre_marshall`) | **Preserved** — no Trooper rename in schema or UI |
| Dark `#121212` + orange `#FF6B00` | **Preserved** on new P4 mobile screens |
| P1/P2/P3 features | **Preserved** — additive routes only |
| Peer email/phone in directory | **Preserved** — list omits PII; profile GET gated (see security doc) |
| 4-tab mobile IA | **Preserved** — Community Ecosystem via stack + Settings/Home entry |

---

## Migration sequence

1. `029_foundation_extensions.sql` (P2)  
2. `030_adventure_intelligence.sql` (P3)  
3. **`031_community_ecosystem.sql` (P4)** — additive, authored in repo  

**Remote apply:** **forbidden** without staging approval. **Local:** run `npm run migrate` in `keepers-admin-portal/backend` against a dev database only.

---

## Architecture decisions (as built)

1. API mounts under `/api/community`, `/api/passport`, `/api/rewards`, `/api/marketplace`; Academy extensions remain `/api/academy`.  
2. Passport stamps + loyalty ledger are **additive**; progression badges stay in `019` — not replaced.  
3. Follow system is new; chat/DM remains the messaging channel.  
4. Marketplace is distinct from Sponsors CMS (`content` routes).  
5. Payments: `paymentProvider.js` + `payment_intents`; **`requires_configuration`** when unconfigured — no fake charges.  
6. Peer PII: `canViewMemberContactPii` excludes `members.read` (admin/manage only).  
7. Feed pagination: cursor `published_at|id` on `idx_community_posts_feed` — **no Redis** added for P4.

---

## Phase checklist (code-verified)

| Phase | Scope | Progress | Evidence |
|-------|--------|----------|----------|
| **A** | Audit + plan | **[x] Done** | `P4_COMMUNITY_ECOSYSTEM_AUDIT.md`, this file |
| **B** | Migration 031 + community feed | **[x] Done locally** | `031_community_ecosystem.sql`; `communityService.js`, `communityRoutes.js`; mobile `src/screens/community/*`; admin `community/page.tsx` |
| **C** | Adventure Passport | **[x] Done locally** | `passportService.js`, `passportRoutes.js`; `AdventurePassportScreen.tsx`; admin `passport/page.tsx` |
| **D** | Academy quizzes / certificates | **[~] Partial** | `academyAssessmentService.js`, assessment routes; mobile `AcademyAssessmentScreen`, `AcademyCertificatesScreen`; admin academy page loads assessment **summary** only (full question CMS via API) |
| **E** | Rewards ledger / redemption | **[x] Done locally** | `rewardsService.js`, `rewardsRoutes.js`; `RewardsHubScreen.tsx`; admin `rewards/page.tsx` |
| **F** | Marketplace + payment boundary | **[~] Partial** | `marketplaceService.js`, `marketplaceRoutes.js`, `paymentProvider.js`; mobile browse/cart/orders; **no** mobile seller listing UI; live payment **blocked** |
| **G** | Media extensions | **[~] Partial** | `community_post_media` + insert on create; composer accepts **text + optional tripId** only (no image picker); no separate UGC album domain |
| **H** | Cross-links + notifications | **[~] Partial** | `communityIntegrationService.js` + `tripService` attendance hook; stamps/points on post & trip; some FCM via `club` type; migration adds `notification_preferences.community|rewards|marketplace|academy` — **not yet wired** in `notificationService.PREF_MAP` |
| **I** | Tests / builds / docs | **[x] Local verified** | Backend 204/204; admin 22/22 + production build; mobile P4 smoke pass; `appIdentity` 1.0.0 vs 1.0.4 preserved; docs under `docs/audit|architecture|ops` |

### Phase B detail (foundations)

- **Mounted:** `backend/src/routes/index.js` → `/community`, `/passport`, `/rewards`, `/marketplace`.  
- **Community API:** feed (cursor), posts CRUD, reactions, comments, bookmarks, follow/unfollow, followers/following, reports + moderation, trip share endpoint.  
- **Permissions:** seeded in 031 (`community.*`, `passport.*`, `rewards.*`, `marketplace.*`).

### Phase H gaps (explicit)

- Mobile **trip share to feed** API not called from trip UI (endpoint exists: `POST /community/share/trip/:tripId`).  
- New notification preference columns not read for push gating.  
- Deep links for Community/Passport/Marketplace screens not extended in `mapDeepLink`.

---

## External blockers

| Item | Handling |
|------|----------|
| **Payment credentials** (`PAYMENT_PROVIDER`, `STRIPE_SECRET_KEY`) | Abstraction returns `requires_configuration`; orders stay `pending_payment` |
| **Remote migration 031** | SQL authored only; API will 500 on P4 tables until applied on target DB |
| **Staging DB identity** | Client must confirm target before `npm run migrate` |
| **Background media workers** | Thumb URLs accepted on API; no transcoding pipeline |
| **Full test suite registration** | **Done** — `communityEcosystem.test.js` + `p4CommunityAdminNav.test.mjs` in default scripts |

---

## Next session (if continuing)

1. Apply `031` on approved staging only.  
2. Enrich mobile composer with secure multi-image upload (reuse gallery validation).  
3. Wire marketplace seller create-listing UX when seller onboarding is approved.  
4. Configure payment provider before claiming paid checkout.  
5. Wire new `notification_preferences` columns into `notificationService.PREF_MAP`.  
6. Optional Android `assembleDebug` when disk headroom allows.

---

## Implementation sequence (reference)

A Audit → B Feed foundations → C Passport → D Academy extend → E Rewards → F Marketplace → G Media → H Integrations/notifications → I QA/docs

**Status:** A–I delivered locally at ≈**82%**; G–H remain partial; payments and remote migrate blocked externally.

---

*End of P4 implementation plan.*