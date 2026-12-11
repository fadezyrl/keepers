# Keepers Environments & Backup Runbook

**Status:** Documentation and operational checklist.  
**Last update:** 2026-12-11 — Staging environment establishment preparation  
**Cloud / DB changes this pass:** **None** (templates + docs only)

Authoritative staging setup: `docs/ops/STAGING_ENVIRONMENT_ESTABLISHMENT.md`  
Migration 029: `docs/ops/P2_MIGRATION_029_STAGING_CHECKLIST.md`  
Smoke A–H: `docs/ops/STAGING_SMOKE_AND_CONCURRENCY.md`

---

## 1. Required environments (Vision §26)

| Environment | Purpose | Expected surfaces |
|-------------|---------|-------------------|
| Development | Local engineering | Mobile Metro + API `localhost:4000` + Admin `localhost:3000` + local/dev Supabase |
| Testing / Staging | Pre-production verification | **Separate** Supabase project, Render staging API, Vercel staging Admin, staging mobile debug profile |
| Production | Live members | Production Supabase, Render API, Vercel admin, store builds |

### 1.1 Staging identity record (client fills)

| Item | Owner | Required action | Evidence | Blocks migrate 029? | Blocks production? |
|------|-------|-----------------|----------|---------------------|--------------------|
| Staging existence & access | Client | Confirm projects exist; grant engineer access | Access confirmed in writing | **Yes** | Preferred **Yes** |
| Staging API URL | Client | Record hostname | _______________ | **Yes** | Soft |
| Staging Admin URL | Client | Record hostname | _______________ | **Yes** | Soft |
| Staging Supabase project name/ref | Client | Record name/ref only (no keys) | _______________ | **Yes** | Soft |
| Staging Firebase project | Client | Prefer separate; or document shared risk | _______________ | Soft | Soft |
| Written “this DB is staging” | Client | Sign-off before migrate | Date + signer: ________ | **Yes** | — |
| Staging snapshot / PITR note | Client / engineer | Timestamp before migrate | _______________ | **Yes** | — |

**P2 preflight (2026-12-10T19:17:14.993Z):** Staging fields above were blank; local DB host had no staging hint; mobile/admin API matched inferred production. Migration `029` was **not** applied.

---

## 2. Current inferred production topology

| Component | Inferred host | Evidence |
|-----------|---------------|----------|
| API | Render `keepers-admin-portal.onrender.com` | Mobile `api.ts` fallback, `.env.example`, local Admin `.env` |
| Admin portal | Vercel `keepers-admin-portal.vercel.app` | Auth redirect defaults, linking, privacy/support notes |
| Database / Auth / Storage | Supabase | Backend `DATABASE_URL` + `SUPABASE_*` |
| Push | Firebase `keepers-68d3e` (example/docs) | Backend Firebase env naming |

Treat these as **production** until the client documents otherwise in writing.

### 2.1 Production API pointers (do not retarget to staging)

See full table in `STAGING_ENVIRONMENT_ESTABLISHMENT.md` §2. Key files:

- `keepers/src/config/api.ts` (fallback)
- `keepers/.env` / `.env.example`
- `keepers-admin-portal/frontend/.env` (`NEXT_PUBLIC_API_URL`)
- Backend redirect defaults → production Vercel

---

## 3. Required staging resources (checklist)

| Resource | Owner | Status | Evidence required |
|----------|-------|--------|-------------------|
| Supabase staging project | Client | ☐ Not created / ☐ Exists | Project name/ref |
| Render staging API service | Client | ☐ Not created / ☐ Exists | Service name + URL |
| Vercel staging Admin | Client | ☐ Not created / ☐ Exists | Deployment URL |
| Staging env vars populated | Client + engineer | ☐ | Names present in dashboards (no values in git) |
| Staging Storage buckets | Engineer after project exists | ☐ | Bucket list screenshot (names only) |
| Staging test accounts | Engineer | ☐ | Account emails on staging only |
| Env templates in repo | Engineer | **Done** | `.env.staging.example` (mobile/backend/frontend) |

**Agent non-action:** No cloud resources created or modified without explicit client approval.

---

## 4. Credentials & permissions requirements

| Who | Needs | Must not |
|-----|-------|----------|
| Client / ops owner | Create staging Supabase, Render, Vercel; own billing | Share production secret **values** in chat |
| Engineer (migrate) | Staging `DATABASE_URL` (or secret-manager path); staging API/Admin login | Use production `DATABASE_URL` for migrate |
| Engineer (smoke) | Staging member + admin test accounts; staging Android debug profile | Point store builds at staging |
| CI (optional later) | Staging deploy tokens scoped to staging services | Production deploy tokens in staging jobs |

**Secret rule:** Staging must use **new** values for `REVALIDATE_SECRET`, Academy signing, and Supabase keys. Never reuse production secret values in staging “for convenience.”

Templates (names + placeholders only):

- `keepers/.env.staging.example`
- `keepers-admin-portal/backend/.env.staging.example`
- `keepers-admin-portal/frontend/.env.staging.example`

---

## 5. Backup & recovery checklist

### 5.1 Supabase Postgres (production + staging)

| Requirement | Owner | Required action | Evidence | Blocks release? |
|-------------|-------|-----------------|----------|-----------------|
| PITR or daily backups | Client / Supabase admin | Confirm plan | Dashboard screenshot (no connection strings) | **Yes** for full production GO |
| Retention days | Client | Record | Days: ________ | **Yes** |
| RPO / RTO | Client | Agree | RPO: ________ RTO: ________ | **Yes** |
| Restore owner | Client | Name person/role | Owner: ________ | **Yes** |
| Tabletop restore drill | Client + engineer | Restore to **non-production**; never overwrite production | Date: ________ | **Yes** |
| Staging snapshot before `029` | Engineer | Record timestamp | ________ | **Yes** for migrate 029 |

- [ ] Production PITR / daily backups confirmed  
- [ ] Staging backups or snapshot available before migrate  
- [ ] Restore owner named  
- [ ] Tabletop restore drill date recorded  

### 5.2 Supabase Storage

| Requirement | Owner | Evidence | Blocks release? |
|-------------|-------|----------|-----------------|
| Bucket backup strategy for `avatars`, `vehicles`, `trips`, `gallery`, `sponsors`, `documents`, `chat` | Client | Written strategy | Soft / preferred **Yes** |
| Staging buckets isolated in staging project | Engineer | Bucket list on staging project | **Yes** for staging GO |

### 5.3 Application config / secrets

| Requirement | Owner | Evidence | Blocks release? |
|-------------|-------|----------|-----------------|
| Secret **name** inventory (offline; no values in git) | Client | Inventory exists | Soft |
| Academy signing names on prod Render | Client | Checklist tick | **Yes** for Academy + full GO |
| Staging secrets distinct from production | Client + engineer | Written confirmation | **Yes** for staging migrate |
| Secret rotation policy | Client | Approval-only rotations | Yes for rotations |

Names to inventory (values never in git): `DATABASE_URL`, Supabase keys, `REVALIDATE_SECRET`, `ACADEMY_MEDIA_SIGNING_SECRET`, Firebase service account, signing keystores, `CORS_ORIGINS`, `NEXT_PUBLIC_API_URL`, `API_BASE_URL`.

### 5.4 Mobile release artifacts

| Requirement | Owner | Evidence | Blocks release? |
|-------------|-------|----------|-----------------|
| Android keystore custody | Client | Confirmation | **Yes** for Play |
| iOS certs / profiles | Client | Confirmation | **Yes** for TestFlight |
| Staging Android uses local `.env` swap only | Engineer | Establishment §5 followed | Soft |

---

## 6. Staging promotion & health

### 6.1 Promotion order

1. Confirm staging identity (§1.1).  
2. Deploy / configure staging API + Admin (client-approved).  
3. Health-check staging API (`STAGING_ENVIRONMENT_ESTABLISHMENT.md` §8).  
4. Apply migrations on **staging** DB (`029` only after baseline 001–028 present).  
5. Staging mobile debug build → staging API.  
6. Smoke A–H + concurrency (`STAGING_SMOKE_AND_CONCURRENCY.md`).  
7. Only then consider production promote (separate approval).

### 6.2 Health check

`GET {STAGING_API}/api/health` → `data.status` = `"ok"`; boolean flags only for Academy/Firebase. Record timestamp + host.

### 6.3 Evidence required to authorize migration 029

| Evidence | Present? |
|----------|----------|
| Staging API URL recorded in §1.1 | ☐ |
| Staging Admin URL recorded | ☐ |
| Staging Supabase ref/name recorded | ☐ |
| Written confirmation DB is staging | ☐ |
| Staging snapshot / PITR timestamp | ☐ |
| Staging health-check result attached | ☐ |
| Explicit approval to run `npm run migrate` on staging | ☐ |
| Engineer using staging `DATABASE_URL` only (not production) | ☐ |

Until all are checked: **STOP — do not migrate.**

---

## 7. P1.1 security deploy notes (when approved)

Unchanged from prior runbook: Academy HMAC, directory PII, upload validation, auth rate limits, Keychain tokens, admin headers. Deploy to staging first when a staging stack exists.

Academy secret verification remains **client-owned** on the target Render service (staging or production as approved). Never paste secret values into tickets.

---

## 8. Monitoring and incident ownership

| Area | Owner | Required action | Evidence | Blocks release? |
|------|-------|-----------------|----------|-----------------|
| API error visibility | Client / ops | Render logs access | Named viewers | Soft |
| Admin errors | Client | Vercel logs access | Named viewers | Soft |
| Incident / recovery lead | Client | Name on-call | Name: ________ | **Yes** for full GO |
| Escalation path | Client | Who approves prod restore | Written path | Soft |

---

## 9. Client actions required (current)

1. Approve creation (or confirm existence) of staging Supabase + Render + Vercel.  
2. Fill §1.1 staging identity fields.  
3. Grant engineer staging credentials (secret-manager or dashboard access — no values in git).  
4. Confirm backup/PITR + staging snapshot before `029`.  
5. Approve staging migrate + smoke window.  
6. Keep production mobile/Admin pointing at production.  
7. Decide Android `versionName` / `versionCode` (separate gate).  
8. iOS verification remains macOS-deferred.

---

## 10. Explicit non-actions

- No new cloud projects created by the agent without approval.  
- No production credential changes.  
- No production or staging migrations executed in the establishment pass.  
- No production data modifications.  
- No store uploads.  
- No production `.env` overwritten in git.
