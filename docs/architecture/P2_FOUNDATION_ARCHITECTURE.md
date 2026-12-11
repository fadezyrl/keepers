# P2 Foundation Architecture Notes

**Date:** 2026-12-10  
**Scope:** Vision 2030 PDF Phase 1 Foundation only

## Integration boundary

```
Mobile (RN) ──JWT──► Express API ──► Supabase Auth + Postgres + Storage
Admin (Next) ──JWT──► Express API ──┘
```

No second auth system. No direct Supabase client on mobile or admin UI.

## New / extended surfaces

| Area | API | DB | Mobile | Admin |
|------|-----|----|--------|-------|
| Garage | `/api/vehicles` CRUD | `vehicles` + detail cols (`029`) | `GarageScreen`, form | Member detail (existing) |
| Registration | `POST /trips/:id/join` body extended | `trip_registrations` options + `vehicle_id` | Registration sheet | Registrations (existing) |
| Home | `GET /content/home` enriched | announcements, prefs, membership # | Discover personalization | Carousel/sponsors/announcements |
| Sponsors | description + placement | `sponsors` cols | `SponsorsScreen` + strip | Sponsors form fields |
| Notifications | `POST /content/notifications/send` | existing `notifications` | existing inbox/prefs | Notifications console |
| Audit | `GET /dashboard/audit-logs` | `audit_logs` | — | Audit log page |
| Profile | interests, homepage prefs, membership # | `member_profiles` | Settings / EditProfile | Members |

## Ownership & security

- Vehicles: owner-scoped only (`user_id = req.user.id`)
- Join: vehicle must belong to registrant; capacity still transactional (`FOR UPDATE`)
- Join: `safetyAccepted` + `emergencyConfirmed` required server-side (`SAFETY_REQUIRED`)
- Protected profile fields (role, level, membership number assignment, completed trips) ignored on self-update
- Admin notify / audit: permission-gated server-side
- Upload: existing magic-byte validation + bucket ACL retained
- Migration 029 adds vehicles RLS SELECT for `authenticated` (defense-in-depth; Express uses service role)

## Homepage preferences

- Stored on `member_profiles.homepage_preferences`
- Updated via `PATCH /members/me` (`homepagePreferences`)
- Mobile: `HomepagePreferencesScreen`; Discover respects announcements/sponsors/stats/featured flags

## Migration

`backend/migrations/029_foundation_extensions.sql` — authored only; **do not apply to production without client approval**.  
Staging checklist: `docs/ops/P2_MIGRATION_029_STAGING_CHECKLIST.md`.  
**P2 join/garage/sponsor upsert/home profile columns require 029.**

## Terminology / progression

Ranger / Pre-Ranger display preserved. Internal codes `marshall` / `pre_marshall` unchanged. 21-level trip-count gates unchanged.

## Closure verdict

See `docs/audit/P2_CLOSURE_REPORT.md` — **NO-GO** for Vision Phase 2 until staging migrate + smoke.
