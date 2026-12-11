# P3 — Environment & Configuration

**Date:** 2026-12-11

## Required for full map tiles

| Variable / secret | Where | Notes |
|-------------------|-------|-------|
| `GOOGLE_MAPS_API_KEY` | Android env / `gradle.properties` / CI | Injected as manifest placeholder. **Do not commit.** |
| iOS Maps API key | AppDelegate / Xcode secrets | Required for Google tiles on iOS |

Without keys: app still runs; `AdventureMap` shows fallback; route list/API still works.

## Already used (no new secrets)

| Integration | Purpose |
|-------------|---------|
| Open-Meteo | Radar weather (no API key) |
| Supabase Auth JWT | All `/adventure/*` endpoints |
| Firebase Admin | Recovery / scout / convoy notifications |
| Socket.IO | Live convoy room events |

## Mobile `.env`

```
API_BASE_URL=...
```

No map secrets in JS.

## Feature flags / claims

| Claim | Status |
|-------|--------|
| Foreground GPS recording | Implemented |
| Background GPS recording | **Not claimed** (`isBackgroundLocationClaimed() === false`) |
| Offline map tiles | **Not implemented** (licensing) |
| Offline route-data packs | Implemented |

## Client decisions still needed

1. Google Maps (or Mapbox) billing account + keys for staging/production
2. Location retention policy approval for `convoy_location_samples` purge cadence
3. Staging identity confirmation before applying migration `030`
