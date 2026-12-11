import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ImageBackground,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {CompositeNavigationProp, useNavigation, useRoute} from '@react-navigation/native';
import {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RouteProp} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  AdventureCarousel,
  AppHeader,
  CategoryBadges,
  EmptyState,
  ErrorState,
  HeroCarousel,
  HeroCarouselSkeleton,
  HomeFeaturedSkeleton,
  TripListSkeleton,
  RemoteImage,
  Screen,
  SectionHeader,
  SponsorsStrip,
} from '../../components';
import {
  fetchHome,
  fetchTripCategories,
  fetchTrips,
  TripCategoryCatalogItem,
} from '../../api/keepersApi';
import {HomeAnnouncement} from '../../types';
import {
  ALL_TRIPS_CATEGORY_VISUAL,
  TRIP_CATEGORIES,
  TRIP_CATEGORY_VISUAL,
  fallbackImageForCategoryCode,
} from '../../constants/tripCategories';
import {useApp} from '../../context/AppContext';
import {
  MainTabParamList,
  RootStackParamList,
} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';
import {HeroSlide, Trip} from '../../types';
import {
  formatTripCardDate,
  isUpcomingDiscoverable,
} from '../../utils/tripPresentation';

type DiscoverCategory = {
  key: string;
  code: string | null;
  name: string;
  eyebrow: string;
  imageSource: ImageSourcePropType;
  remoteUrl?: string | null;
};

type HomeNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Discover'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type DiscoverRoute = RouteProp<MainTabParamList, 'Discover'>;

const TAB_BAR_HEIGHT = 64;
const TAB_BAR_MIN_OFFSET = 10;

export function HomeScreen() {
  const navigation = useNavigation<HomeNavigation>();
  const route = useRoute<DiscoverRoute>();
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();
  const {
    trips,
    heroSlides,
    sponsors,
    tripsReady,
    heroReady,
    homeError,
    retryHomeData,
    user,
  } = useApp();

  const [welcomeLine, setWelcomeLine] = useState<string | null>(null);
  const [membershipNumber, setMembershipNumber] = useState<string | null>(null);
  const [announcements, setAnnouncements] = useState<HomeAnnouncement[]>([]);
  const [stats, setStats] = useState<{
    completedTrips: number;
    upcomingRegistrations: number;
  } | null>(null);
  const [showAnnouncements, setShowAnnouncements] = useState(true);
  const [showSponsors, setShowSponsors] = useState(true);
  const [showStats, setShowStats] = useState(true);
  const [showFeatured, setShowFeatured] = useState(true);

  const initialCategory = route.params?.category || null;
  const [activeCategory, setActiveCategory] = useState<string | null>(
    initialCategory,
  );
  const [activeCategoryCode, setActiveCategoryCode] = useState<string | null>(
    null,
  );
  const [catalog, setCatalog] = useState<TripCategoryCatalogItem[]>([]);
  const [filteredTrips, setFilteredTrips] = useState<Trip[] | null>(null);
  const [filterLoading, setFilterLoading] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.category) {
      setActiveCategory(route.params.category);
    }
  }, [route.params?.category]);

  useEffect(() => {
    let cancelled = false;
    void fetchTripCategories()
      .then(items => {
        if (!cancelled) setCatalog(items);
      })
      .catch(() => {
        if (!cancelled) setCatalog([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchHome()
      .then(home => {
        if (cancelled) return;
        const greeting = home.welcome?.greeting || 'Welcome';
        const name =
          home.welcome?.firstName || user.firstName || user.username || '';
        setWelcomeLine(name ? `${greeting}, ${name}` : greeting);
        setMembershipNumber(home.welcome?.membershipNumber || null);
        setAnnouncements(home.announcements || []);
        setStats({
          completedTrips: home.stats?.completedTrips ?? user.completedTrips ?? 0,
          upcomingRegistrations: home.stats?.upcomingRegistrations ?? 0,
        });
        setShowAnnouncements(home.sectionVisibility?.showAnnouncements !== false);
        setShowSponsors(home.sectionVisibility?.showSponsors !== false);
        setShowStats(home.sectionVisibility?.showStats !== false);
        setShowFeatured(home.sectionVisibility?.showFeatured !== false);
      })
      .catch(() => {
        if (!cancelled) {
          const hour = new Date().getHours();
          const greeting =
            hour < 12
              ? 'Good morning'
              : hour < 18
                ? 'Good afternoon'
                : 'Good evening';
          setWelcomeLine(
            user.firstName ? `${greeting}, ${user.firstName}` : greeting,
          );
          setMembershipNumber(user.membershipNumber || null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user.firstName, user.username, user.completedTrips, user.membershipNumber]);

  const discoverCategories = useMemo<DiscoverCategory[]>(() => {
    if (catalog.length > 0) {
      return catalog.map(item => {
        const fallbackName = item.name as keyof typeof TRIP_CATEGORY_VISUAL;
        const local = TRIP_CATEGORY_VISUAL[fallbackName];
        return {
          key: item.code || item.name,
          code: item.code || null,
          name: item.name,
          eyebrow:
            item.eyebrow ||
            local?.eyebrow ||
            item.code?.replace(/_/g, ' ') ||
            'Category',
          imageSource:
            local?.image || fallbackImageForCategoryCode(item.code),
          remoteUrl: item.imageUrl || null,
        };
      });
    }
    return TRIP_CATEGORIES.map(name => {
      const visual = TRIP_CATEGORY_VISUAL[name];
      return {
        key: visual.code || name,
        code: visual.code || null,
        name,
        eyebrow: visual.eyebrow,
        imageSource: visual.image,
        remoteUrl: null,
      };
    });
  }, [catalog]);

  const loadCategory = useCallback(
    async (categoryName: string | null, categoryCode?: string | null) => {
      if (!categoryName) {
        setFilteredTrips(null);
        setFilterError(null);
        return;
      }
      setFilterLoading(true);
      setFilterError(null);
      try {
        const items = await fetchTrips({
          category: categoryCode || categoryName,
        });
        setFilteredTrips(items);
      } catch (err) {
        setFilterError(
          err instanceof Error ? err.message : 'Unable to filter drives.',
        );
        setFilteredTrips(null);
      } finally {
        setFilterLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadCategory(activeCategory, activeCategoryCode);
  }, [activeCategory, activeCategoryCode, loadCategory]);

  const upcoming = useMemo(() => {
    if (!activeCategory) {
      return trips.filter(trip => isUpcomingDiscoverable(trip));
    }

    const matchesCategory = (trip: Trip) => {
      const cats =
        trip.categories?.length > 0
          ? trip.categories
          : trip.category
            ? [trip.category]
            : [];
      return (
        cats.includes(activeCategory) ||
        (activeCategoryCode
          ? cats.some(c =>
              String(c).toLowerCase().includes(activeCategoryCode),
            )
          : false)
      );
    };

    // Prefer API category results, but also include locally cached trips that
    // already carry this category (covers denormalized / assignment gaps).
    const byId = new Map<string, Trip>();
    for (const trip of filteredTrips || []) {
      byId.set(trip.id, trip);
    }
    for (const trip of trips) {
      if (matchesCategory(trip) && !byId.has(trip.id)) {
        byId.set(trip.id, trip);
      }
    }
    return Array.from(byId.values()).filter(trip =>
      isUpcomingDiscoverable(trip),
    );
  }, [activeCategory, filteredTrips, trips]);

  const featured = showFeatured ? upcoming[0] || null : null;
  const rest = featured ? upcoming.slice(1) : upcoming;

  const onSlidePress = (slide: HeroSlide) => {
    if (slide.tripId) {
      navigation.navigate('TripDetails', {tripId: slide.tripId});
    }
  };

  const onRetryHome = useCallback(() => {
    void retryHomeData().catch(() => undefined);
  }, [retryHomeData]);

  const tabClearance =
    TAB_BAR_HEIGHT + Math.max(insets.bottom, TAB_BAR_MIN_OFFSET) + spacing.md;

  const showHeroSkeleton = !activeCategory && !heroReady && !homeError;
  const showHero = !activeCategory && heroReady && heroSlides.length > 0;

  const showDefaultTripsLoading = !activeCategory && !tripsReady && !homeError;
  const showDefaultTripsError = !activeCategory && !tripsReady && Boolean(homeError);

  return (
    <Screen scroll padded={false} edges={['top']}>
      <AppHeader />

      <View style={styles.introPad}>
        <Text style={[styles.welcome, {color: theme.textMuted}]}>
          {welcomeLine || 'Welcome'}
        </Text>
        <Text style={[styles.headline, {color: theme.text}]}>
          Keepers Adventures
        </Text>
        {membershipNumber ? (
          <Text style={[styles.memberNo, {color: theme.textMuted}]}>
            Member {membershipNumber}
            {user.membership ? ` · ${user.membership}` : ''}
          </Text>
        ) : user.membership ? (
          <Text style={[styles.memberNo, {color: theme.textMuted}]}>
            {user.membership}
          </Text>
        ) : null}
        <View style={styles.quickActions}>
          <Pressable
            onPress={() => navigation.navigate('Trips')}
            style={({pressed}) => [
              styles.quickChip,
              pressed && {opacity: 0.85},
            ]}>
            <Text style={styles.quickChipLabel}>Adventures</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Garage')}
            style={({pressed}) => [
              styles.quickChip,
              pressed && {opacity: 0.85},
            ]}>
            <Text style={styles.quickChipLabel}>My Garage</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('ExplorerMap')}
            style={({pressed}) => [
              styles.quickChip,
              pressed && {opacity: 0.85},
            ]}>
            <Text style={styles.quickChipLabel}>Explorer Map</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('AdventureRadar')}
            style={({pressed}) => [
              styles.quickChip,
              pressed && {opacity: 0.85},
            ]}>
            <Text style={styles.quickChipLabel}>Radar</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Sponsors')}
            style={({pressed}) => [
              styles.quickChip,
              pressed && {opacity: 0.85},
            ]}>
            <Text style={styles.quickChipLabel}>Sponsors</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('CommunityFeed')}
            style={({pressed}) => [
              styles.quickChip,
              pressed && {opacity: 0.85},
            ]}>
            <Text style={styles.quickChipLabel}>Community</Text>
          </Pressable>
        </View>
      </View>

      {showHeroSkeleton ? <HeroCarouselSkeleton /> : null}
      {showHero ? (
        <HeroCarousel slides={heroSlides} onPressSlide={onSlidePress} />
      ) : null}

      {showStats && stats ? (
        <View style={styles.sectionPad}>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.completedTrips}</Text>
              <Text style={[styles.statLabel, {color: theme.textMuted}]}>
                Completed
              </Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {stats.upcomingRegistrations}
              </Text>
              <Text style={[styles.statLabel, {color: theme.textMuted}]}>
                Upcoming
              </Text>
            </View>
            <Pressable
              style={styles.statCard}
              onPress={() => navigation.navigate('MyProgress')}>
              <Text style={styles.statValue}>Level</Text>
              <Text style={[styles.statLabel, {color: theme.textMuted}]}>
                Progress
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {showAnnouncements && announcements.length > 0 ? (
        <View style={styles.sectionPad}>
          <SectionHeader title="Announcements" />
          {announcements.slice(0, 3).map(item => (
            <View key={item.id} style={styles.announceCard}>
              <Text style={[styles.announceTitle, {color: theme.text}]}>
                {item.title}
              </Text>
              <Text
                style={[styles.announceBody, {color: theme.textMuted}]}
                numberOfLines={3}>
                {item.body}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.sectionPad}>
        <SectionHeader title="Categories" />
        <View style={styles.categoryGrid}>
          <Pressable
            onPress={() => {
              setActiveCategory(null);
              setActiveCategoryCode(null);
            }}
            style={({pressed}) => [
              surfaces.media,
              styles.categoryTile,
              styles.categoryTileWide,
              pressed && styles.categoryTilePressed,
              !activeCategory && styles.categoryTileActive,
            ]}>
            <ImageBackground
              source={ALL_TRIPS_CATEGORY_VISUAL.image}
              style={styles.categoryImageFill}
              imageStyle={styles.categoryImageCover}
              resizeMode="cover">
              <View style={styles.categoryVeil} />
              <View style={styles.categoryScrim} />
              <View style={styles.categoryCopy}>
                <Text style={styles.categoryEyebrow}>
                  {ALL_TRIPS_CATEGORY_VISUAL.eyebrow}
                </Text>
                <Text style={styles.categoryLabel}>
                  {ALL_TRIPS_CATEGORY_VISUAL.label}
                </Text>
              </View>
              {!activeCategory ? (
                <View style={styles.categoryActiveMark} />
              ) : null}
            </ImageBackground>
          </Pressable>

          {discoverCategories.map(category => {
            const active = activeCategory === category.name;
            const source = category.remoteUrl
              ? {uri: category.remoteUrl}
              : category.imageSource;
            return (
              <Pressable
                key={category.key}
                onPress={() => {
                  setActiveCategory(category.name);
                  setActiveCategoryCode(category.code);
                }}
                style={({pressed}) => [
                  surfaces.media,
                  styles.categoryTile,
                  pressed && styles.categoryTilePressed,
                  active && styles.categoryTileActive,
                ]}>
                <ImageBackground
                  source={source}
                  style={styles.categoryImageFill}
                  imageStyle={styles.categoryImageCover}
                  resizeMode="cover">
                  <View style={styles.categoryVeil} />
                  <View style={styles.categoryScrim} />
                  <View style={styles.categoryCopy}>
                    <Text style={styles.categoryEyebrow}>
                      {category.eyebrow}
                    </Text>
                    <Text style={styles.categoryLabel}>{category.name}</Text>
                  </View>
                  {active ? <View style={styles.categoryActiveMark} /> : null}
                </ImageBackground>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionPad}>
        <SectionHeader
          title={activeCategory || 'All Trips'}
          actionLabel="Calendar & my drives"
          onAction={() => navigation.navigate('Trips')}
        />
      </View>

      {activeCategory && filterLoading ? (
        <View style={styles.sectionPad}>
          <TripListSkeleton count={2} />
        </View>
      ) : activeCategory && filterError ? (
        <View style={styles.sectionPad}>
          <ErrorState
            title="Could not load category"
            message={filterError}
            actionLabel="Retry"
            onAction={() =>
              void loadCategory(activeCategory, activeCategoryCode)
            }
          />
        </View>
      ) : showDefaultTripsLoading ? (
        <>
          <HomeFeaturedSkeleton />
          <View style={styles.sectionPad}>
            <TripListSkeleton count={2} />
          </View>
        </>
      ) : showDefaultTripsError ? (
        <View style={styles.sectionPad}>
          <ErrorState
            title="Could not load drives"
            message={homeError || 'Please try again.'}
            actionLabel="Retry"
            onAction={onRetryHome}
          />
        </View>
      ) : featured ? (
        <Pressable
          onPress={() =>
            navigation.navigate('TripDetails', {tripId: featured.id})
          }
          style={({pressed}) => [
            surfaces.media,
            styles.featured,
            pressed && {opacity: 0.92},
          ]}>
          <RemoteImage uri={featured.coverImage} style={StyleSheet.absoluteFill} />
          <View style={styles.featuredVeil} />
          <View style={styles.featuredCopy}>
            <CategoryBadges
              categories={featured.categories}
              category={featured.category || activeCategory}
              maxVisible={2}
              style={styles.featuredBadges}
            />
            <Text style={styles.featuredTitle}>{featured.title}</Text>
            <Text style={styles.featuredMeta}>
              {formatTripCardDate(featured.date, featured.time)}
              {'  ·  '}
              {featured.destination}
            </Text>
            <View style={styles.featuredCta}>
              <Text style={styles.featuredCtaLabel}>View details</Text>
            </View>
          </View>
        </Pressable>
      ) : (
        <View style={styles.sectionPad}>
          <EmptyState
            title="No upcoming drives"
            message={
              activeCategory
                ? `No published ${activeCategory} right now.`
                : 'New adventures will appear here when published.'
            }
            actionLabel={activeCategory ? 'Show all' : undefined}
            onAction={
              activeCategory ? () => setActiveCategory(null) : undefined
            }
          />
        </View>
      )}

      {!filterLoading && !filterError && !showDefaultTripsLoading && !showDefaultTripsError && rest.length > 0 ? (
        <AdventureCarousel
          trips={rest}
          onPressTrip={tripId =>
            navigation.navigate('TripDetails', {tripId})
          }
        />
      ) : null}

      {showSponsors && sponsors.length > 0 ? (
        <View style={styles.sponsorsBlock}>
          <View style={styles.sectionPad}>
            <SectionHeader
              title="Our sponsors"
              actionLabel="View all"
              onAction={() => navigation.navigate('Sponsors')}
            />
          </View>
          <SponsorsStrip sponsors={sponsors} />
        </View>
      ) : null}

      <View style={{height: tabClearance}} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  introPad: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  welcome: {
    ...typography.caption,
    marginBottom: 4,
  },
  headline: {
    ...typography.hero,
    fontSize: 28,
  },
  memberNo: {
    ...typography.caption,
    marginTop: 4,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  quickChip: {
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,107,0,0.45)',
    backgroundColor: 'rgba(255,107,0,0.12)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  quickChipLabel: {
    color: '#FF6B00',
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: spacing.md,
  },
  statValue: {
    color: '#FF6B00',
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    ...typography.caption,
    marginTop: 4,
  },
  announceCard: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  announceTitle: {
    ...typography.title,
    marginBottom: 4,
  },
  announceBody: {
    ...typography.caption,
    lineHeight: 18,
  },
  sectionPad: {
    paddingHorizontal: spacing.lg,
  },
  sponsorsBlock: {
    marginTop: spacing.lg,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  categoryTile: {
    width: '48%',
    flexGrow: 1,
    height: 156,
  },
  categoryTileWide: {
    width: '100%',
    height: 176,
  },
  categoryTilePressed: {
    opacity: 0.92,
    transform: [{scale: 0.985}],
  },
  categoryTileActive: {
    borderWidth: 1.5,
    borderColor: colors.orange,
  },
  categoryImageFill: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
  },
  categoryImageCover: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  categoryVeil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(17,17,16,0.28)',
  },
  categoryScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '68%',
    backgroundColor: 'rgba(17,17,16,0.72)',
  },
  categoryCopy: {
    zIndex: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  categoryEyebrow: {
    ...typography.label,
    color: colors.cream,
    letterSpacing: 1.8,
    marginBottom: 6,
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 4,
  },
  categoryLabel: {
    ...typography.hero,
    color: colors.ivory,
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: 1.1,
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 5,
  },
  categoryActiveMark: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    zIndex: 3,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.orange,
  },
  clearFilter: {
    ...typography.caption,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: spacing.md,
  },
  featured: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    height: 280,
  },
  featuredVeil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(18,18,18,0.42)',
  },
  featuredCopy: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
  },
  featuredBadges: {
    marginBottom: spacing.xs,
  },
  featuredTitle: {
    color: colors.ivory,
    ...typography.hero,
    fontSize: 28,
  },
  featuredMeta: {
    color: colors.cream,
    ...typography.subtitle,
    marginTop: spacing.xs,
  },
  featuredCta: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: colors.orange,
  },
  featuredCtaLabel: {
    ...typography.button,
    color: colors.white,
    fontSize: 13,
  },
});
