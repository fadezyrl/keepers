# P2 Foundation — Test & Build Results (Staging Activation)

**Date:** 2026-12-11  
**Local re-run session:** 2026-12-10T19:17Z onward  
**Note:** Local and staging results are recorded separately. Staging results are **not fabricated**.

---

## Verification levels

| Level | Meaning |
|-------|---------|
| Implemented | Code exists in repos |
| Automated-test verified | Covered by unit/suite run this session |
| Locally build verified | `next build` / Android APK compile succeeded |
| Staging verified | Requires confirmed staging + migrate + smoke — **not done** |
| Production deployed | **No** |

---

## A. Local results (this session)

### Backend (`keepers-admin-portal/backend`)

| Item | Result |
|------|--------|
| Command | `npm test` |
| Result | **160 passed**, 0 failed |
| Duration | ~2884 ms |
| Includes | `p2FoundationClosure.test.js`, `registrationOptions` safety gate, vehicle/progression/Ranger locks |

### Admin frontend (`keepers-admin-portal/frontend`)

| Item | Result |
|------|--------|
| Unit tests | **15 passed**, 0 failed (~669 ms) |
| Production build | **SUCCESS** — Next.js 16.4.6; routes include `/notifications`, `/audit`, `/sponsors` |

### Mobile (`keepers`)

| Item | Result |
|------|--------|
| Command | `npx jest` |
| Result | **78 passed**, **1 failed** (79 total) |
| Failure | `appIdentity.test.js` — expected `versionName` `1.0.0`, Gradle has `1.0.4` (**pre-existing**; versions **not** changed per client gate) |
| Foundation | `foundationProfileGarage.test.ts` **PASS** |

### Android debug build

| Item | Result |
|------|--------|
| Command | `gradlew.bat assembleDebug -PreactNativeArchitectures=arm64-v8a` |
| Result | **BUILD SUCCESSFUL** in 30s (712 actionable tasks) |

### iOS

| Item | Result |
|------|--------|
| | **Not run** (Windows) — deferred to macOS |

---

## B. Staging results

| Item | Result | Evidence |
|------|--------|----------|
| Environment identity | **STOP — not positively identified** | Preflight `2026-12-10T19:17:14.993Z`: DB host `aws-1-ap-southeast-2.pooler.supabase.com` (no staging hint); mobile/admin API → `keepers-admin-portal.onrender.com` (inferred production); staging URLs blank in ops doc |
| Staging approval / credentials | **Unavailable** | No written staging approval; no confirmed distinct staging `DATABASE_URL` |
| Migration `029` apply | **Not executed** | Checklist prepared; STOP before DB changes |
| Migration history verify | **Not executed** | Would require confirmed staging connection |
| Schema/RLS verify | **Not executed** | — |
| Smoke A–H | **Not executed** | Blocked by STOP |
| Capacity concurrency | **Not executed** | Blocked by STOP |
| Defect fixes from staging | **N/A** | No staging defects observed (no staging run) |

Checklist: `docs/ops/P2_MIGRATION_029_STAGING_CHECKLIST.md`

---

## C. Production

| Item | Result |
|------|--------|
| Migration / deploy / store upload | **Not performed** |

---

## E2E flows A–H (evidence class)

| Flow | Local / code | Staging |
|------|--------------|---------|
| A Garage CRUD | Code + unit validation | **Not staged** |
| B Register w/ vehicle + options + safety | Code + safety gate unit | **Not staged** |
| C Duplicate registration | `ALREADY_REGISTERED` + FOR UPDATE | **Not staged** |
| D Capacity under concurrency | Trip `FOR UPDATE` + occupied count (code) | **Not staged** (no race harness) |
| E Admin notify → mobile | Code + permission unit | **Not staged** |
| F Admin sponsor → mobile | Code (upsert needs 029) | **Not staged** |
| G Homepage prefs → Discover | Code + HomepagePreferences screen | **Not staged** |
| H Protected role/level self-update | Silent ignore + assertion test | **Not staged** |

---

## Unresolved

1. Staging identity + approval + credentials (blocks all staging evidence).  
2. `appIdentity` version mismatch (client decision).  
3. Concurrent capacity live race harness optional after staging exists.  
4. iOS unverified.
