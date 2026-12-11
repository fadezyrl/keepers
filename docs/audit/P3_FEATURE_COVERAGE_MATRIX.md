# P3 — Feature Coverage Matrix

**Date:** 2026-12-11

Legend: **I+T** implemented + automated tests · **I** implemented · **P** partial · **B** blocked by external config · **N** not implemented

| Capability | Mobile | Backend | Admin | DB | Status |
|------------|--------|---------|-------|-----|--------|
| Explorer Map list/detail | I | I+T | I | I | **I** (tiles **B** without Maps key) |
| Route filters | I | I | — | I | **I** |
| GPS start/pause/resume/stop | I | I+T | — | I | **I** (foreground) |
| GPS validation / reject bad samples | I | I+T | — | — | **I+T** |
| Background GPS | N | — | — | — | **N** (explicitly not claimed) |
| Scouting submit | I | I+T | — | I | **I** |
| Scouting moderation | — | I+T | I | I | **I** |
| Verification labeling | I | I+T | I | I | **I** |
| Offline pack download/cancel/delete | I | I+T | I | I | **I** |
| Offline map tiles | N | Rejected | — | — | **N** (licensing) |
| Live convoy session lifecycle | I | I+T | I (monitor) | I | **I** |
| Opt-in location share | I | I+T | — | I | **I** |
| Stale location indicators | I | I+T | — | — | **I+T** |
| Socket convoy rooms | P | I | — | — | **P** (server ready; mobile uses REST polling/watch) |
| Radar conditions | I | I+T | — | — | **I** |
| Recovery lifecycle | I | I+T | I | I | **I** |
| Emergency disclaimer | I | I+T | I | I | **I** |
| FCM hooks for recovery/scout/convoy | — | I | — | — | **I** (uses existing notify) |
| Progression / Ranger terminology | Unchanged | Unchanged | Unchanged | Unchanged | **Preserved** |

## Completion estimate (verified local coverage)

Weighted by the seven P3 modules with tests + UI + API:

**≈ 82%** of locally executable scope. Remaining: Maps keys, staging migrate, background GPS (out of claim), full Socket client for convoy, iOS device verification, retention purge job.
