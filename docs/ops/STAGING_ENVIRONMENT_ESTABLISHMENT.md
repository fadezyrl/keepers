# Staging Environment Establishment — Keepers Adventures

**Status:** Local documentation + configuration templates only.  
**Date prepared:** 2026-12-11  
**Cloud create/modify:** **Not performed** (requires explicit client approval)  
**Migrations:** **Not run**  
**Production config:** **Unchanged**

Related:
- `docs/ops/ENVIRONMENTS_AND_BACKUP.md`
- `docs/ops/P2_MIGRATION_029_STAGING_CHECKLIST.md`
- `docs/ops/STAGING_SMOKE_AND_CONCURRENCY.md`
- `docs/audit/P2_CLOSURE_REPORT.md`

---

## 1. Why this is required

P2 staging activation **stopped** because no target could be positively identified as staging. Local `DATABASE_URL` and mobile/admin API hosts match **inferred production**. Migration `029` must not run until a **genuinely separate** staging stack exists and is client-confirmed.

---

## 2. Existing production endpoints (identified)

| Surface | Inferred production host | Where configured today |
|---------|--------------------------|------------------------|
| Express API | `https://keepers-admin-portal.onrender.com` | Mobile `.env` / `.env.example`; `src/config/api.ts` **fallback**; Admin `NEXT_PUBLIC_API_URL` (local `.env`) |
| Admin portal | `https://keepers-admin-portal.vercel.app` | Backend redirect defaults (`MOBILE_RESET_REDIRECT_URL`, `ACCOUNT_DELETION_REDIRECT_URL`); privacy/support comments; mobile `src/config/linking.ts` |
| Database / Auth / Storage | Supabase (pooler host without `staging` name hint on this machine) | Backend `DATABASE_URL`, `SUPABASE_*` |
| Push | Firebase project id `keepers-68d3e` (from examples) | Backend Firebase env; mobile Firebase config |

### Code / config pointers at production API (do not change for production)

| Location | What points where |
|----------|-------------------|
| `keepers/.env` (gitignored) | `API_BASE_URL=…onrender.com/api` |
| `keepers/.env.example` | Documents production Render URL |
| `keepers/src/config/api.ts` | Hardcoded fallback → production Render `/api` |
| `keepers/src/config/linking.ts` | Password-reset bridge → production Vercel |
| `keepers-admin-portal/frontend/.env` (gitignored) | `NEXT_PUBLIC_API_URL` → production Render `/api` |
| `keepers-admin-portal/frontend/.env.example` | Localhost default (safe for local) |
| `keepers-admin-portal/backend/.env` (gitignored) | `DATABASE_URL` + Supabase + revalidate toward production admin |
| `keepers-admin-portal/backend/.env.example` | Documents production Vercel redirect URLs |
| `backend/src/config/env.js` | Default account-deletion URL → production Vercel |
| `backend/src/services/authService.js` | Default mobile-reset URL → production Vercel |

**Rule:** Do **not** retarget production mobile store builds or production Admin/Vercel at staging. Staging uses **separate** services + local/debug staging profiles only.

---

## 3. Required separate staging resources (client must create/approve)

Do **not** create these without written client approval. Recommended naming includes `staging` or `stg`.

| # | Resource | Purpose | Separation rule |
|---|----------|---------|-----------------|
| 1 | **Supabase staging project** | Staging Postgres, Auth, Storage buckets | Distinct project ref from production; separate `DATABASE_URL` and keys |
| 2 | **Render staging API service** | Staging Express host | Distinct service + URL from `keepers-admin-portal.onrender.com` |
| 3 | **Vercel staging Admin** | Staging Next.js admin (Preview project or `staging` alias) | Distinct URL from `keepers-admin-portal.vercel.app` |
| 4 | **Staging env vars** | All secrets/URLs for staging only | Never copy production secret **values**; generate new staging secrets |
| 5 | **Staging test accounts** | Disposable members + one admin | No production member PII required |
| 6 | **(Preferred) Staging Firebase project** | Push isolation | If shared FCM temporarily, document risk |

### Staging Storage buckets

Mirror production bucket names inside the **staging** Supabase project only (`avatars`, `vehicles`, `trips`, `gallery`, `sponsors`, `documents`, `chat`). Do not write staging uploads into production buckets.

### Schema bootstrap (staging DB)

After staging Supabase exists, apply migrations **1…028** (or restore a sanitized dump of production schema+seed) **before** `029`. Prefer `npm run migrate` against staging `DATABASE_URL` only, after identity confirmation.

---

## 4. Environment variable templates (repo)

| Template | Path |
|----------|------|
| Mobile staging | `keepers/.env.staging.example` |
| Backend staging | `keepers-admin-portal/backend/.env.staging.example` |
| Admin staging | `keepers-admin-portal/frontend/.env.staging.example` |

Local filled copies (`.env.staging`) must stay **gitignored**. Production `.env` files must **not** be overwritten by staging values for day-to-day production work.

### Secret separation checklist

| Secret / URL | Production | Staging |
|--------------|------------|---------|
| `DATABASE_URL` | Prod pooler | **Different** staging pooler |
| `SUPABASE_URL` / keys | Prod project | **Different** staging project |
| `REVALIDATE_SECRET` | Prod | **New** staging value |
| `ACADEMY_MEDIA_SIGNING_SECRET` | Prod | **New** staging value (or unset + staging revalidate) |
| `NEXT_PUBLIC_API_URL` | Prod Render | Staging Render |
| `API_BASE_URL` (mobile) | Prod Render | Staging Render (debug profile only) |
| `CORS_ORIGINS` | Prod admin origin | Staging admin origin (+ localhost for engineers) |
| Redirect URLs | Prod Vercel | Staging Vercel (also allow-listed in **staging** Supabase Auth) |

---

## 5. Staging Android build (without changing production)

Mobile uses `react-native-dotenv` with `babel.config.js` → `path: '.env'`. Store/production configuration must keep pointing at production.

**Safe procedure (local machine only):**

1. Keep production values in gitignored `keepers/.env` (unchanged for release builds).  
2. Copy `keepers/.env.staging.example` → `keepers/.env.staging` and set client-confirmed staging `API_BASE_URL`.  
3. For a **staging debug** session only:
   ```powershell
   cd D:\Mobie-Apps\keepers
   Copy-Item .env .env.production.local.bak -Force   # backup current local prod/dev .env
   Copy-Item .env.staging .env -Force
   npx react-native start --reset-cache
   # separate terminal:
   cd android
   .\gradlew.bat assembleDebug -PreactNativeArchitectures=arm64-v8a
   ```
4. Install the debug APK on a test device. Confirm Settings/About or network traffic hits the **staging** host.  
5. Restore production/local `.env`:
   ```powershell
   Copy-Item .env.production.local.bak .env -Force
   Remove-Item .env.production.local.bak
   npx react-native start --reset-cache
   ```

**Do not:**
- Commit staging URL into `src/config/api.ts` fallback  
- Change production Render/Vercel env to staging  
- Ship a Play Store build with staging `API_BASE_URL`

**Optional later improvement (client decision):** dual env via babel `envName` or product flavors — not required for first staging smoke.

---

## 6. Staging Admin deploy procedure (after client approval)

1. Create Vercel project or environment named with `staging`.  
2. Set `NEXT_PUBLIC_API_URL` = staging API `/api`.  
3. Set server-only `REVALIDATE_SECRET` = staging value (match backend).  
4. Deploy; confirm Admin URL is **not** the production Vercel host.  
5. Login with staging admin only.

---

## 7. Staging API deploy procedure (after client approval)

1. Create Render Web Service named e.g. `keepers-api-staging`.  
2. Paste variables from `backend/.env.staging.example` (real staging values in Render UI only).  
3. Deploy same git commit intended for P2 smoke.  
4. Run health-check (§8).  
5. Do **not** change the production Render service env.

---

## 8. Staging health-check procedure

Against **staging API host only**:

```http
GET https://YOUR-STAGING-API-HOST/api/health
```

Expect JSON shaped like:

- `data.status` = `"ok"`
- `data.academyMediaSigningConfigured` = boolean (no secret values)
- `data.firebaseReady` = boolean

Also verify:

1. Response host is the staging hostname (not `keepers-admin-portal.onrender.com` unless that host is later proven to be staging — currently treated as production).  
2. Staging Admin login succeeds against staging API.  
3. Staging Supabase Auth accepts a disposable staging user.  
4. Optional: create a tiny storage object in a **staging** bucket only.

Record: timestamp, staging API URL, HTTP status, `academyMediaSigningConfigured`, deploy commit SHA.

---

## 9. Migration 029 — execute & rollback (staging only)

Full checklist: `docs/ops/P2_MIGRATION_029_STAGING_CHECKLIST.md`.

**Authorize migrate only when all are true:**

1. Staging URLs filled in `ENVIRONMENTS_AND_BACKUP.md` §1.  
2. Written: “This DATABASE_URL is staging, not production.”  
3. Staging snapshot / PITR timestamp recorded.  
4. Health-check passed on staging API (or migrate-before-redeploy order agreed).  
5. Explicit approval to run `npm run migrate` on staging.

**Apply (staging):**

```powershell
cd D:\Mobie-Apps\keepers-admin-portal\backend
# Load STAGING DATABASE_URL only (e.g. temporary .env.staging → env, never production .env)
npm run migrate
```

**Verify:** `schema_migrations` includes `029_foundation_extensions` + post-apply SQL in the checklist.

**Rollback (prefer restore):** restore staging DB from snapshot. Manual DROP COLUMN path is in SQL comments — use only if no data retention concern on staging.

---

## 10. Smoke + concurrency

See `docs/ops/STAGING_SMOKE_AND_CONCURRENCY.md` (flows A–H + controlled concurrency).

---

## 11. Explicit non-actions (this establishment pass)

- No Supabase / Render / Vercel projects created by the agent.  
- No production or staging migrations executed.  
- No production env values changed.  
- No secrets printed or rotated.  
- No store uploads.  
- Production mobile fallback URL left pointing at production Render.
