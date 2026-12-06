/**
 * Official brand processing notes
 * --------------------------------
 * Client masters (do not overwrite):
 *   keepers-admin-portal/frontend/public/assets/WhatsApp Image 2026-12-06 at 6.47.*.jpeg
 *   keepers/assets/brand/source/*-official.jpeg
 *
 * Processed outputs (already generated):
 *   assets/brand/logo-{complete,emblem,wordmark}-{light,dark}.png
 *   assets/brand/app-icon*.png + Android mipmaps + iOS AppIcon
 *   keepers-admin-portal/frontend/public/brand/*
 *
 * To regenerate from new masters, extract white artwork from black JPEG fields,
 * emit light (white) + dark (black) transparent PNGs, then run:
 *   python scripts/generate_app_icons.py
 * (uses logo-emblem-light.png for launcher icons)
 */
console.log(
  "Brand pack is already processed. See assets/brand/README.md for structure.",
);
