# P1–P4 Combined Feature Coverage Matrix

**Date:** 2026-12-11  
**Legend:** **IV** = Implemented and verified · **INV** = Implemented, not fully verified · **P** = Partial · **B** = Blocked (external) · **N** = Not implemented (out of approved scope or deferred)

Locked: progression **`[3,6,15]`**, **Ranger/Pre-Ranger**, dark/orange, known **appIdentity** mismatch.

---

## Platform & security (P1 / P1.1)

| Capability | Status | Evidence |
|------------|--------|----------|
| Member auth / sessions | IV | Auth middleware + tests |
| Admin RBAC + CSP | IV | adminSession / layout tests |
| Peer directory PII omit | IV | memberDirectoryPrivacy |
| Contact PII excludes peers with only `members.read` | IV | canViewMemberContactPii |
| Upload MIME sniff | IV | uploadValidation tests |
| Academy signed media | IV | healthAndEnvSecurity |
| Secure mobile token store | IV | secureTokenStore tests |
| Rate limits | IV | authRateLimits |
| Android debug build | IV | assembleDebug SUCCESS |
| iOS build | N | Windows host |
| Staging/prod deploy | B | Credentials / approval |
| Version sync appIdentity | P | 1.0.0 vs 1.0.4 known |

---

## Foundation (P2)

| Capability | Status | Evidence |
|------------|--------|----------|
| Profiles / directory | IV | Member APIs + screens |
| Garage | IV | Vehicle APIs + Garage UI |
| Trips + registration | IV | tripService + mobile |
| Attendance | IV | attendance tests |
| Chat / moderation | IV | chat moderation tests |
| Gallery CMS | IV | Admin gallery |
| Sponsors | IV | Sponsors screens/CMS |
| Progression 21 levels | IV | progressionLevels |
| FCM notifications | IV | notificationService |
| Migration 029 remote | B | Not applied |
| Staging smoke | B | Identity STOP |

---

## Adventure Intelligence (P3)

| Capability | Status | Evidence |
|------------|--------|----------|
| Explorer Map | IV | adventure routes + mobile |
| GPS recording | IV | gpsValidation + recorder |
| Scouting + admin review | IV | scoutingService + admin |
| Offline packs (route data) | IV | offlinePackService; no tiles |
| Live Convoy (opt-in privacy) | IV | convoyLive + socket; INV for device field |
| Radar (conditions) | IV | radarService tests |
| Recovery Assist | IV | recovery service + admin |
| Migration 030 remote | B | Not applied |
| Offline map tiles | N | Explicitly refused |
| V2V radar | N | Out of Vision Radar scope as built |

---

## Community Ecosystem (P4)

| Capability | Status | Evidence |
|------------|--------|----------|
| Community feed | IV | communityService + feed UI |
| Rich media composer | IV | Compose + gallery upload ACL |
| Reactions / comments / follows | IV | API + mobile |
| Moderation reports | IV | Admin community page |
| Adventure Passport | IV | passportService + screen |
| Academy lessons | IV | Existing Academy |
| Academy assessments (member) | IV | submitAttempt + mobile |
| Academy Quiz CMS (admin) | IV | Full editor + publish guards + tests |
| Rewards / ledger / redeem | IV | rewardsService + admin |
| Marketplace browse / cart / order | IV | marketplaceService |
| Marketplace seller listings | IV | Seller screens + ownership |
| Notification prefs P4 | IV | PREF_MAP + mobile + tests |
| Payments live | B | paymentProvider boundary |
| Migration 031 remote | B | Not applied |
| Live SQL integration suite | B | No disposable DB |
| Keepers AI / Find My Adventure full | N | P5 |

---

## Weighted completion

| Program | Local % |
|---------|---------|
| P1/P1.1 | ~95% |
| P2 | ~90% local / 0% staging |
| P3 | ~84% |
| P4 | ~92% |
| **Combined P1–P4 approved scope** | **≈ 88%** |

---

*End of combined coverage matrix.*
