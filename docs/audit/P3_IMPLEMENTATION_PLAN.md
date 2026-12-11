# P3 — Adventure Intelligence Implementation Plan

**Date:** 2026-12-11  
**Based on:** `P3_ADVENTURE_INTELLIGENCE_AUDIT.md` + Vision 2030 Phase 2

---

## Architecture decisions

1. **API prefix:** `/api/adventure/*` for new domains; live convoy also trip-aware.  
2. **Map SDK:** `react-native-maps` + `MapProvider` abstraction; keys in native config / env templates only.  
3. **Geolocation:** `@react-native-community/geolocation` with permission UX.  
4. **Offline packs:** JSON manifests + route GeoJSON in app storage; **no** map tile downloads.  
5. **Live locations:** Short-retention samples + Socket.IO rooms; opt-in flag on participant row.  
6. **Radar:** Extend Open-Meteo weather + approved scouting/community signals; always show source + `asOf`.  
7. **Roles:** Scout submit / convoy lead / recovery respond → existing Ranger (`marshall`) + admin permissions; members request recovery / view published routes.  
8. **Terminology:** UI “Ranger”, never rename codes to Trooper.

---

## Phase B — Database & backend

- [ ] `030_adventure_intelligence.sql`
- [ ] Services: routes, gps, scouting, packs, convoyLive, radar, recovery
- [ ] Routes + validation + rate limits
- [ ] Convoy Socket.IO extension
- [ ] Permissions seed

## Phase C — Map & GPS

- [ ] Map provider module + config docs
- [ ] Explorer Map screen + route detail
- [ ] GPS recorder service + screen
- [ ] Android/iOS permission strings

## Phase D — Scouting & offline

- [ ] Scout submit + detail labels (unverified vs reviewed vs verified)
- [ ] Pack download manager (progress/cancel/delete)
- [ ] Offline reader for downloaded packs

## Phase E — Convoy, Radar, Recovery

- [ ] Live session lifecycle + location share
- [ ] Radar screen + API
- [ ] Recovery request lifecycle + FCM

## Phase F — Admin & polish

- [ ] Admin pages: routes, scouting, packs, convoy monitor, recovery
- [ ] Sidebar nav group “Adventure Intelligence”
- [ ] Trip detail / Ranger Hub entry points

## Phase G — Verify

- [ ] Backend / admin / mobile tests
- [ ] Admin build; Android debug if available
- [ ] Completion / coverage / security / ops docs

---

## External blockers (expected)

| Blocker | Impact |
|---------|--------|
| Google/Mapbox API key | Map tiles may be blank until client configures |
| Background location OS approval | Foreground recording primary |
| Staging DATABASE_URL | Migration not applied remotely |
| iOS macOS | iOS build not verified on Windows |

---

*Plan is living; update completion report with actual outcomes.*
