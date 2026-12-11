# P4 — Security & Privacy Review

**Date:** 2026-12-11  
**Scope:** Community Ecosystem (migration `031`, API, mobile, admin)

Locked identity rules: **Ranger / Pre-Ranger** roles and **`[3, 6, 15]`** progression are unchanged; this review does not alter them.

---

## 1. Authentication & authorization

| Control | Implementation |
|---------|----------------|
| All P4 member routes | `authenticate` + `requireApprovedMember` (passport public token route excepted) |
| Permission gates | `community.read|post|moderate`, `passport.read|manage`, `rewards.read|manage`, `marketplace.read|sell|manage` seeded in `031` |
| Mutations | Service-layer `assertPermission` + route `requirePermission` |
| Moderation / admin ops | `community.moderate`, `passport.manage`, `rewards.manage`, `marketplace.manage` limited to `admin` / `super_admin` in migration grants |

**Ownership:** Post/comment delete and update require author **or** `community.moderate`. Listing mutations require seller or `marketplace.manage`. Ledger/redemption admin actions require `rewards.manage`.

---

## 2. PII gate change (P4)

**File:** `keepers-admin-portal/backend/src/services/memberService.js` — `canViewMemberContactPii`

| Viewer | Email / phone on profile GET |
|--------|------------------------------|
| Self | Yes |
| Peer with `members.read` | **No** (P4 tightening) |
| `members.manage` or `dashboard.read` | Yes |

Directory list continues to omit peer contact fields. Regression covered by `memberDirectoryPrivacy.test.js` and static contract in `communityEcosystem.test.js` (peers must not regain PII via `members.read`).

---

## 3. Community content safety

- **Reports:** `content_reports` with admin review; optional hide post on `action_taken`.  
- **Rate limits:** Community post/create/report limited (`express-rate-limit` on `communityRoutes.js`).  
- **Audit:** `writeAudit` on post create/update/delete and report actions.  
- **Reactions:** `UNIQUE (post_id, user_id, reaction)` prevents duplicate inflations at DB level.

Peer messaging remains in chat module — not duplicated in feed.

---

## 4. Passport & progression separation

- Passport stamps live in `passport_stamp_definitions` / `member_passport_stamps` — **not** `019` achievement CHECK tables.  
- Idempotent issuance: `UNIQUE (user_id, stamp_definition_id, source_type, source_id)`.  
- Public passport: token route `GET /passport/public/:token` — ensure tokens are unguessable (`share_token`); revocable via `passport_privacy`.

---

## 5. Rewards integrity

- `loyalty_ledger` append-only style with `balance_after` computed in service transactions.  
- Idempotency: `UNIQUE (user_id, idempotency_key)` on earn paths (trip attendance, community post).  
- Redemption uses `withTransaction` to deduct points and create redemption row.

---

## 6. Marketplace & payment boundary

**File:** `paymentProvider.js`

| Principle | Behavior |
|-----------|----------|
| No fake payments | Unconfigured provider → `status: requires_configuration`, `providerRef: null`, explicit message |
| No client price trust | `marketplaceService.createOrder` recomputes line totals from DB listing prices + inventory |
| Webhooks | `verifyWebhook` returns `ok: false` until provider credentials and signature verification exist |
| Configured but incomplete | `createPaymentIntent` throws — prevents silent success |

Orders may remain `pending_payment` until a real provider integration and webhook handler are implemented.

**Inventory:** Stock decremented at order creation — operational risk if payment never completes; document for finance/ops.

---

## 7. Media & uploads

- Community media rows store URLs (`community_post_media`); mobile composer uploads via existing `/content/media/upload` + `validateUploadBuffer` (MIME sniff) into **user-scoped** `gallery/{userId}/…` paths.  
- Closure pass: approved members with `community.post` or `marketplace.sell` may upload to `gallery` only; CMS buckets still require `media.manage` / `trips.create`.  
- API still accepts `media[]` URL arrays on post create — clients should only attach URLs they uploaded; ownership path prefix is `userId/`.

---

## 8. Row Level Security (migration 031)

RLS **enabled** on:

- `community_posts`, `community_reactions`, `community_comments`, `community_bookmarks`, `member_follows`  
- `member_passport_stamps`, `loyalty_ledger`  
- `marketplace_listings`, `marketplace_orders`

**Policies authored:**

| Policy | Rule |
|--------|------|
| `community_posts_published_select` | Authenticated may SELECT published, non-deleted posts |
| `loyalty_ledger_own_select` | Authenticated may SELECT own ledger rows (`user_id = auth.uid()`) |
| `marketplace_listings_published_select` | Authenticated may SELECT published listings |

**Note:** Express API uses service role / pool connection patterns from prior phases; RLS is **defense-in-depth** for direct Supabase client access, not the sole ACL. Application-layer checks remain mandatory.

`content_reports`, `payment_intents`, and several other P4 tables have RLS **not** enabled in 031 — rely on API permissions.

---

## 9. Notifications & privacy

Migration adds `notification_preferences.community`, `.rewards`, `.marketplace`, `.academy` (default TRUE).

**Closure pass:** `PREF_MAP` maps `community|rewards|marketplace|academy|passport`; `memberService` persists columns; `/auth/me` returns them; mobile Notification Preferences toggles them; push is skipped when opted out (in-app row still stored). Covered by `p4NotificationPrefs.test.js`.

**Note:** Preference UPDATE requires `031` columns on the target database.

---

## 10. What we did not claim

- Production hardening review of Stripe/webhook endpoints (not implemented).  
- GDPR export/delete extensions for new tables (account deletion flows may need follow-up to purge marketplace orders / posts).  
- Penetration test or formal threat model.

---

## Recommendations before staging

1. Apply `031` on staging only after backup.  
2. Add `communityEcosystem.test.js` to CI; keep PII tests green.  
3. Wire notification prefs before marketing community pushes.  
4. Complete payment adapter + webhook idempotency before enabling `marketplace.read` checkout in production.  
5. Review account deletion cascade for new FK tables.

---

*End of P4 security & privacy review.*