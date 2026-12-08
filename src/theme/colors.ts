/**
 * Keepers Adventures — Vision 2030 brand palette
 * Dark charcoal foundation + safety orange accents (uniform / flag identity).
 */
export const colors = {
  // Core brand
  black: '#121212',
  charcoal: '#1E1E1E',
  orange: '#FF6B00',
  orangeSoft: '#E67E22',
  sand: '#C4A574',

  // Neutrals (text on dark + photo overlays)
  ivory: '#F5F5F5',
  cream: '#E8E4DC',
  greige: '#BDBDBD',
  stone: '#8A8A8A',
  white: '#FFFFFF',

  transparent: 'transparent',
  overlay: 'rgba(18, 18, 18, 0.55)',
  overlayHeavy: 'rgba(18, 18, 18, 0.78)',
  glass: 'rgba(18, 18, 18, 0.92)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',

  // Semantic surfaces (dark-first brand)
  bg: '#121212',
  bgDark: '#0A0A0A',
  bgMuted: '#1E1E1E',
  surface: '#1E1E1E',
  border: 'rgba(255, 255, 255, 0.12)',
  borderStrong: '#8A8A8A',

  // Semantic text (dark-first brand)
  text: '#F5F5F5',
  textMuted: '#BDBDBD',
  textSoft: '#8A8A8A',
  textOnDark: '#F5F5F5',
  textMutedOnDark: '#BDBDBD',

  // Accent
  accent: '#FF6B00',
} as const;

export type ColorToken = keyof typeof colors;
