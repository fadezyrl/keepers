# P4 — Migration 031 & Rollback

**File:** `keepers-admin-portal/backend/migrations/031_community_ecosystem.sql`  
**Apply remotely:** **Do not** without client-confirmed staging/production approval.

---

## Prerequisites

Apply in order on the target database:

1. `029_foundation_extensions.sql` (P2)  
2. `030_adventure_intelligence.sql` (P3)  
3. **`031_community_ecosystem.sql` (P4)**

Migration header states dependency on prior schema including `019` achievements, `025` academy, `030` P3.

---

## Apply (authorized environments only)

```bash
cd keepers-admin-portal/backend
# DATABASE_URL must point at the intended database
npm run migrate
```

Verify `schema_migrations` (or your migrate script’s history table) contains `031_community_ecosystem.sql`.

**Local-only:** For developer machines, same command against a local Postgres instance — never assume shared prod credentials from docs.

---

## What 031 adds

### Permissions

Inserts `community.*`, `passport.*`, `rewards.*`, `marketplace.*` and grants:

- Members (`member`, `pre_marshall`, `marshall`): read/post passport/rewards/marketplace read+sell as defined  
- `admin` / `super_admin`: moderate + manage permissions  

### Tables

- Community feed + social graph + reports  
- Passport stamps + privacy  
- Academy assessments, questions, attempts, certificates  
- Rewards catalogue, ledger, redemptions  
- Marketplace categories (seed), listings, cart, orders, order items, payment intents  

### Indexes (performance)

Including `idx_community_posts_feed`, `idx_loyalty_ledger_user`, `idx_marketplace_listings_published`, etc.

### Notification preferences

```sql
ALTER TABLE notification_preferences
  ADD COLUMN IF NOT EXISTS community, rewards, marketplace, academy BOOLEAN DEFAULT TRUE;
```

### RLS

Enables RLS on selected tables; policies for published posts, own ledger, published listings (see `P4_SECURITY_AND_PRIVACY_REVIEW.md`).

### Seed data

- `passport_stamp_definitions` (e.g. `first_adventure`, `community_contributor`)  
- `marketplace_categories` (jeep accessories, camping, …)

---

## Idempotency

Uses `CREATE TABLE IF NOT EXISTS`, `ON CONFLICT DO NOTHING` for permissions/seeds — safe to re-run for additive objects where supported.

---

## Rollback (manual, destructive)

**Source:** footer comments in `031_community_ecosystem.sql` (lines 466–475).

Only with explicit data-retention approval and backup:

1. **Drop RLS policies** created in 031 (e.g. `community_posts_published_select`, `loyalty_ledger_own_select`, `marketplace_listings_published_select`).

2. **Drop tables** (child → parent), for example:

```sql
-- Order matters — use CASCADE cautiously in production
DROP TABLE IF EXISTS public.payment_intents CASCADE;
DROP TABLE IF EXISTS public.marketplace_order_items CASCADE;
DROP TABLE IF EXISTS public.marketplace_orders CASCADE;
DROP TABLE IF EXISTS public.marketplace_cart_items CASCADE;
DROP TABLE IF EXISTS public.marketplace_listings CASCADE;
DROP TABLE IF EXISTS public.marketplace_categories CASCADE;
DROP TABLE IF EXISTS public.reward_redemptions CASCADE;
DROP TABLE IF EXISTS public.loyalty_ledger CASCADE;
DROP TABLE IF EXISTS public.reward_definitions CASCADE;
DROP TABLE IF EXISTS public.academy_certificates CASCADE;
DROP TABLE IF EXISTS public.academy_attempts CASCADE;
DROP TABLE IF EXISTS public.academy_questions CASCADE;
DROP TABLE IF EXISTS public.academy_assessments CASCADE;
DROP TABLE IF EXISTS public.passport_privacy CASCADE;
DROP TABLE IF EXISTS public.member_passport_stamps CASCADE;
DROP TABLE IF EXISTS public.passport_stamp_definitions CASCADE;
DROP TABLE IF EXISTS public.content_reports CASCADE;
DROP TABLE IF EXISTS public.member_follows CASCADE;
DROP TABLE IF EXISTS public.community_bookmarks CASCADE;
DROP TABLE IF EXISTS public.community_comments CASCADE;
DROP TABLE IF EXISTS public.community_reactions CASCADE;
DROP TABLE IF EXISTS public.community_post_media CASCADE;
DROP TABLE IF EXISTS public.community_posts CASCADE;
```

3. **Remove permissions:**

```sql
DELETE FROM public.role_permissions
WHERE permission_id IN (
  SELECT id FROM public.permissions
  WHERE code LIKE 'community.%'
     OR code LIKE 'passport.%'
     OR code LIKE 'rewards.%'
     OR code LIKE 'marketplace.%'
);
DELETE FROM public.permissions
WHERE code LIKE 'community.%'
   OR code LIKE 'passport.%'
   OR code LIKE 'rewards.%'
   OR code LIKE 'marketplace.%';
```

4. **Notification columns:**

```sql
ALTER TABLE public.notification_preferences
  DROP COLUMN IF EXISTS community,
  DROP COLUMN IF EXISTS rewards,
  DROP COLUMN IF EXISTS marketplace,
  DROP COLUMN IF EXISTS academy;
```

5. **Migration history:** Remove `031_community_ecosystem.sql` row from migrate history **only** if your ops policy allows — coordinate with DBA.

---

## Rollback risks

- **Data loss** for all community posts, orders, ledger entries, certificates.  
- **FK references** from running API versions expecting 031 will crash — deploy API rollback **before** or **with** DB rollback.  
- **Do not** drop P2/P3 tables or alter **`019` progression** / Ranger role tables.

---

## Post-rollback verification

- P4 API routes should be disabled or reverted in `index.js` if schema removed.  
- Confirm `permissions` no longer lists P4 codes.  
- Mobile app will show errors on Community screens if API rolled back without app rollback.

---

*End of P4 migration & rollback.*