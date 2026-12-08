import React from 'react';
import {
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {spacing, typography, useThemeColors} from '../theme';
import {Sponsor} from '../types';
import {brandLogoPaths} from '../data/brandLogoPaths';
import {SponsorBrandMark} from './SponsorBrandMark';

interface SponsorsStripProps {
  sponsors: Sponsor[];
}

function isRemoteLogo(logo: string | undefined): boolean {
  if (!logo) return false;
  return /^https?:\/\//i.test(logo) || logo.startsWith('/');
}

export function SponsorsStrip({sponsors}: SponsorsStripProps) {
  const theme = useThemeColors();

  if (!sponsors.length) {
    return null;
  }

  const openSponsor = async (sponsor: Sponsor) => {
    if (!sponsor.url) {
      return;
    }
    await Linking.openURL(sponsor.url);
  };

  return (
    <View style={[styles.wrap, {paddingHorizontal: spacing.lg}]}>
      <View style={styles.grid}>
        {sponsors.map(sponsor => {
          const tappable = Boolean(sponsor.url);
          const logo = sponsor.logo?.trim() || '';
          const remote = isRemoteLogo(logo);
          const slug = logo.toLowerCase();
          const hasBrandPath = Boolean(brandLogoPaths[slug]);

          return (
            <Pressable
              key={sponsor.id}
              disabled={!tappable}
              onPress={() => openSponsor(sponsor)}
              style={({pressed}) => [
                styles.cell,
                {
                  borderColor: theme.border,
                  backgroundColor: theme.surface,
                  opacity: pressed && tappable ? 0.78 : 1,
                },
              ]}
              accessibilityRole={tappable ? 'link' : 'text'}
              accessibilityLabel={sponsor.name}>
              {remote ? (
                <Image
                  source={{uri: logo, cache: 'force-cache'}}
                  style={styles.logoImage}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
              ) : hasBrandPath ? (
                <SponsorBrandMark
                  slug={slug}
                  color={theme.text}
                  width={118}
                  height={42}
                />
              ) : (
                <Text
                  style={[styles.nameFallback, {color: theme.text}]}
                  numberOfLines={2}>
                  {sponsor.name}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.xxl,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  cell: {
    width: '48.5%',
    height: 92,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  logoImage: {
    width: '100%',
    height: 56,
  },
  nameFallback: {
    ...typography.label,
    textAlign: 'center',
    letterSpacing: 0.6,
  },
});
