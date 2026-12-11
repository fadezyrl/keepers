# P4 — Environment & Configuration

**Date:** 2026-12-11  
**API root:** `keepers-admin-portal/backend`  
**Mobile root:** `keepers`

Remote migrate and production deploy are **not** performed as part of P4 documentation.

---

## 1. Database (required)

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres connection for API + `npm run migrate` |

All P4 tables come from **`031_community_ecosystem.sql`**. Without this migration on the database pointed to by `DATABASE_URL`, P4 endpoints will fail at query time.

**Apply locally only** (example):

```bash
cd keepers-admin-portal/backend
# DATABASE_URL must point at YOUR local/dev database — not shared prod
npm run migrate
```

---

## 2. Payment provider (optional — marketplace checkout)

**File:** `backend/src/services/paymentProvider.js`

| Variable | Required? | Default | Effect |
|----------|-----------|---------|--------|
| `PAYMENT_PROVIDER` | No | `none` | Provider name recorded on `payment_intents` |
| `STRIPE_SECRET_KEY` | Only if `PAYMENT_PROVIDER=stripe` | unset | `isPaymentConfigured()` true only when both set |

**Behavior when unset:**

- `isPaymentConfigured()` → `false`  
- `createPaymentIntent` → `status: requires_configuration`, no charge, explicit user-facing message  
- Orders remain `pending_payment`

**Not in committed `.env.example` yet** — add locally when testing Stripe scaffold:

```env
# P4 Marketplace — optional until go-live
# PAYMENT_PROVIDER=none
# PAYMENT_PROVIDER=stripe
# STRIPE_SECRET_KEY=sk_test_...
```

Do **not** commit real keys. Mobile app does not need payment secrets.

---

## 3. Supabase & auth (unchanged)

`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, JWT verification — same as P1–P3. P4 permissions are rows in `permissions` / `role_permissions` from migration 031.

---

## 4. Firebase FCM (unchanged)

Passport/stamp notifications may fire via existing `createNotification` → FCM path. No new Firebase env keys for P4.

---

## 5. Redis (unchanged — not added for P4)

| Variable | P4 impact |
|----------|-----------|
| `REDIS_URL` | Optional; used by **chat presence** (`presenceStore.js`) only |

Community feed does **not** use Redis. Omitting `REDIS_URL` does not block P4 features.

---

## 6. CORS / admin

`CORS_ORIGINS` must include admin origin for moderation/rewards/marketplace pages.

---

## 7. Mobile configuration

Mobile uses existing API base URL from env / config (see `keepers/.env.example` and `MOBILE_API.md`). No new P4-specific mobile secrets.

Routes are stack-based — no deep-link config updates required for minimal QA, but production deep links for Community screens are **not** fully mapped in `notificationService.mapDeepLink`.

---

## 8. Academy media signing (unchanged)

`ACADEMY_MEDIA_SIGNING_SECRET` / `REVALIDATE_SECRET` — P4 academy certificates do not change signing rules.

---

## 9. Environment checklist (local dev)

- [ ] Postgres with migrations through **031** on dev DB  
- [ ] Approved test member with `community.read`, `marketplace.read`, etc. (default member role grant in 031)  
- [ ] Admin user with `community.moderate`, `rewards.manage`, `marketplace.manage`  
- [ ] `PAYMENT_PROVIDER` unset or `none` unless testing payment boundary  
- [ ] Firebase optional for push smoke tests  

---

## 10. Explicit non-actions

- **No** remote `npm run migrate` on client staging/production documented as executed.  
- **No** Vercel/Railway/env production rollouts claimed.  
- **No** Stripe dashboard or webhook URL configuration in repo.

---

*End of P4 environment & configuration.*