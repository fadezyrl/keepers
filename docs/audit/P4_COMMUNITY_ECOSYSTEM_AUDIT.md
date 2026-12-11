# P4 — Community Ecosystem Audit

**Date:** 2026-12-11  
**Repos:** `keepers` (mobile), `keepers-admin-portal` (API + admin)  
**Sources:** Vision 2030 PDF (Phase 3 Community Ecosystem), P2/P3 architecture & completion reports, live code  
**Mode:** Audit then implement (local only; no remote migrate/deploy)

---

## 0. Locked product rules

| Rule | Action |
|------|--------|
| 21-level progression, thresholds `[3, 6, 15]` | **Preserve** — no competing level system |
| Ranger / Pre-Ranger (codes `marshall` / `pre_marshall`) | **Preserve** |
| Dark `#121212` + orange `#FF6B00` | **Preserve** |
| P1/P2/P3 working features | **Preserve** |
| Peer email/phone never in directory | **Preserve**; tighten profile GET PII gap |
| Migration sequence | **031** depends on **030** existing as authored (not necessarily applied) |

---

## 1. Vision Phase 3 mapping

| Vision module | P4 module | Existing status |
|---------------|-----------|-----------------|
| Community feed + reactions/comments | Social feed | **Absent** |
| Member connections | Follow system | **Absent** (chat DM exists) |
| Digital Adventure Passport | Passport | **Absent** |
| Keepers Academy | Academy upgrade | **Partial** (manuals/lessons/progress; no quizzes/certs) |
| Rewards / points | Rewards & loyalty | **Partial** (promotion badges only; no points ledger) |
| Marketplace | Adventure marketplace | **Absent** (sponsors CMS ≠ marketplace) |
| Intelligent media | Media upgrade | **Partial** (admin gallery + trip media; no UGC albums) |

Private messaging → reuse existing chat. Do not duplicate.

---

## 2. Existing features (reusable)

| Area | Evidence | Reuse |
|------|----------|-------|
| Academy manuals/lessons/progress | `025_academy.sql`, `academyService`, Hub/Lesson screens, admin CMS | Extend — do not rebuild |
| Signed Academy media | HMAC in academyService | Keep |
| Gallery CMS + trip media | `gallery_items`, content upload, Gallery tab | Extend with community media refs |
| Progression + celebrations | `012`, `022`, `019`, celebrationService | Source of truth for levels/badges |
| Member directory (no PII in list) | `memberService.directory` | Reuse for discovery |
| Chat + blocks + reports | `009`, `013`, chat moderation | Pattern for community reports |
| FCM + prefs + deep links | `008`, notificationService | Extend notification types |
| Sponsors | CMS strip | Keep separate from marketplace |
| Upload validation + audit | `uploadValidation`, `writeAudit` | Mandatory for posts/media |
| Auth/RBAC/`ok`/`fail` | middleware + response.js | All P4 APIs |

---

## 3. Gaps / missing

1. Community posts, reactions, comments, bookmarks, follows  
2. Content reports + admin moderation queue for feed  
3. Adventure Passport aggregation + stamps (idempotent issuance)  
4. Academy quizzes, assessments, certificates, enrollment records  
5. Loyalty points ledger + reward catalogue + redemption  
6. Marketplace listings/cart/orders + payment provider boundary  
7. UGC media library / albums linked to posts & trips  
8. Profile peer PII exposure via `members.read` on detail GET  

---

## 4. Database plan

Additive migration **`031_community_ecosystem.sql`** (after `030`):

- Community: `community_posts`, `community_post_media`, `community_reactions`, `community_comments`, `community_bookmarks`, `member_follows`, `content_reports`  
- Passport: `passport_stamp_definitions`, `member_passport_stamps`, `passport_privacy`  
- Academy extend: `academy_assessments`, `academy_questions`, `academy_attempts`, `academy_certificates`  
- Rewards: `reward_definitions`, `loyalty_ledger`, `reward_redemptions`  
- Marketplace: `marketplace_categories`, `marketplace_listings`, `marketplace_cart_items`, `marketplace_orders`, `marketplace_order_items`, `payment_intents`  
- Permissions `community.*`, `passport.*`, `rewards.*`, `marketplace.*`  
- RLS defense-in-depth  

**Do not** alter `achievements` CHECK in a breaking way — progression badges stay in `019` tables; community/passport stamps are separate with optional cross-links.

---

## 5. API plan

Prefix: `/api/community/*`, `/api/passport/*`, `/api/rewards/*`, `/api/marketplace/*`  
Academy extensions under existing `/api/academy/*`.

---

## 6. Mobile UX plan

- Community stack screens (feed, composer, post detail) — entry from Discover/Profile; **no new tab** unless IA requires (Vision 5-tab not enforced; preserve 4-tab)  
- Passport screen from Progress/Profile  
- Academy: upgrade existing Hub/Lesson; add quiz/certificate flows  
- Rewards + Marketplace screens  
- Gallery: link community media; keep existing tab  

---

## 7. Admin plan

New sidebar group **Community Ecosystem**: Moderation, Passport stamps, Rewards, Marketplace (+ extend Academy CMS).

---

## 8. Security & privacy

- Server ACL on every mutation  
- Reaction uniqueness constraints  
- Idempotent stamp/reward issuance  
- Order totals server-side; no client price trust  
- Payment: abstraction only until provider credentials  
- Media: existing MIME validation; no private bucket exposure  
- Fix peer profile PII: require `members.manage` / admin for contact fields  

---

## 9. Dependencies

| Dependency | Status |
|------------|--------|
| Migration `030` file | Present (may be unapplied remotely) |
| Migration `031` | To author |
| Payment provider | **Blocked** — boundary only |
| Background image pipeline workers | Boundary + sync thumbnails where feasible |
| Staging DB | Not required for local code |

---

## 10. Implementation sequence

A Audit → B Feed foundations → C Passport → D Academy extend → E Rewards → F Marketplace → G Media → H Integrations/notifications → I QA/docs

**Adjustment:** Shared media references in posts implemented in Phase B; heavy processing deferred with documented boundary.

---

## 11. Audit verdict

| Question | Answer |
|----------|--------|
| Can P4 build on existing stack? | **Yes** |
| Duplicate Academy? | **No** — upgrade |
| Duplicate sponsors as marketplace? | **No** — new marketplace domain |
| Compete with progression? | **No** — separate stamps/loyalty |
| Start implementation? | **Yes** |

---

*End of P4 audit.*
