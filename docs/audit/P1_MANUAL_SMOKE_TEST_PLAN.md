# P1 Manual Smoke Test Plan

**Date prepared:** 2026-12-10  
**Environment:** ________ (local / staging / production)  
**API URL:** ________ | **Admin URL:** ________ | **APK:** ________  
**Tester:** ________ | **Executed:** ________  

**Rule:** Status stays **Pending** until executed. Never mark Pass without evidence. No secrets in evidence.

Status values: `Pending` | `Passed` | `Failed` | `Blocked` | `N/A`

---

## API

### API-01 Health
| Field | Value |
|-------|-------|
| Preconditions | API running |
| Steps | `GET {API}/health` |
| Expected | `success`, `status: ok`, `academyMediaSigningConfigured` boolean present |
| Actual | |
| Evidence | JSON (no secrets) |
| Owner | Engineer |
| Status | Pending |

### API-02 Login
| Field | Value |
|-------|-------|
| Preconditions | Valid member |
| Steps | `POST {API}/auth/login` |
| Expected | 200 + tokens |
| Actual | |
| Evidence | Status + keys only |
| Owner | Engineer |
| Status | Pending |

### API-03 Signup rate limit
| Field | Value |
|-------|-------|
| Steps | Exceed signup limiter |
| Expected | 429 |
| Actual | |
| Evidence | Status sequence |
| Owner | Engineer |
| Status | Pending |

### API-04 Forgot / reset rate limit
| Field | Value |
|-------|-------|
| Steps | Exceed forgot/reset limiters |
| Expected | 429 |
| Actual | |
| Evidence | Statuses |
| Owner | Engineer |
| Status | Pending |

### API-05 Refresh
| Field | Value |
|-------|-------|
| Steps | Valid refresh; then abuse refresh |
| Expected | Success then eventual 429 |
| Actual | |
| Evidence | Statuses |
| Owner | Engineer |
| Status | Pending |

### API-06 Directory privacy
| Field | Value |
|-------|-------|
| Preconditions | Non-admin member |
| Steps | Directory list |
| Expected | Peer `email`/`phone` absent |
| Actual | |
| Evidence | Redacted JSON |
| Owner | QA |
| Status | Pending |

### API-07 Admin contact visibility
| Field | Value |
|-------|-------|
| Preconditions | Admin with members.read |
| Steps | Admin members list |
| Expected | Contacts visible |
| Actual | |
| Evidence | Screenshot |
| Owner | QA |
| Status | Pending |

### API-08 JPEG upload
| Field | Value |
|-------|-------|
| Steps | Upload real JPEG |
| Expected | Success |
| Actual | |
| Evidence | Success UI |
| Owner | QA |
| Status | Pending |

### API-09 SVG rejection
| Field | Value |
|-------|-------|
| Steps | Upload SVG |
| Expected | Rejected |
| Actual | |
| Evidence | Error |
| Owner | QA |
| Status | Pending |

### API-10 MIME mismatch
| Field | Value |
|-------|-------|
| Steps | Non-image bytes as `image/jpeg` (content or chat) |
| Expected | Rejected |
| Actual | |
| Evidence | Error code |
| Owner | Engineer |
| Status | Pending |

### API-11 Academy valid media
| Field | Value |
|-------|-------|
| Preconditions | Signing configured |
| Steps | Open lesson image |
| Expected | Loads; not 503 misconfigured |
| Actual | |
| Evidence | Screenshot |
| Owner | QA |
| Status | Pending |

### API-12 Academy invalid/expired
| Field | Value |
|-------|-------|
| Steps | Bad `sig` or past `exp` |
| Expected | 401 |
| Actual | |
| Evidence | Status |
| Owner | Engineer |
| Status | Pending |

---

## Admin

### ADM-01 Login | Status: Pending
Preconditions: admin account · Steps: `/login` · Expected: dashboard · Owner: QA

### ADM-02 Hard refresh | Status: Pending
Steps: protected route → hard refresh · Expected: session retained · Owner: QA

### ADM-03 Session persistence | Status: Pending
Steps: close/reopen tab · Expected: restored · Owner: QA

### ADM-04 Logout | Status: Pending
Steps: logout → protected URL · Expected: login wall · Owner: QA

### ADM-05 Non-admin denied | Status: Pending
Steps: member credentials · Expected: denied · Owner: QA

### ADM-06 Members list | Status: Pending
Steps: `/members` + detail · Expected: loads · Owner: QA

### ADM-07 Backend connectivity | Status: Pending
Steps: confirm `NEXT_PUBLIC_API_URL` target · Expected: data from correct API · Owner: Engineer

---

## Android

### AND-01 Fresh login | Status: Pending
### AND-02 Cold restart session | Status: Pending
### AND-03 Session restoration after upgrade/migration | Status: Pending
### AND-04 Trip join/cancel | Status: Pending
### AND-05 Chat send | Status: Pending
### AND-06 Chat attachment (JPEG) | Status: Pending
### AND-07 Academy image | Status: Pending
### AND-08 Logout / re-login | Status: Pending

Device available this phase: **No (agent)** → all Android device rows remain Pending.

---

## iOS

All iOS smoke: **Deferred** — see `P1_FINAL_COMPLETION_REPORT.md` § iOS checklist. Status: **N/A (deferred)**.

---

## Sign-off

| Surface | Result | Signer | Date |
|---------|--------|--------|------|
| API | Pending | | |
| Admin | Pending | | |
| Android device | Pending | | |
| Staging deploy | Not executed | | |
| Production deploy | Not executed | | |
| iOS | Deferred | | |
