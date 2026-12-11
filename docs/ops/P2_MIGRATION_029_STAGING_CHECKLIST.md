# Migration 029 — Staging Execution Checklist

**Migration file:** `keepers-admin-portal/backend/migrations/029_foundation_extensions.sql`  
**Production apply:** **FORBIDDEN** without explicit client approval  
**Staging stack setup:** `docs/ops/STAGING_ENVIRONMENT_ESTABLISHMENT.md`  
**Smoke after migrate:** `docs/ops/STAGING_SMOKE_AND_CONCURRENCY.md`  
**Last preflight:** 2026-12-10T19:17:14.993Z — **STOP** (staging not identified)  
**Establishment prep:** 2026-12-11 — templates + docs only; **migrate still not run**

---

## Gate — do not proceed until all true

- [ ] Staging API / Admin / Supabase ref filled in `ENVIRONMENTS_AND_BACKUP.md` §1.1  
- [ ] Written: “This DATABASE_URL is **staging**, not production.”  
- [ ] Staging `DATABASE_URL` is distinct from production (different project/host)  
- [ ] Staging snapshot / PITR timestamp recorded  
- [ ] Explicit approval to run `npm run migrate` on staging only  
- [ ] Baseline migrations present on staging (001…028 or equivalent schema)  

**Current status:** Gate **FAILED** (staging resources not client-confirmed). Migration **not executed**.

---

## Historical STOP evidence (preflight)

| Signal | Observation |
|--------|-------------|
| Staging URLs in ops doc | Blank |
| `DATABASE_URL` host | `aws-1-ap-southeast-2.pooler.supabase.com` (no staging hint) |
| Mobile / Admin API | `keepers-admin-portal.onrender.com` (inferred production) |
| Admin redirects | `keepers-admin-portal.vercel.app` (inferred production) |

---

## Compatibility notes (SQL review)

| Item | Assessment |
|------|------------|
| `ADD COLUMN IF NOT EXISTS` | Idempotent |
| Constraint DO blocks | Idempotent CHECKs |
| Primary vehicle unique index | Cleanup CTE first |
| Membership number backfill | After max existing `K-####` |
| Permissions seed | `ON CONFLICT DO NOTHING` |
| Vehicles RLS | Own SELECT for `authenticated` |
| Destructive DDL | None |

---

## Apply (staging only, after gate pass)

```powershell
cd D:\Mobie-Apps\keepers-admin-portal\backend

# 1) Export / load CONFIRMED STAGING DATABASE_URL only (never production .env).
# 2) Record current migration state (prints ids only — no connection string):
node -e "require('dotenv').config({path:'.env.staging'}); const {Client}=require('pg'); (async()=>{const c=new Client({connectionString:process.env.DATABASE_URL||process.env.database_url,ssl:{rejectUnauthorized:false}}); await c.connect(); const r=await c.query('select id, applied_at from schema_migrations order by applied_at'); console.log(r.rows.map(x=>x.id).join(', ')); await c.end();})().catch(e=>{console.error(e.message); process.exit(1);})"

# 3) Apply once (applies any pending files in order — ensure this is staging):
# Prefer: $env:DATABASE_URL = '<staging>'; npm run migrate
# Or copy staging env into a temporary process env — do not overwrite production secrets file permanently.
npm run migrate

# 4) Confirm 029_foundation_extensions is listed
```

---

## Post-apply verification SQL (staging)

```sql
SELECT id, applied_at FROM public.schema_migrations WHERE id LIKE '029%';

SELECT column_name FROM information_schema.columns
WHERE table_schema='public' AND table_name='vehicles'
  AND column_name IN ('color','notes','drive_type','tire_size','recovery_gear','modifications');

SELECT column_name FROM information_schema.columns
WHERE table_schema='public' AND table_name='trip_registrations'
  AND column_name IN ('vehicle_id','passengers_count','camping_mode','safety_accepted_at');

SELECT column_name FROM information_schema.columns
WHERE table_schema='public' AND table_name='sponsors'
  AND column_name IN ('description','placement');

SELECT indexname FROM pg_indexes WHERE indexname IN (
  'idx_vehicles_one_primary_per_user',
  'idx_trip_registrations_vehicle',
  'idx_member_profiles_membership_number'
);

SELECT polname FROM pg_policy WHERE polrelid = 'public.vehicles'::regclass;
```

---

## Rollback (staging)

1. **Preferred:** restore staging database from snapshot taken before migrate.  
2. **Manual:** follow rollback comments at end of `029_foundation_extensions.sql` (DROP POLICY / INDEX / COLUMN).  
3. Do not apply rollback SQL to production.

---

## After successful migrate

1. Staging health-check  
2. Smoke A–H + concurrency (`STAGING_SMOKE_AND_CONCURRENCY.md`)  
3. Attach evidence to `P2_CLOSURE_REPORT.md`  
4. Only then reconsider Foundation staging GO / Adventure Intelligence gate
