# P3 Adventure Intelligence — Architecture

**Date:** 2026-12-11

## Overview

P3 adds Adventure Intelligence on the existing Keepers stack without replacing P2 modules.

```
Mobile (RN) ──REST /api/adventure/*──► Express ──pg──► Supabase Postgres
     │                                      │
     └── Socket.IO convoy rooms ────────────┘
Admin (Next) ──REST /api/adventure/*────────┘
```

## Modules

| Module | Mobile | API | DB | Notes |
|--------|--------|-----|----|-------|
| Explorer Map | `ExplorerMapScreen` + `AdventureMap` | `/adventure/routes` | `adventure_routes` | `react-native-maps` |
| GPS recording | `GpsRecorderScreen` | `/adventure/gps/*` | `gps_recordings` | Foreground-first |
| Scouting | `ScoutSubmitScreen` | `/adventure/scouting` | `scouting_reports` | Review labels |
| Offline packs | `OfflinePacksScreen` + AsyncStorage | `/adventure/packs` | `offline_adventure_packs` | No tiles |
| Live convoy | `LiveConvoyScreen` | `/adventure/convoy/*` + socket | `convoy_live_*` | Opt-in |
| Radar | `AdventureRadarScreen` | `/adventure/radar` | uses weather + scouting | Conditions |
| Recovery | `RecoveryAssistScreen` | `/adventure/recovery` | `recovery_requests` | Not emergency |

## Authorization

Permissions seeded in `030_adventure_intelligence.sql` (`adventure.*`). Express middleware enforces ACL; RLS is defense-in-depth.

## Map provider

- SDK: `react-native-maps`
- Keys: native Android/iOS only (`GOOGLE_MAPS_API_KEY` placeholder)
- Offline: **route-data packs only** — tiles forbidden by typical provider ToS

## Radar (Vision §5)

Weather (Open-Meteo) + activity heuristics + approved scouting reports. Not V2V radar.

## Live convoy vs lineup

- P2 `trip_convoy_positions` = ordered lineup
- P3 `convoy_live_sessions` = opt-in GPS layer

## Locked product rules

- Progression `[3,6,15]` unchanged
- Ranger / Pre-Ranger terminology unchanged
- Dark/orange design preserved
