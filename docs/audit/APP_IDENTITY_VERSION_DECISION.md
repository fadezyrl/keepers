# App Identity Version Discrepancy — Investigation & Decision

**Date:** 2026-12-11  
**Status:** **Requires client approval** — no silent version change in this delivery pass

---

## Observed values

| Source | Value |
|--------|-------|
| `src/config/appIdentity.ts` → `ANDROID_VERSION_NAME` | **1.0.0** |
| `android/app/build.gradle` → `versionName` | **1.0.4** |
| `src/config/appIdentity.ts` → `IOS_MARKETING_VERSION` | **1.0** |
| `ios/keepers.xcodeproj` → `MARKETING_VERSION` | **1.0** (matches JS for iOS) |

Automated test `__tests__/appIdentity.test.js` fails on Android because JS constant ≠ Gradle `versionName`.

---

## Interpretation

- **iOS** identity is aligned (`1.0`).
- **Android native** was bumped to `1.0.4` (likely prior store/internal builds) while the JS single-source constant was left at `1.0.0`.
- The test exists to prevent UI/about screens and native packaging from drifting.

---

## Decision options (client must choose)

| Option | Action | Effect |
|--------|--------|--------|
| **A — Align JS to Android (recommended if 1.0.4 already shipped/shared)** | Set `ANDROID_VERSION_NAME = '1.0.4'` | Test passes; About/version UI matches APK |
| **B — Align Android to JS** | Set Gradle `versionName "1.0.0"` | Test passes; may confuse if 1.0.4 builds already distributed |
| **C — Keep drift until store release** | No code change | Test remains red; document as known failure (current state) |

**This program chose Option C for the delivery window** — per standing instruction not to change versions solely to silence tests. Option A or B needs explicit client approval before release.

---

## Related

- P1.1 / P2 / P3 / P4 reports all preserve this failure.
- Display name `Keepers Adventures` matches Android `app_name` (test passes).

---

*End of version decision note.*
