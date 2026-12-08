import React, {useEffect, useRef} from 'react';
import {
  Animated,
  Dimensions,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import {radii, spacing, useThemeColors} from '../../theme';

const HERO_HEIGHT = Math.min(Dimensions.get('window').height * 0.36, 300);

export function SkeletonBlock({
  width,
  height,
  style,
  radius = radii.sm,
}: {
  width?: number | `${number}%` | 'auto';
  height: number;
  style?: ViewStyle;
  radius?: number;
}) {
  const theme = useThemeColors();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width: width ?? '100%',
          height,
          borderRadius: radius,
          backgroundColor: theme.dark
            ? 'rgba(255,255,255,0.08)'
            : theme.cream,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function TripCardSkeleton() {
  return (
    <View style={styles.card}>
      <SkeletonBlock height={160} radius={radii.md} />
      <View style={styles.cardBody}>
        <SkeletonBlock height={12} width="35%" />
        <SkeletonBlock height={18} width="78%" style={styles.gapSm} />
        <SkeletonBlock height={12} width="55%" style={styles.gapSm} />
      </View>
    </View>
  );
}

export function TripListSkeleton({count = 3}: {count?: number}) {
  return (
    <View style={styles.list}>
      {Array.from({length: count}).map((_, i) => (
        <TripCardSkeleton key={i} />
      ))}
    </View>
  );
}

/** Matches HeroCarousel slide dimensions to avoid layout shift. */
export function HeroCarouselSkeleton() {
  return (
    <View style={styles.heroWrap}>
      <SkeletonBlock height={HERO_HEIGHT} radius={radii.lg} />
      <View style={styles.heroProgress}>
        <SkeletonBlock height={3} width={48} radius={radii.pill} />
        <SkeletonBlock height={3} width={48} radius={radii.pill} />
        <SkeletonBlock height={3} width={48} radius={radii.pill} />
      </View>
    </View>
  );
}

/** Matches Home featured drive banner (280px). */
export function HomeFeaturedSkeleton() {
  return (
    <View style={styles.featuredWrap}>
      <SkeletonBlock height={280} radius={radii.lg} />
    </View>
  );
}

export function ProgressSkeleton() {
  return (
    <View style={styles.pad}>
      <SkeletonBlock height={10} width="40%" />
      <SkeletonBlock height={28} width="70%" style={styles.gapMd} />
      <SkeletonBlock height={14} width="90%" style={styles.gapSm} />
      <View style={styles.statsRow}>
        <SkeletonBlock height={72} width="31%" radius={radii.md} />
        <SkeletonBlock height={72} width="31%" radius={radii.md} />
        <SkeletonBlock height={72} width="31%" radius={radii.md} />
      </View>
      <SkeletonBlock height={16} width="45%" style={styles.gapLg} />
      <SkeletonBlock height={120} radius={radii.md} style={styles.gapSm} />
      <SkeletonBlock height={16} width="50%" style={styles.gapLg} />
      {Array.from({length: 4}).map((_, i) => (
        <SkeletonBlock
          key={i}
          height={44}
          radius={radii.sm}
          style={styles.gapSm}
        />
      ))}
    </View>
  );
}

export function CalendarSkeleton() {
  return (
    <View style={styles.pad}>
      <View style={styles.calHeader}>
        <SkeletonBlock height={24} width={24} radius={12} />
        <SkeletonBlock height={18} width="40%" />
        <SkeletonBlock height={24} width={24} radius={12} />
      </View>
      <View style={styles.weekRow}>
        {Array.from({length: 7}).map((_, i) => (
          <SkeletonBlock key={i} height={12} width={18} />
        ))}
      </View>
      {Array.from({length: 5}).map((_, row) => (
        <View key={row} style={styles.weekRow}>
          {Array.from({length: 7}).map((_, col) => (
            <SkeletonBlock key={col} height={36} width={36} radius={18} />
          ))}
        </View>
      ))}
      <SkeletonBlock height={80} radius={radii.md} style={styles.gapLg} />
      <SkeletonBlock height={80} radius={radii.md} style={styles.gapSm} />
    </View>
  );
}

/** Compact placeholders for the calendar day schedule strip. */
export function CalendarDaySkeleton() {
  return (
    <View style={{gap: spacing.sm, marginVertical: spacing.md}}>
      <SkeletonBlock height={72} radius={radii.md} />
      <SkeletonBlock height={72} radius={radii.md} />
    </View>
  );
}

export function MarshallHubSkeleton() {
  return (
    <View style={styles.pad}>
      <SkeletonBlock height={10} width="35%" />
      <SkeletonBlock height={26} width="60%" style={styles.gapMd} />
      <SkeletonBlock height={48} radius={radii.sm} style={styles.gapMd} />
      {Array.from({length: 3}).map((_, i) => (
        <View key={i} style={styles.hubCard}>
          <SkeletonBlock height={14} width="55%" />
          <SkeletonBlock height={12} width="40%" style={styles.gapSm} />
          <SkeletonBlock height={12} width="70%" style={styles.gapSm} />
        </View>
      ))}
    </View>
  );
}

export function TripDetailsSkeleton() {
  return (
    <View>
      <SkeletonBlock height={280} radius={0} />
      <View style={styles.pad}>
        <SkeletonBlock height={12} width="30%" />
        <SkeletonBlock height={26} width="80%" style={styles.gapMd} />
        <SkeletonBlock height={14} width="60%" style={styles.gapSm} />
        <SkeletonBlock height={100} radius={radii.md} style={styles.gapLg} />
        <SkeletonBlock height={48} radius={radii.sm} style={styles.gapMd} />
      </View>
    </View>
  );
}

export function MediaManageSkeleton() {
  return (
    <View style={styles.pad}>
      <SkeletonBlock height={180} radius={radii.md} />
      <SkeletonBlock height={16} width="40%" style={styles.gapLg} />
      <View style={styles.mediaGrid}>
        {Array.from({length: 6}).map((_, i) => (
          <SkeletonBlock
            key={i}
            height={96}
            width="31%"
            radius={radii.sm}
          />
        ))}
      </View>
    </View>
  );
}

export function MembersSearchSkeleton() {
  return (
    <View style={styles.list}>
      {Array.from({length: 6}).map((_, i) => (
        <View key={i} style={styles.memberRow}>
          <SkeletonBlock height={44} width={44} radius={22} />
          <View style={styles.memberText}>
            <SkeletonBlock height={14} width="55%" />
            <SkeletonBlock height={12} width="35%" style={styles.gapSm} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  list: {
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  card: {
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  cardBody: {
    paddingTop: spacing.sm,
  },
  heroWrap: {
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  heroProgress: {
    flexDirection: 'row',
    gap: 6,
    marginTop: spacing.sm,
  },
  featuredWrap: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  gapSm: {marginTop: spacing.sm},
  gapMd: {marginTop: spacing.md},
  gapLg: {marginTop: spacing.lg},
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  hubCard: {
    marginTop: spacing.md,
    paddingVertical: spacing.md,
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  memberText: {
    flex: 1,
  },
});
