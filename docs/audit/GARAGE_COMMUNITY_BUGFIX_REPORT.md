# Garage & Community Bug Fixes — Implementation Report

**Date:** 2026-03-11  
**Scope:** Mobile app (`keepers`) + backend (`keepers-admin-portal/backend`)  
**No production DB / deploy / secrets changes.**

## Summary

| # | Issue | Status | Root cause |
|---|-------|--------|------------|
| 1 | Garage vehicle image upload feedback | Fixed | Form only showed “Photo attached” text; no preview; upload skipped compression/progress |
| 2 | Community Trip ID → My Trips | Fixed | Free-text UUID field; backend accepted any trip UUID without ownership check |
| 3 | Community videos appear black | Fixed | Feed/detail rendered video URLs with `<Image>` / `RemoteImage`; no `thumbUrl` for videos |
| 4 | Comment composer below empty state | Fixed | Composer lived inside scroll content after comments |
| 5 | Image/video compression before upload | Fixed (extended) | Garage skipped `prepareMediaForUpload`; community lacked progress/thumbnail helpers |

## 1. Garage — Vehicle Image Upload Feedback

**Root cause:** `GarageVehicleFormScreen` uploaded then set `image` URL but never rendered a preview. Upload used raw `uploadMediaRequest` without compression or progress.

**Fix:**
- Immediate local preview (`Image`) on pick; remote preview (`RemoteImage`) after upload / on reopen.
- Compress via `prepareMediaForUpload`, then upload with `%` progress on `BusyOverlay`.
- Success toast + “Photo ready — save the vehicle to keep it” hint.
- Clear error alert on failure; preview cleared on failure so a bad pick is not treated as uploaded.
- Image is still persisted on **Save vehicle** (existing create/update payload `image`).

**Files:** `src/screens/garage/GarageVehicleFormScreen.tsx`

## 2. Community — My Trips Dropdown + Ownership

**Root cause:** Compose screen used a free-text “Trip ID” field. `createPost` inserted `trip_id` with no membership check.

**Fix (mobile):**
- Load `GET /members/me/trips` via `fetchMyTripHistory({ filter: 'all', limit: 50 })`.
- Modal “My Trips” picker with title/destination/date; empty, loading, and error/retry states.
- Prefills from `route.params.tripId` (trip details share flow).
- Submits selected `tripId` (or null) to `createCommunityPostRequest`.

**Fix (backend):**
- `assertActorLinkedToTrip` — UUID validation + requires registration or attendance for the actor.
- `createPost` also reuses `vehicleService.assertOwnedVehicle` when `vehicleId` is present.
- `shareTripToFeed` goes through `createPost`, so ownership applies there too.

**Files:**
- `src/screens/community/CommunityComposeScreen.tsx`
- `keepers-admin-portal/backend/src/services/communityService.js`
- `keepers-admin-portal/backend/__tests__/communityPostTripOwnership.test.js`

## 3. Community — Videos Display Black

**Root cause:** Feed and post detail always used `RemoteImage` with `thumbUrl || mediaUrl`. For videos without a thumbnail, RN `<Image>` cannot decode MP4 → `onError` → charcoal/black box. Upload succeeded; playback path was wrong. No `VideoPlayer` in community UI; compose never generated `thumbUrl` for videos.

**Fix:**
- Compose: after video compress, `createLocalVideoThumbnail` → upload poster → store as `thumbUrl`.
- Feed: video + thumb → poster + play badge; video without thumb → paused `VideoPlayer` first-frame preview (not `RemoteImage`).
- Detail: `VideoPlayer` with controls, unmute, poster, single active clip.
- FlatList `removeClippedSubviews={false}` for TextureView paint.

**Files:**
- `src/screens/community/CommunityComposeScreen.tsx`
- `src/screens/community/CommunityFeedScreen.tsx`
- `src/screens/community/CommunityPostDetailScreen.tsx`
- `src/components/VideoPlayer.tsx` (optional `controls` / `muted` / `poster` / `repeat`)
- `src/utils/mediaCompress.ts` (`createLocalVideoThumbnail`)

## 4. Community — Comment Composer Position

**Root cause:** Entire post detail (including composer) was inside `<Screen scroll>`, so with zero comments the composer sat under `EmptyState` and required scrolling.

**Fix:**
- `Screen scroll={false}` + `KeyboardAvoidingView`.
- Scrollable post body + comments above.
- Composer pinned at bottom with safe-area padding (`Math.max(insets.bottom, spacing.md)`), matching chat pattern.
- Keyboard open/close handled via KAV; Android back dismisses keyboard via system + `keyboardDismissMode`.

**Files:** `src/screens/community/CommunityPostDetailScreen.tsx`

## 5. Image & Video Compression

**Existing:** `react-native-compressor` already in app; community compose / profile / trips used `prepareMediaForUpload`.

**Gaps closed:**
- Garage now compresses before upload.
- Image: skip ≤400KB; else JPEG maxWidth 1920 / quality 0.75; oversized failure surfaces error.
- Video: auto compress maxSize 1280, bitrate 2.5Mbps, progress callback; oversized after failed compress throws (does not silently discard).
- Under-limit compress failure falls back to original URI (content:// grants).
- Optional local video thumbnail helper for community posters.
- Progress surfaced in garage overlay and compose media cards (“Optimizing…” / upload %).

**Dependencies added:** none (reused `react-native-compressor` + `react-native-nitro-modules`).

**Files:**
- `src/utils/mediaCompress.ts`
- `src/screens/garage/GarageVehicleFormScreen.tsx`
- `src/screens/community/CommunityComposeScreen.tsx`
- `jest.setup.js`, `jest.config.js`

## Tests

| Suite | Result |
|-------|--------|
| Backend `communityPostTripOwnership.test.js` | **Pass (5/5)** |
| Mobile `mediaCompress.helpers.test.ts` | **Pass** |
| Mobile `communityApi.smoke.test.ts` | **Pass** (14 tests across both suites) |
| Full `npm test` suite | Unrelated pre-existing failures (`react-native-keychain` resolve, deep-link route rename, versionName 1.0.4 vs 1.0.0) — not introduced by this work |
| Android debug assemble | **Blocked in this environment** — Gradle daemon repeatedly receives `stop command received` / Kotlin cache lock contention while assembling. Failures are infrastructure locks, not compile errors from these JS/TS changes (no native module API additions beyond existing `react-native-video` props). Re-run `cd android && gradlew.bat assembleDebug` locally when no other Gradle/IDE build is active. |
| TypeScript check | Pre-existing project errors remain; one new issue in compose overlay (`absoluteFillObject`) was fixed to `absoluteFill` |

## Remaining limitations / device testing

- **Existing community videos** published before this fix may still lack `thumbUrl`; detail/feed now use `VideoPlayer` for those instead of a black Image fallback.
- **Video thumbnail** generation is best-effort; publish still succeeds if poster upload fails.
- **iOS:** `react-native-compressor` pods must be installed (`pod install`) for compression/thumbnail on device.
- **Device QA recommended:** pick large photo/video in Garage + Community, confirm preview, progress, feed poster, detail playback with sound/controls, comment composer above keyboard on Android gesture + soft keyboard.
- Photo is still committed only when the vehicle form is saved (by design); leaving the form without save drops an unsaved new vehicle draft.

## Files changed (inventory)

### Mobile (`d:\keepers`)
- `src/screens/garage/GarageVehicleFormScreen.tsx`
- `src/screens/community/CommunityComposeScreen.tsx`
- `src/screens/community/CommunityFeedScreen.tsx`
- `src/screens/community/CommunityPostDetailScreen.tsx`
- `src/components/VideoPlayer.tsx`
- `src/utils/mediaCompress.ts`
- `jest.setup.js`
- `jest.config.js`
- `__tests__/mediaCompress.helpers.test.ts`
- `__tests__/communityApi.smoke.test.ts`
- `docs/audit/GARAGE_COMMUNITY_BUGFIX_REPORT.md`

### Backend (`d:\keepers-admin-portal`)
- `backend/src/services/communityService.js`
- `backend/__tests__/communityPostTripOwnership.test.js`
