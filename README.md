# Keepers Adventures 4x4

Premium React Native mobile app for the Keepers Adventures exclusive off-road club.

## Stack

- React Native 0.88
- React Navigation (native stack + bottom tabs)
- Local demo data + AsyncStorage persistence
- Monochrome Keepers brand system

## Run

```sh
npm install
npm start
npm run android
# or
npm run ios
```

### Demo credentials

| Field | Value |
|---|---|
| Email | `jovany@keepers.ae` |
| Password | `keepers123` |
| OTP | `4821` |

Auth, profile, trip registrations and notifications persist locally on device.

## Architecture

```
src/
  theme/          Brand colors, typography, spacing
  components/     Reusable premium UI primitives
  context/        App state (auth, trips, notifications)
  data/           Demo content + image registry
  navigation/     Auth stack, tabs, root stack
  screens/        Auth, Home, Trips, Settings, About + supporting flows
  utils/          Form validation + helpers
assets/
  brand/          Drop official logo.png here
  images/         Local image assets (optional)
```

## Brand palette

Luxury editorial identity (aligned with Keepers website):

- Deep Black `#111110`
- Warm Ivory `#F3F0EA`
- Soft Cream `#E5E1DA`
- Warm Greige `#D2CEC6`
- Stone Grey `#A9A49B`
- White `#FFFFFF`

## Assets

Client brand + photography are local:

- `assets/brand/logo-complete-*.png` — full emblem + KEEPERS wordmark
- `assets/brand/logo-emblem-*.png` — Jeep / victory-hand mark (app icon)
- `assets/brand/logo-wordmark-*.png` — KEEPERS typography
- `BrandLogo` (`variant`: complete | emblem | wordmark) via `src/brand/assets.ts`
- `assets/images/{heroes,trips,events,gallery,vehicles}/` → `src/data/images.ts`

See `assets/brand/README.md` for source files and regeneration notes.
