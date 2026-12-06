/**
 * Central Keepers Adventures brand asset registry.
 * Official artwork lives in assets/brand (light = white mark, dark = black mark).
 */

export type BrandVariant = 'complete' | 'emblem' | 'wordmark';
export type BrandTone = 'light' | 'dark';

/** width / height from brand-meta.json (cropped official artwork). */
export const BRAND_ASPECT: Record<BrandVariant, number> = {
  complete: 1.2083,
  emblem: 1.0104,
  wordmark: 6.9363,
};

export const BRAND_SOURCES = {
  complete: {
    light: require('../../assets/brand/logo-complete-light.png'),
    dark: require('../../assets/brand/logo-complete-dark.png'),
  },
  emblem: {
    light: require('../../assets/brand/logo-emblem-light.png'),
    dark: require('../../assets/brand/logo-emblem-dark.png'),
  },
  wordmark: {
    light: require('../../assets/brand/logo-wordmark-light.png'),
    dark: require('../../assets/brand/logo-wordmark-dark.png'),
  },
} as const;

/** Height in px for BrandLogo size tokens, by variant. */
export const BRAND_HEIGHT: Record<
  BrandVariant,
  Record<'sm' | 'md' | 'lg', number>
> = {
  complete: {sm: 52, md: 88, lg: 132},
  emblem: {sm: 28, md: 40, lg: 64},
  wordmark: {sm: 16, md: 22, lg: 32},
};

export const BRAND_ALT = 'Keepers Adventures';
