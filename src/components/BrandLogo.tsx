import React from 'react';
import {Image, StyleSheet, View, ViewStyle} from 'react-native';
import {
  BRAND_ALT,
  BRAND_ASPECT,
  BRAND_HEIGHT,
  BRAND_SOURCES,
  BrandTone,
  BrandVariant,
} from '../brand/assets';
import {useThemeColors} from '../theme';

interface BrandLogoProps {
  /** complete = emblem+wordmark; emblem = icon; wordmark = KEEPERS type */
  variant?: BrandVariant;
  size?: 'sm' | 'md' | 'lg';
  /** @deprecated Official marks include wordmark; kept for call-site compat. */
  showTagline?: boolean;
  /** Surface the logo sits on. Omit to follow app display mode. */
  tone?: BrandTone;
  style?: ViewStyle;
}

type BrandLogoMarkProps = {
  variant: BrandVariant;
  size: 'sm' | 'md' | 'lg';
  tone: BrandTone;
  style?: ViewStyle;
};

/** Renders without AppProvider — safe for CacheProvider pre-hydrate splash. */
function BrandLogoMark({variant, size, tone, style}: BrandLogoMarkProps) {
  const height = BRAND_HEIGHT[variant][size];
  const width = Math.round(height * BRAND_ASPECT[variant]);
  // tone="dark" means rendered on a dark surface → light (white) mark
  const source =
    tone === 'dark'
      ? BRAND_SOURCES[variant].light
      : BRAND_SOURCES[variant].dark;

  return (
    <View style={[styles.wrap, style]}>
      <Image
        source={source}
        style={{width, height}}
        resizeMode="contain"
        accessibilityRole="image"
        accessibilityLabel={BRAND_ALT}
      />
    </View>
  );
}

function BrandLogoFollowTheme({
  variant,
  size,
  style,
}: Omit<BrandLogoMarkProps, 'tone'>) {
  const theme = useThemeColors();
  return (
    <BrandLogoMark
      variant={variant}
      size={size}
      tone={theme.dark ? 'dark' : 'light'}
      style={style}
    />
  );
}

export function BrandLogo({
  variant = 'complete',
  size = 'md',
  tone,
  style,
}: BrandLogoProps) {
  // Explicit tone avoids useApp during CacheProvider splash (before AppProvider).
  if (tone) {
    return (
      <BrandLogoMark variant={variant} size={size} tone={tone} style={style} />
    );
  }
  return (
    <BrandLogoFollowTheme variant={variant} size={size} style={style} />
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'flex-start',
  },
});
