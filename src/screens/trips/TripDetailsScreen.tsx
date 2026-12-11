import React, {useEffect, useMemo, useState} from 'react';
import {
  Dimensions,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {showAlert, showToast} from '../../alerts';
import {
  Avatar,
  BackHeader,
  BusyOverlay,
  Button,
  CategoryBadges,
  ConfirmModal,
  ConvoySection,
  ErrorState,
  Icon,
  TripDetailsSkeleton,
  RemoteImage,
  Screen,
  StatusPill,
  VehicleReadinessSheet,
  VideoPlayer,
} from '../../components';
import {
  fetchReviewEligibility,
  fetchTripReviewSummary,
  fetchTripReviews,
  fetchTripConvoy,
  fetchTripWeather,
} from '../../api/keepersApi';
import {TripConvoy} from '../../utils/convoyOrder';
import {useApp} from '../../context/AppContext';
import {useCachedTrip} from '../../hooks/useCachedQueries';
import {usePullToRefresh} from '../../hooks/usePullToRefresh';
import {
  goBackSafely,
  parentsFor,
  useNestedHardwareBack,
} from '../../navigation/backNavigation';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';
import {Participant, Trip} from '../../types';
import {
  openTripGroupChat,
  openTripPrivateChat,
} from '../../chat/chatApi';
import {openTripInCalendar} from '../../utils/calendar';
import {openInMaps} from '../../utils/mapsLinks';
import {
  canJoinTrip,
  discoveryStatus,
  discoveryStatusLabel,
  formatCapacity,
  formatSpotsLeft,
  formatTripDate,
  isCompletedAdventure,
  isTripCancelled,
  isTripFull,
} from '../../utils/tripPresentation';

type TripWeather = Awaited<ReturnType<typeof fetchTripWeather>>;

type Props = NativeStackScreenProps<RootStackParamList, 'TripDetails'>;

const HERO_HEIGHT = Math.min(Dimensions.get('window').height * 0.58, 520);

function evaluateEligibility(
  trip: Trip,
  membershipRank: number | null | undefined,
  completedTrips: number,
) {
  const requiredRank = trip.requiredMembershipRank;
  if (
    requiredRank != null &&
    (membershipRank == null || membershipRank < requiredRank)
  ) {
    return {
      eligible: false,
      message: `Requires ${trip.requiredMembership} driving level or higher.`,
    };
  }
  if (completedTrips < trip.minTripsRequired) {
    return {
      eligible: false,
      message: `Requires ${trip.minTripsRequired} completed trips. You have ${completedTrips}.`,
    };
  }
  return {eligible: true, message: ''};
}

export function TripDetailsScreen({navigation, route}: Props) {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  useNestedHardwareBack(navigation, parentsFor('TripDetails', route.params));
  const [convoy, setConvoy] = useState<TripConvoy | null>(null);
  const [reviewInvite, setReviewInvite] = useState<{
    canReviewTrip: boolean;
    myTripReview: unknown;
    pendingMarshalls: number;
  } | null>(null);
  const [reviewSummary, setReviewSummary] = useState<{
    reviewCount: number;
    averageRating: number | null;
  } | null>(null);
  const [publishedReviews, setPublishedReviews] = useState<
    Array<{
      id: string;
      overallRating: number;
      comment?: string | null;
      createdAt: string;
      reviewer: {name: string};
    }>
  >([]);
  const [convoyLoading, setConvoyLoading] = useState(false);
  const [convoyError, setConvoyError] = useState<string | null>(null);
  const {
    getTrip,
    joinTrip,
    cancelRegistration,
    user,
    upsertLocalTrip,
    hasPermission,
  } = useApp();
  const cached = getTrip(route.params.tripId);
  const tripQuery = useCachedTrip(route.params.tripId, cached);
  const trip = tripQuery.data || cached;
  const loadError =
    !trip && tripQuery.isError
      ? tripQuery.error instanceof Error
        ? tripQuery.error.message
        : 'Unable to load this trip.'
      : null;
  const loading = !trip && tripQuery.isLoading;

  useEffect(() => {
    if (tripQuery.data) {
      upsertLocalTrip(tripQuery.data);
    }
  }, [tripQuery.data, upsertLocalTrip]);

  const loadConvoy = async (tripId: string) => {
    setConvoyLoading(true);
    setConvoyError(null);
    try {
      const data = await fetchTripConvoy(tripId);
      setConvoy(data);
    } catch (err) {
      setConvoyError(
        err && typeof err === 'object' && 'message' in err
          ? String((err as {message: string}).message)
          : 'Unable to load convoy.',
      );
    } finally {
      setConvoyLoading(false);
    }
  };

  useEffect(() => {
    if (!trip?.id) {
      setConvoy(null);
      return;
    }
    void loadConvoy(trip.id);
  }, [trip?.id]);

  const loadReviews = async (tripId: string, isCompleted: boolean) => {
    try {
      const [summary, list] = await Promise.all([
        fetchTripReviewSummary(tripId),
        fetchTripReviews(tripId),
      ]);
      setReviewSummary({
        reviewCount: summary.reviewCount,
        averageRating: summary.averageRating,
      });
      setPublishedReviews(list.items || []);
      if (isCompleted) {
        const eligibility = await fetchReviewEligibility(tripId);
        setReviewInvite({
          canReviewTrip: eligibility.canReviewTrip,
          myTripReview: eligibility.myTripReview,
          pendingMarshalls: (eligibility.marshalls || []).filter(m => m.canReview)
            .length,
        });
      } else {
        setReviewInvite(null);
      }
    } catch {
      // Reviews are additive — trip details still work if this fails.
    }
  };

  useEffect(() => {
    if (!trip?.id) return;
    void loadReviews(trip.id, isCompletedAdventure(trip));
  }, [trip?.id, trip?.status]);

  const {refreshing, onRefresh} = usePullToRefresh(async () => {
    await tripQuery.refetch();
    if (trip?.id) {
      await loadConvoy(trip.id);
      await loadReviews(trip.id, isCompletedAdventure(trip));
    }
  });

  const [membersOpen, setMembersOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [readinessSelectedIds, setReadinessSelectedIds] = useState<string[]>(
    [],
  );
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeVideoUri, setActiveVideoUri] = useState<string | null>(null);
  const [weather, setWeather] = useState<TripWeather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const eligibility = useMemo(() => {
    if (!trip) {
      return {eligible: false, message: ''};
    }
    return evaluateEligibility(
      trip,
      user.membershipRank,
      user.completedTrips,
    );
  }, [trip, user.completedTrips, user.membership]);

  const tripVideoKey = (trip?.videos || []).join('|');
  useEffect(() => {
    const videos = tripVideoKey ? tripVideoKey.split('|') : [];
    if (videos.length === 0) {
      setActiveVideoUri(null);
      return;
    }
    setActiveVideoUri(prev =>
      prev && videos.includes(prev) ? prev : videos[0],
    );
  }, [tripVideoKey]);

  useEffect(() => {
    if (!trip?.id) {
      setWeather(null);
      return;
    }
    let cancelled = false;
    setWeatherLoading(true);
    fetchTripWeather(trip.id)
      .then(data => {
        if (!cancelled) setWeather(data);
      })
      .catch(() => {
        if (!cancelled) {
          setWeather({
            available: false,
            kind: null,
            summary: null,
            date: trip.date || null,
            locationLabel: trip.location?.label || trip.destination || null,
            temperatureMaxC: null,
            temperatureMinC: null,
            precipitationProbability: null,
            weatherLabel: null,
            message: 'Weather forecast is temporarily unavailable.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setWeatherLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [trip?.id, trip?.date, trip?.destination, trip?.location?.label]);

  if (loading && !trip) {
    return (
      <Screen scroll>
        <BackHeader title="Adventures" hardwareBack={false} />
        <TripDetailsSkeleton />
      </Screen>
    );
  }

  if (!trip) {
    return (
      <Screen scroll>
        <BackHeader title="Adventures" hardwareBack={false} />
        <ErrorState
          title="Trip unavailable"
          message={loadError || 'This adventure could not be found.'}
          actionLabel="Retry"
          onAction={() => {
            tripQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  const isRegistered =
    trip.status === 'registered' ||
    trip.status === 'pending' ||
    trip.status === 'waitlist';

  const isFull = isTripFull(trip);
  const isPast = isCompletedAdventure(trip);
  const isCancelled = isTripCancelled(trip);
  const joinAllowed =
    canJoinTrip(trip) && eligibility.eligible && !isRegistered;
  const statusLabel = discoveryStatusLabel(discoveryStatus(trip));
  const onShare = async () => {
    try {
      await Share.share({
        title: trip.title,
        message: `${trip.title}\n${formatTripDate(trip.date, trip.time)}\n${trip.destination}`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const onCallOrganizer = () => {
    const phone = trip.organizer.phone.replace(/\s+/g, '');
    Linking.openURL(`tel:${phone}`).catch(() => {
      setActionError('Unable to place a call on this device.');
    });
  };

  const onAddToCalendar = async () => {
    if (!trip) return;
    const result = await openTripInCalendar({
      title: trip.title,
      date: trip.date,
      time: trip.time,
      location: trip.meetingPoint || trip.destination,
      details: trip.description,
    });
    if (!result.ok) {
      showAlert({
        type: 'warning',
        title: 'Calendar',
        message: result.message,
      });
    } else {
      showToast({type: 'success', message: result.message || 'Calendar updated'});
    }
  };

  const onOpenMaps = () => {
    const label =
      trip.location?.label ||
      trip.destination ||
      trip.meetingPoint ||
      'Destination';
    void openInMaps({
      label,
      latitude: trip.location?.latitude,
      longitude: trip.location?.longitude,
    });
  };

  const onJoinContinue = async (payload: {
    requirementIds?: string[];
    vehicleId?: string | null;
    passengersCount?: number;
    childrenCount?: number;
    petsCount?: number;
    campingMode?: 'day' | 'camping' | 'overnight' | null;
    meetingPointNote?: string | null;
    safetyAccepted?: boolean;
    emergencyConfirmed?: boolean;
  }) => {
    const requirementIds = payload.requirementIds || [];
    setReadinessSelectedIds(requirementIds);
    setActionError(null);
    if (!payload.safetyAccepted || !payload.emergencyConfirmed) {
      setActionError('Confirm safety and emergency details to continue.');
      return;
    }
    if (!eligibility.eligible) {
      setActionError(eligibility.message);
      return;
    }
    if (!canJoinTrip(trip) || isFull) {
      setActionError('No places remaining on this adventure.');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const result = await joinTrip(trip.id, payload);
      if (!result.ok) {
        // Keep sheet open and preserve selections on failure
        setActionError(result.message);
        showAlert({
          type: 'warning',
          title: 'Unable to join',
          message: result.message,
        });
        return;
      }
      setJoinOpen(false);
      setReadinessSelectedIds([]);
      navigation.navigate('RegistrationConfirm', {
        tripId: trip.id,
        status: result.status || 'registered',
        message: result.message,
      });
    } finally {
      setBusy(false);
    }
  };

  const ctaLabel = (() => {
    if (isPast) return 'Adventure Completed';
    if (isCancelled) return 'Adventure Cancelled';
    if (trip.status === 'waitlist') return 'On Waiting List';
    if (trip.status === 'registered') return 'Confirmed';
    if (trip.status === 'pending') return 'Pending Approval';
    if (!eligibility.eligible) return 'Not Eligible';
    if (isFull) return 'Fully Booked';
    return 'Join Adventure';
  })();

  return (
    <Screen padded={false} edges={[]}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.root, {backgroundColor: theme.bg}]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.text}
              colors={[theme.text]}
              progressBackgroundColor={theme.surface}
            />
          }>
          <View style={[styles.hero, {height: HERO_HEIGHT}]}>
            <RemoteImage uri={trip.coverImage} style={StyleSheet.absoluteFill} />
            <View style={styles.heroVeil} />
            <View style={styles.heroVeilBottom} />

            <View
              style={[
                styles.heroChrome,
                {paddingTop: insets.top + spacing.sm},
              ]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={() =>
                  goBackSafely(navigation, parentsFor('TripDetails'))
                }
                style={({pressed}) => [
                  styles.chromeBtn,
                  pressed && styles.chromePressed,
                ]}>
                <Icon name="chevron-left" color={colors.ivory} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share trip"
                onPress={onShare}
                style={({pressed}) => [
                  styles.chromeBtn,
                  pressed && styles.chromePressed,
                ]}>
                <Icon name="share" color={colors.ivory} size={20} />
              </Pressable>
            </View>

            <View style={styles.heroCopy}>
              <StatusPill status={trip.status} tone="dark" label={statusLabel} />
              <CategoryBadges
                categories={trip.categories}
                category={trip.category}
                maxVisible={3}
                style={styles.heroCategory}
              />
              <Text style={styles.heroTitle}>{trip.title}</Text>
              <Text style={styles.heroDestination}>{trip.destination}</Text>
            </View>
          </View>

          <View style={styles.infoPanel}>
            <View style={[surfaces.glass, styles.module]}>
              <Text style={[styles.sectionEyebrow, {color: theme.textMuted}]}>
                Description
              </Text>
              <Text style={[styles.descriptionBody, {color: theme.text}]}>
                {trip.description?.trim() ||
                  'No description has been provided for this adventure yet.'}
              </Text>
            </View>

            <View style={[surfaces.glass, styles.module, {marginTop: spacing.md}]}>
              <Text style={[styles.sectionEyebrow, {color: theme.textMuted}]}>
                Drive information
              </Text>
              <InfoRow
                icon="calendar"
                label="Date & start time"
                value={formatTripDate(trip.date, trip.time)}
              />
              <InfoRow
                icon="map-pin"
                label="Meeting point"
                value={trip.meetingPoint || trip.location.label}
              />
              <InfoRow
                icon="globe"
                label="Destination / route"
                value={trip.routeSummary?.trim() || trip.destination}
                actionLabel="Maps"
                onAction={onOpenMaps}
              />
              <InfoRow
                icon="car"
                label="Categories"
                value={
                  (trip.categories?.length
                    ? trip.categories
                    : trip.category
                      ? [trip.category]
                      : []
                  ).join(' · ') ||
                  trip.tripType ||
                  '—'
                }
              />
              <InfoRow
                icon="badge"
                label="Registration"
                value={statusLabel}
              />
              <InfoRow
                icon="users"
                label="Capacity"
                value={formatCapacity(trip)}
                detail={formatSpotsLeft(trip)}
                actionLabel="View"
                onAction={() => setMembersOpen(true)}
              />
              <InfoRow
                icon="badge"
                label="Required level"
                value={trip.requiredMembership}
                detail="Members at this level or higher can join"
              />
              {trip.vehicleRequirements?.trim() ? (
                <InfoRow
                  icon="car"
                  label="Vehicle requirements"
                  value={trip.vehicleRequirements}
                />
              ) : null}
              {trip.instructions?.trim() ? (
                <InfoRow
                  icon="alert"
                  label="Instructions"
                  value={trip.instructions}
                  last
                />
              ) : null}
            </View>

            <Button
              label="Add to Phone Calendar"
              variant="secondary"
              onPress={onAddToCalendar}
              style={{marginTop: spacing.md}}
            />

            {trip.status === 'registered' ||
            trip.organizerId === user.id ||
            hasPermission('trips.manage') ||
            hasPermission('chat.moderate') ? (
              <View style={{marginTop: spacing.md, gap: spacing.sm}}>
                <Button
                  label="Trip group chat"
                  onPress={async () => {
                    try {
                      const convo = await openTripGroupChat(trip.id);
                      navigation.navigate('ChatThread', {
                        conversationId: convo.id,
                        title: trip.title,
                      });
                    } catch (err) {
                      showAlert({
                        type: 'error',
                        title: 'Chat unavailable',
                        message:
                          err && typeof err === 'object' && 'message' in err
                            ? String((err as {message: string}).message)
                            : 'Unable to open group chat.',
                      });
                    }
                  }}
                />
                {trip.status === 'registered' &&
                trip.organizerId &&
                trip.organizerId !== user.id ? (
                  <Button
                    label="Message Ranger"
                    variant="secondary"
                    onPress={async () => {
                      try {
                        const convo = await openTripPrivateChat(trip.id);
                        navigation.navigate('ChatThread', {
                          conversationId: convo.id,
                          title: trip.title,
                        });
                      } catch (err) {
                        showAlert({
                          type: 'error',
                          title: 'Private chat unavailable',
                          message:
                            err && typeof err === 'object' && 'message' in err
                              ? String((err as {message: string}).message)
                              : 'Unable to open private chat.',
                        });
                      }
                    }}
                  />
                ) : null}
              </View>
            ) : null}

            {trip.videos && trip.videos.length > 0 ? (
              <View style={{marginTop: spacing.md, gap: spacing.sm}}>
                {trip.videos.map((url, index) => (
                  <VideoPlayer
                    key={url}
                    uri={url}
                    label={
                      trip.videos!.length === 1
                        ? 'Trip video'
                        : `Trip video ${index + 1}`
                    }
                    active={activeVideoUri === url}
                    onActivate={() => setActiveVideoUri(url)}
                    style={{marginTop: 0}}
                  />
                ))}
              </View>
            ) : null}
          </View>

          {trip.gallery && trip.gallery.length > 0 ? (
            <View style={styles.gallerySection}>
              <Text style={[styles.galleryTitle, {color: theme.text}]}>
                {isPast ? 'Adventure memories' : 'Trip photos'}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryRow}>
                {trip.gallery.map((uri, index) => (
                  <Pressable
                    key={`${uri}-${index}`}
                    onPress={() =>
                      navigation.navigate('GalleryViewer', {
                        images: trip.gallery,
                        index,
                      })
                    }
                    style={[surfaces.media, styles.galleryThumb]}>
                    <RemoteImage uri={uri} style={styles.galleryImage} />
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          <View style={[styles.infoPanel, {paddingTop: 0}]}>
            <View style={[surfaces.glass, styles.module]}>
              <Text style={[styles.sectionEyebrow, {color: theme.textMuted}]}>
                Organising Ranger
              </Text>
              <View style={styles.organizerRow}>
                <Avatar uri={trip.organizer.avatar} size={52} />
                <View style={styles.organizerCopy}>
                  <Text style={[styles.organizerLabel, {color: theme.textMuted}]}>
                    {trip.organizer.role || 'Ranger'}
                  </Text>
                  <Text style={[styles.organizerName, {color: theme.text}]}>
                    {trip.organizer.name}
                  </Text>
                </View>
                {trip.organizer.phone ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Call organizer"
                    onPress={onCallOrganizer}
                    style={({pressed}) => [
                      styles.callBtn,
                      pressed && {opacity: 0.7},
                    ]}>
                    <Icon name="phone" size={18} color={theme.text} />
                  </Pressable>
                ) : null}
              </View>
            </View>

            <ConvoySection
              convoy={convoy}
              loading={convoyLoading}
              error={convoyError}
              currentUserId={user.id}
            />

            <Button
              label="Live convoy tracking"
              variant="secondary"
              onPress={() =>
                navigation.navigate('LiveConvoy', {tripId: trip.id})
              }
              style={{marginTop: spacing.sm}}
            />

            {isPast && reviewInvite?.canReviewTrip ? (
              <View style={[surfaces.glass, styles.reviewInvite]}>
                <Text style={[styles.reviewInviteTitle, {color: theme.text}]}>
                  {reviewInvite.myTripReview
                    ? 'Finish your Ranger review'
                    : 'How was this adventure?'}
                </Text>
                <Text style={[styles.reviewInviteBody, {color: theme.textMuted}]}>
                  Share a trip rating and optional Ranger feedback. Only
                  attending members can review.
                </Text>
                <Button
                  label={
                    reviewInvite.myTripReview
                      ? 'Review Ranger'
                      : 'Leave a review'
                  }
                  onPress={() =>
                    navigation.navigate('ReviewAdventure', {
                      tripId: trip.id,
                      tripTitle: trip.title,
                    })
                  }
                  style={{marginTop: spacing.sm}}
                />
                <Button
                  label="Share to Community"
                  variant="secondary"
                  onPress={() =>
                    navigation.navigate('CommunityCompose', {tripId: trip.id})
                  }
                  style={{marginTop: spacing.sm}}
                />
              </View>
            ) : null}

            {isPast ? (
              <View style={[surfaces.glass, styles.reviewsBlock]}>
                <Text style={[styles.sectionEyebrow, {color: theme.textMuted}]}>
                  Member reviews
                </Text>
                {reviewSummary && reviewSummary.reviewCount > 0 ? (
                  <Text style={[styles.reviewMeta, {color: theme.text}]}>
                    {reviewSummary.averageRating?.toFixed(1) ?? '—'} average ·{' '}
                    {reviewSummary.reviewCount} review
                    {reviewSummary.reviewCount === 1 ? '' : 's'}
                  </Text>
                ) : (
                  <Text style={[styles.reviewInviteBody, {color: theme.textMuted}]}>
                    No published reviews yet.
                  </Text>
                )}
                {publishedReviews.slice(0, 5).map(item => (
                  <View
                    key={item.id}
                    style={[styles.reviewRow, {borderBottomColor: theme.border}]}>
                    <Text style={[styles.reviewAuthor, {color: theme.text}]}>
                      {item.reviewer.name}
                    </Text>
                    <Text style={[styles.reviewStars, {color: theme.textMuted}]}>
                      {'★'.repeat(item.overallRating)}
                      {'☆'.repeat(5 - item.overallRating)}
                    </Text>
                    {item.comment ? (
                      <Text style={[styles.reviewBody, {color: theme.text}]}>
                        {item.comment}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}

            <Text
              style={[
                styles.sectionEyebrow,
                {color: theme.textMuted, marginTop: spacing.lg},
              ]}>
              Weather
            </Text>
            <View style={[surfaces.glass, styles.weatherCard]}>
              {weatherLoading ? (
                <Text style={[styles.weatherMuted, {color: theme.textMuted}]}>
                  Loading drive-day forecast…
                </Text>
              ) : weather?.available ? (
                <>
                  <Text style={[styles.weatherKind, {color: theme.textMuted}]}>
                    {weather.summary || 'Drive-day forecast'}
                    {weather.date ? ` · ${weather.date}` : ''}
                  </Text>
                  <Text style={[styles.weatherLabel, {color: theme.text}]}>
                    {weather.weatherLabel || 'Forecast'}
                  </Text>
                  <Text style={[styles.weatherMuted, {color: theme.textMuted}]}>
                    {weather.locationLabel || trip.destination}
                  </Text>
                  <Text style={[styles.weatherTemps, {color: theme.text}]}>
                    {weather.temperatureMinC != null &&
                    weather.temperatureMaxC != null
                      ? `${Math.round(weather.temperatureMinC)}° – ${Math.round(weather.temperatureMaxC)}°C`
                      : 'Temperatures unavailable'}
                    {weather.precipitationProbability != null
                      ? `  ·  ${weather.precipitationProbability}% precip.`
                      : ''}
                  </Text>
                </>
              ) : (
                <Text style={[styles.weatherMuted, {color: theme.textMuted}]}>
                  {weather?.message ||
                    'Forecast unavailable for this drive location or date.'}
                </Text>
              )}
            </View>
          </View>

          {!eligibility.eligible && !isRegistered && !isPast && !isCancelled ? (
            <View style={[surfaces.glass, styles.eligibilityBanner]}>
              <Icon name="alert" size={18} color={colors.orange} />
              <View style={styles.eligibilityCopy}>
                <Text style={[styles.eligibilityTitle, {color: theme.text}]}>
                  Eligibility restricted
                </Text>
                <Text style={[styles.eligibilityMessage, {color: theme.text}]}>
                  {eligibility.message}
                </Text>
              </View>
            </View>
          ) : null}

          {actionError ? (
            <Text style={[styles.actionError, {color: theme.text}]}>
              {actionError}
            </Text>
          ) : null}

          <View style={{height: spacing.xxl}} />
        </ScrollView>

        <View
          style={[
            styles.ctaBar,
            {
              borderTopColor: theme.border,
              backgroundColor: theme.bg,
              paddingBottom: Math.max(insets.bottom, spacing.md),
            },
          ]}>
          {isRegistered && !isPast && !isCancelled ? (
            <>
              <Button label={ctaLabel} onPress={() => undefined} disabled />
              <Button
                label="Cancel Registration"
                onPress={() => setCancelOpen(true)}
                variant="danger"
                style={{marginTop: spacing.sm}}
              />
            </>
          ) : isPast || isCancelled ? (
            reviewInvite?.canReviewTrip ? (
              <Button
                label={
                  reviewInvite.myTripReview
                    ? reviewInvite.pendingMarshalls > 0
                      ? 'Review Ranger'
                      : 'Update review'
                    : 'Leave a review'
                }
                onPress={() =>
                  navigation.navigate('ReviewAdventure', {
                    tripId: trip.id,
                    tripTitle: trip.title,
                  })
                }
              />
            ) : (
              <Button label={ctaLabel} onPress={() => undefined} disabled />
            )
          ) : (
            <Button
              label={ctaLabel}
              onPress={() => {
                if (!joinAllowed) {
                  if (isFull) {
                    setActionError('No places remaining on this adventure.');
                  } else if (!eligibility.eligible) {
                    setActionError(eligibility.message);
                  }
                  return;
                }
                setJoinOpen(true);
              }}
              loading={busy}
              disabled={!joinAllowed}
            />
          )}
        </View>
      </View>

      <MembersModal
        visible={membersOpen}
        participants={trip.participants}
        registeredCount={trip.registeredCount}
        onClose={() => setMembersOpen(false)}
      />

      <VehicleReadinessSheet
        visible={joinOpen}
        submitting={busy}
        initialSelectedIds={readinessSelectedIds}
        onCancel={() => {
          if (busy) return;
          setJoinOpen(false);
        }}
        onContinue={ids => {
          void onJoinContinue(ids);
        }}
      />

      <ConfirmModal
        visible={cancelOpen}
        title="Cancel registration?"
        message="You will lose your reserved place on this adventure."
        confirmLabel="Cancel Registration"
        danger
        onCancel={() => setCancelOpen(false)}
        onConfirm={async () => {
          setCancelOpen(false);
          setBusy(true);
          setActionError(null);
          try {
            const result = await cancelRegistration(trip.id);
            if (!result.ok) {
              setActionError(result.message);
            }
          } finally {
            setBusy(false);
          }
        }}
      />
      <BusyOverlay visible={busy} message="Updating registration…" />
    </Screen>
  );
}

function InfoRow({
  icon,
  label,
  value,
  detail,
  actionLabel,
  onAction,
  last,
}: {
  icon: React.ComponentProps<typeof Icon>['name'];
  label: string;
  value: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
  last?: boolean;
}) {
  const theme = useThemeColors();
  return (
    <View
      style={[
        styles.infoRow,
        {borderBottomColor: theme.border},
        last && styles.infoRowLast,
      ]}>
      <View style={styles.infoIcon}>
        <Icon name={icon} size={16} color={theme.textMuted} />
      </View>
      <View style={styles.infoCopy}>
        <Text style={[styles.infoLabel, {color: theme.textMuted}]}>{label}</Text>
        <Text style={[styles.infoValue, {color: theme.text}]}>{value}</Text>
        {detail ? (
          <Text style={[styles.infoDetail, {color: theme.textMuted}]}>
            {detail}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          hitSlop={8}
          style={({pressed}) => [styles.infoAction, pressed && {opacity: 0.65}]}>
          <Text style={[styles.infoActionText, {color: theme.text}]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function MembersModal({
  visible,
  participants,
  registeredCount,
  onClose,
}: {
  visible: boolean;
  participants: Participant[];
  registeredCount: number;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose} />
      <View
        style={[
          surfaces.sheet,
          styles.membersSheet,
          {paddingBottom: Math.max(insets.bottom, spacing.lg)},
        ]}>
        <View style={[styles.sheetHandle, {backgroundColor: theme.border}]} />
        <View style={styles.sheetHeader}>
          <View>
            <Text style={[styles.sheetEyebrow, {color: theme.textMuted}]}>
              Registered members
            </Text>
            <Text style={[styles.sheetTitle, {color: theme.text}]}>
              {registeredCount} enrolled
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10}>
            <Icon name="close" color={theme.text} />
          </Pressable>
        </View>

        {participants.length === 0 ? (
          <Text style={[styles.sheetEmpty, {color: theme.textMuted}]}>
            No member profiles listed for this adventure yet.
          </Text>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            {participants.map((member, index) => (
              <View
                key={member.id}
                style={[
                  styles.memberRow,
                  {borderBottomColor: theme.border},
                  index === participants.length - 1 && styles.memberRowLast,
                ]}>
                <Avatar uri={member.avatar} size={44} />
                <View style={styles.memberCopy}>
                  <Text style={[styles.memberName, {color: theme.text}]}>
                    {member.name}
                  </Text>
                  {member.vehicle ? (
                    <Text style={[styles.memberVehicle, {color: theme.textMuted}]}>
                      {member.vehicle}
                    </Text>
                  ) : null}
                  {member.readinessChecklist?.length ? (
                    <View style={styles.readinessBlock}>
                      <Text
                        style={[styles.readinessTitle, {color: theme.textMuted}]}>
                        Vehicle readiness
                      </Text>
                      {member.readinessChecklist.map(item => (
                        <Text
                          key={item.id}
                          style={[
                            styles.readinessItem,
                            {
                              color: item.selected
                                ? theme.text
                                : theme.textMuted,
                            },
                          ]}>
                          {item.selected ? '✓' : '○'} {item.label}
                        </Text>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            ))}
            {registeredCount > participants.length ? (
              <Text style={[styles.sheetNote, {color: theme.textMuted}]}>
                +{registeredCount - participants.length} additional members
                registered
              </Text>
            ) : null}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.lg,
  },
  hero: {
    width: '100%',
    backgroundColor: colors.black,
    overflow: 'hidden',
  },
  heroVeil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(17,17,16,0.28)',
  },
  heroVeilBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '55%',
    backgroundColor: 'rgba(17,17,16,0.72)',
  },
  heroChrome: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  chromeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17,17,16,0.45)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.glassBorder,
  },
  chromePressed: {
    opacity: 0.75,
  },
  heroCopy: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  heroTitle: {
    ...typography.display,
    color: colors.ivory,
    fontSize: 34,
    lineHeight: 38,
    marginTop: spacing.sm,
    maxWidth: '92%',
  },
  heroDestination: {
    ...typography.subtitle,
    color: colors.cream,
    marginTop: spacing.xs,
  },
  heroCategory: {
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  sectionEyebrow: {
    ...typography.label,
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  descriptionBody: {
    ...typography.subtitle,
    fontSize: 16,
    lineHeight: 24,
  },
  module: {
    padding: spacing.md,
  },
  weatherCard: {
    padding: spacing.md,
  },
  weatherKind: {
    ...typography.caption,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  weatherLabel: {
    ...typography.title,
    fontSize: 18,
    marginTop: spacing.xs,
  },
  weatherMuted: {
    ...typography.subtitle,
    marginTop: spacing.xs,
  },
  weatherTemps: {
    ...typography.subtitle,
    marginTop: spacing.sm,
  },
  infoPanel: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  organizerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  organizerCopy: {
    flex: 1,
    marginLeft: spacing.md,
  },
  organizerLabel: {
    ...typography.label,
  },
  organizerName: {
    ...typography.title,
    fontSize: 17,
    marginTop: 4,
  },
  callBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoIcon: {
    width: 28,
    paddingTop: 2,
  },
  infoCopy: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  infoLabel: {
    ...typography.label,
  },
  infoValue: {
    ...typography.body,
    marginTop: 4,
    lineHeight: 22,
  },
  infoDetail: {
    ...typography.caption,
    marginTop: 2,
  },
  infoAction: {
    paddingTop: 2,
  },
  infoActionText: {
    ...typography.label,
    letterSpacing: 1.8,
  },
  gallerySection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  galleryTitle: {
    ...typography.title,
    fontSize: 18,
    marginBottom: spacing.md,
  },
  galleryRow: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  galleryThumb: {
    width: 148,
    height: 110,
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  aboutBand: {
    backgroundColor: colors.black,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  aboutHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  aboutEyebrow: {
    ...typography.label,
    color: colors.stone,
  },
  aboutTitle: {
    ...typography.title,
    color: colors.ivory,
    fontSize: 18,
    marginTop: spacing.xs,
    maxWidth: 280,
  },
  aboutBody: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(243,240,234,0.18)',
  },
  aboutMeta: {
    ...typography.caption,
    color: colors.greige,
    marginBottom: spacing.md,
  },
  aboutCopy: {
    ...typography.body,
    color: colors.cream,
    lineHeight: 24,
  },
  aboutEmpty: {
    ...typography.subtitle,
    color: colors.stone,
  },
  instructionsBlock: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(243,240,234,0.12)',
  },
  instructionsLabel: {
    ...typography.label,
    color: colors.greige,
    marginBottom: spacing.sm,
  },
  eligibilityBanner: {
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  eligibilityCopy: {
    flex: 1,
  },
  eligibilityTitle: {
    ...typography.label,
  },
  eligibilityMessage: {
    ...typography.caption,
    marginTop: 4,
  },
  actionError: {
    ...typography.caption,
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
  },
  reviewInvite: {
    padding: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  reviewInviteTitle: {
    ...typography.title,
    fontSize: 18,
  },
  reviewInviteBody: {
    ...typography.body,
    marginTop: spacing.xs,
  },
  reviewsBlock: {
    padding: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  reviewMeta: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  reviewRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  reviewAuthor: {
    ...typography.label,
  },
  reviewStars: {
    ...typography.caption,
    marginTop: 2,
    letterSpacing: 1,
  },
  reviewBody: {
    ...typography.body,
    marginTop: spacing.xs,
  },
  ctaBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,17,16,0.45)',
  },
  membersSheet: {
    maxHeight: '70%',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 36,
    height: 3,
    marginBottom: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  sheetEyebrow: {
    ...typography.label,
  },
  sheetTitle: {
    ...typography.title,
    marginTop: 4,
  },
  sheetEmpty: {
    ...typography.subtitle,
    paddingBottom: spacing.xl,
  },
  sheetNote: {
    ...typography.caption,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  memberRowLast: {
    borderBottomWidth: 0,
  },
  memberCopy: {
    marginLeft: spacing.md,
    flex: 1,
  },
  memberName: {
    ...typography.title,
    fontSize: 16,
  },
  memberVehicle: {
    ...typography.caption,
    marginTop: 2,
  },
  readinessBlock: {
    marginTop: spacing.sm,
    gap: 2,
  },
  readinessTitle: {
    ...typography.caption,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  readinessItem: {
    ...typography.caption,
    lineHeight: 18,
  },
});
