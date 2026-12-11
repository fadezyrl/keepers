# P2 Foundation — Implementation Plan

**Date:** 2026-12-10  
**Authority:** Vision 2030 PDF §27 Phase 1 Foundation + UI board (dark/orange)  
**Repos:** P1.1 complete (local); product decisions C1–C2 locked for P2  
**Mode:** End-to-end implementation across mobile, Express, Postgres, Admin Portal

---

## 1. Confirmed product locks (non-negotiable)

| Decision | Action in P2 |
|----------|--------------|
| 21-level progression + trip-count gates | **Preserve** — no assessment-only replacement |
| Ranger / Pre-Ranger display; codes `marshall` / `pre_marshall` | **Preserve** — no Trooper rename |
| Dark + orange UI board | Visual target for Foundation surfaces |
| Auth via Express + Supabase JWT only | No second auth; no mobile Supabase client |
| No production migrations / deploys | Migrations authored only |

---

## 2. Foundation scope (PDF Phase 1 only)

| Workstream | In scope | Explicitly out (Phase 2–4) |
|------------|----------|----------------------------|
| A Home | Personalized welcome, CMS hero/featured, announcements, sponsors, discovery CTAs, section prefs, loading/empty/error | Keepers AI, Radar, live activity map |
| B Profiles | Edit permitted fields, avatar, privacy, membership #, interests, level/role display, history entry points | Medical vault, Partner accounts |
| C My Garage | Multi-vehicle CRUD, images, specs, ownership, registration picker | Maintenance engine, partner services, Trooper tech-verify |
| D Registration | Join/cancel, capacity, waitlist, eligibility, vehicle link, passenger/camping options, history | Payments, cron prep reminders |
| E Ranger dashboard | Hub summary: profile/level, drives, garage/academy/notifications entry | Scouting GPS, live tracking, Recovery Assist |
| F Admin | Existing CMS + notifications console + audit log UI + sponsor fields | Feature-flag product, revenue analytics |
| G Sponsors | Profiles, logo, description, placement, order, status → mobile | Partner portal, offers/QR analytics |
| H Notifications | History, read state, prefs, FCM, admin-triggered send | Rules engine, Radar/Recovery types |

---

## 3. Existing baseline (reuse)

- Home CMS: `hero_slides`, categories, `GET /content/home`, Discover tab  
- Profiles: `PATCH /members/me`, directory, progress  
- Vehicles table + primary upsert via profile patch  
- Trips join/cancel/waitlist + readiness checklist  
- Ranger hub (`MarshallHub`) + trip ops  
- Admin CMS (carousel, sponsors, announcements, members, trips)  
- FCM + `notifications` + prefs  

---

## 4. Implementation batches

### Batch 0 — Docs & schema
- [x] This plan  
- [ ] Migration `029_foundation_extensions.sql`  
- [ ] Coverage matrix draft  

### Batch 1 — Garage API + registration extensions
- [ ] `vehicleService` + `/api/vehicles` CRUD (owner-scoped)  
- [ ] Registration columns + `joinTrip` body: vehicleId, passengers, camping, safety flags  
- [ ] Tests: ownership, validation, capacity regression  

### Batch 2 — Home / profile / sponsors / notifications API
- [ ] Enrich `getHomeFeed` (announcements, welcome, stats, prefs)  
- [ ] Membership number + interests + homepage prefs on profile  
- [ ] Sponsor description + placement  
- [ ] Admin notify + list audit logs APIs  

### Batch 3 — Mobile Foundation UX
- [ ] `GarageScreen` / `GarageVehicleFormScreen`  
- [ ] Home personalization + announcements + garage/sponsors CTAs  
- [ ] Registration vehicle picker + options  
- [ ] Profile / Settings garage entry + membership #  
- [ ] Ranger hub summary strip  
- [ ] Sponsors list screen  

### Batch 4 — Admin Portal
- [ ] Notifications console  
- [ ] Audit log page  
- [ ] Sponsor description/placement fields  
- [ ] Sidebar links  

### Batch 5 — Verify & report
- [ ] Backend / frontend / mobile tests  
- [ ] Frontend production build  
- [ ] Android debug build  
- [ ] Completion report + coverage matrix + test results  

---

## 5. Decision log (P2)

| ID | Topic | Decision |
|----|-------|----------|
| D1 | Trooper naming | Keep Ranger/Pre-Ranger (owner confirmed) |
| D2 | Progression | Keep 21-level trip gates (owner confirmed) |
| D3 | Nav IA (5-tab + center +) | Deferred — depends on Explore/Community modules not in Foundation-only delivery; retain 4-tab shell |
| D4 | AI / Radar / Live map | Out of P2 Foundation (PDF Phase 2/4) |
| D5 | Membership number format | `K-` + zero-padded sequential from existing members |

---

## 6. Progress tracker

| Batch | Status |
|-------|--------|
| 0 Docs/schema | Complete |
| 1 Garage + registration | Complete |
| 2 Home/profile/sponsors/notify API | Complete |
| 3 Mobile UX | Complete |
| 4 Admin | Complete |
| 5 Verify + final docs | Complete (local) |

**Final status:** Partially complete vs full Vision PDF Phase 1 detail — see `P2_FOUNDATION_COMPLETION_REPORT.md` and `P2_FEATURE_COVERAGE_MATRIX.md`.

---

*Update this file if execution pauses; never claim completion without test evidence.*
