# P4 — Community Ecosystem Architecture

**Date:** 2026-12-11  
**Phase:** Vision 2030 — Phase 3 (Community Ecosystem)  
**Repos:** `keepers` (React Native), `keepers-admin-portal` (Express API + Next.js admin)

---

## 1. System context

```
┌─────────────────┐     HTTPS JSON      ┌──────────────────────────┐
│  Keepers Mobile │ ──────────────────► │  Express API (/api/*)    │
│  (4-tab + stack)│                     │  + Postgres (031 tables) │
└─────────────────┘                     │  + Supabase Auth         │
        │                               └───────────┬──────────────┘
        │                                           │
        │                                           ▼
        │                               ┌──────────────────────────┐
        └──────────────────────────────►│  Admin Portal (Next.js)  │
                                        │  Community Ecosystem CMS │
                                        └──────────────────────────┘
```

Existing subsystems **reused**, not replaced: Academy (025), progression (019/022), chat (009/013), gallery CMS, sponsors, P3 adventure routes, FCM notifications.

**Preserved:** 21-level driving progression with thresholds **`[3, 6, 15]`**; role codes **`marshall`** (Ranger) and **`pre_marshall`** (Pre-Ranger).

---

## 2. Module map

| Module | API prefix | Primary service | Mobile screens | Admin |
|--------|------------|-----------------|----------------|-------|
| Community feed | `/api/community` | `communityService` | `screens/community/*` | `community/page.tsx` |
| Adventure Passport | `/api/passport` | `passportService` | `AdventurePassportScreen` | `passport/page.tsx` |
| Rewards | `/api/rewards` | `rewardsService` | `RewardsHubScreen` | `rewards/page.tsx` |
| Marketplace | `/api/marketplace` | `marketplaceService` | `screens/marketplace/*` | `marketplace/page.tsx` |
| Academy (extend) | `/api/academy` | `academyService` + `academyAssessmentService` | `AcademyAssessmentScreen`, `AcademyCertificatesScreen` | `academy/page.tsx` (assessment summary) |
| Integrations | — | `communityIntegrationService` | — (hooks via trips/posts) | — |
| Payments | — | `paymentProvider` | Cart → order flow | — |

**Mount point:** `backend/src/routes/index.js` lines 55–58.

---

## 3. Data model (migration 031)

Additive tables (high level):

- **Social:** `community_posts`, `community_post_media`, `community_reactions`, `community_comments`, `community_bookmarks`, `member_follows`, `content_reports`  
- **Passport:** `passport_stamp_definitions`, `member_passport_stamps`, `passport_privacy`  
- **Academy:** `academy_assessments`, `academy_questions`, `academy_attempts`, `academy_certificates`  
- **Rewards:** `reward_definitions`, `loyalty_ledger`, `reward_redemptions`  
- **Marketplace:** `marketplace_categories`, `marketplace_listings`, `marketplace_cart_items`, `marketplace_orders`, `marketplace_order_items`, `payment_intents`

**Notification prefs:** columns `community`, `rewards`, `marketplace`, `academy` on `notification_preferences`.

---

## 4. API surface (representative)

### Community (`/api/community`)

| Method | Path | Permission |
|--------|------|------------|
| GET | `/feed` | `community.read` |
| POST | `/posts` | `community.post` |
| GET/PATCH/DELETE | `/posts/:id` | read/post |
| POST | `/posts/:id/reactions` | `community.read` |
| GET/POST | `/posts/:id/comments` | read/post |
| POST | `/posts/:id/bookmark` | `community.read` |
| POST/DELETE | `/follow/:userId` | `community.read` |
| GET | `/followers/:userId`, `/following/:userId` | `community.read` |
| POST | `/share/trip/:tripId` | `community.post` |
| POST | `/reports` | `community.read` |
| GET/POST | `/reports`, `/reports/:id/review` | `community.moderate` |

### Passport (`/api/passport`)

| Method | Path | Notes |
|--------|------|-------|
| GET | `/public/:token` | Unauthenticated share |
| GET | `/me`, `/members/:userId` | `passport.read` |
| GET | `/stamps/definitions` | Catalogue |
| POST | `/privacy` | Share settings |
| POST | `/stamps/issue` | `passport.manage` |

### Rewards (`/api/rewards`)

Ledger, catalogue CRUD (manage), redeem, redemption status (manage).

### Marketplace (`/api/marketplace`)

Categories, listings CRUD/moderate, cart, orders + embedded payment intent record.

### Academy extensions

`GET /manuals/:manualId/assessment`, `POST /assessments/:assessmentId/attempts`, `GET /certificates/me`, admin PUT assessment.

---

## 5. Integration flows

```mermaid
sequenceDiagram
  participant Trip as tripService
  participant Int as communityIntegrationService
  participant Pass as passportService
  participant Rew as rewardsService
  participant N as notificationService

  Trip->>Int: onTripAttendanceConfirmed(userId, tripId)
  Int->>Pass: tryIssueStamp (first_adventure, terrain...)
  Int->>Rew: earnPoints (idempotent key)
  Int->>N: createNotification (club / passport)
```

**Community post create** (`communityService.createPost`):

- Audit log  
- `community_contributor` stamp (idempotent)  
- Loyalty earn `community_post:{id}`  
- Optional reaction/comment notifications to author  

**Trip share:** `shareTripToFeed` — idempotent per author/trip `trip_share` post.

---

## 6. Mobile architecture

- **Navigation:** Stack routes registered in `RootNavigator.tsx` — does not add a 5th tab.  
- **API client:** `src/api/communityApi.ts` (community, passport, rewards, marketplace, academy assessment helpers).  
- **Entry points:** `SettingsScreen` links; `HomeScreen` chip to Community feed.  
- **Theme:** Existing dark/orange tokens.

---

## 7. Admin architecture

Sidebar group **Community Ecosystem** (`Sidebar.tsx`):

- Community → moderation queue  
- Passport → stamp definitions table + manual issue form  
- Rewards → catalogue create + redemption fulfillment  
- Marketplace → listing moderation + order list  

Uses shared `api` client, `useAdminQuery`, `DataTable`, `Drawer` patterns.

---

## 8. Payment architecture

```
MarketplaceCartScreen
    → createMarketplaceOrderRequest()
        → marketplaceService.createOrder (server totals)
            → paymentProvider.createPaymentIntent()
                → INSERT payment_intents
                → returns requires_configuration | (future: created/succeeded)
```

No mobile SDK for Stripe in repo. **No simulated success.**

---

## 9. Security architecture

- JWT auth → member profile + permissions loaded in middleware  
- Service-layer permission assertions on every mutation  
- RLS on selected tables (see security review)  
- PII gate on member profile reads  

---

## 10. Boundaries & non-goals (P4)

| In scope | Out of scope |
|----------|----------------|
| Feed, passport, rewards, marketplace browse/checkout record | Live payment capture |
| Academy quiz/cert extend | Full admin quiz UI builder |
| Post media URLs via API | Mobile image picker / transcoding workers |
| Follow graph API | Dedicated “Connections” tab |
| Sponsors strip | Marketplace duplicate |

---

## 11. Deployment note

Code is **local-repo complete** for core paths. Target environment must apply **`031`** before enabling P4 routes. **No production deploy claimed.**

---

*End of P4 architecture document.*