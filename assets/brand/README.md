# Brand assets

Official Keepers Adventures identity (client-supplied JPEG masters, Dec 2026).

## Source vs production

| Location | Contents |
|----------|----------|
| `source/*-official.jpeg` | **Untouched** copies of client deliveries |
| `logo-{complete,emblem,wordmark}-{light,dark}.png` | Production masters (transparent) |
| `derived/` | Lanczos-resized context sizes (headers, favicon, splash) |
| `archive/` | Retired pre-2026 wordmark pack |
| `app-icon*.png`, Play graphics | Generated from emblem / complete |

Portal mirrors production under `keepers-admin-portal/frontend/public/brand/` (plus `source/`).

Originals also remain at:
`keepers-admin-portal/frontend/public/assets/WhatsApp Image 2026-12-06 at 6.47.{33,36,39} PM.jpeg`

## Variants

| File | Use |
|------|-----|
| `logo-complete-*` | Full emblem + KEEPERS (splash, login) |
| `logo-emblem-*` | Jeep + victory-hand (icons, compact UI) |
| `logo-wordmark-*` | KEEPERS type (headers, public pages) |
| `logo-light/dark.png`, `logo.png` | Aliases of **complete** |

- **light** = pure white ink on transparent (dark / photo surfaces)  
- **dark** = `#111110` ink on transparent (light surfaces)  

Aspect ratios: see `brand-meta.json`. Do not stretch.

## Processing quality

Reprocessed with soft luminance matte, alpha despeckle / hole-fill, edge refine, and ink decontamination (0% non-pure RGB on mark pixels). Source JPEGs are WhatsApp-compressed (~900×1600 / 1600×800); residual mosquito noise / limited resolution cannot be invented away.

Regenerate icons from emblem (Python + Pillow):

```sh
python scripts/generate_app_icons.py
```

Node enhancer (local, not shipped): `.brand-tools/enhance-brand.mjs`

## In-app usage

`BrandLogo` (`complete` | `emblem` | `wordmark`) via `src/brand/assets.ts` (mobile) and `lib/brand.ts` (portal).
