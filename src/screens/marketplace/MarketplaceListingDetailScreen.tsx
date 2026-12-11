import React, {useCallback, useMemo, useRef, useState} from 'react';
import {
  Dimensions,
  FlatList,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useFocusEffect} from '@react-navigation/native';
import {
  Avatar,
  BackHeader,
  Button,
  ErrorState,
  Icon,
  LoadingState,
  RemoteImage,
  Screen,
} from '../../components';
import {showAlert} from '../../alerts';
import type {ApiError} from '../../api/client';
import {
  MarketplaceListing,
  communityAssetUrl,
  getMarketplaceListingContactRequest,
  getMarketplaceListingRequest,
  listSimilarMarketplaceListingsRequest,
  toggleMarketplaceFavoriteRequest,
  upsertMarketplaceCartItemRequest,
} from '../../api/communityApi';
import {openListingChat} from '../../chat/chatApi';
import {useApp} from '../../context/AppContext';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, typography, useThemeColors} from '../../theme';
import {
  formatMarketplacePrice,
  listingPostedLabel,
  marketplaceSellerName,
} from './marketplaceFormat';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'MarketplaceListingDetail'
>;

const {width: SCREEN_W} = Dimensions.get('window');

export function MarketplaceListingDetailScreen({route, navigation}: Props) {
  const {listingId} = route.params;
  const theme = useThemeColors();
  const {user} = useApp();
  const [listing, setListing] = useState<MarketplaceListing | null>(null);
  const [similar, setSimilar] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imageIndex, setImageIndex] = useState(0);
  const [adding, setAdding] = useState(false);
  const [chatting, setChatting] = useState(false);
  const [contactBusy, setContactBusy] = useState(false);
  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const galleryRef = useRef<FlatList<string>>(null);

  const isOwnListing = Boolean(
    listing && user?.id && listing.sellerId === user.id,
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMarketplaceListingRequest(listingId);
      setListing(data);
      setRevealedPhone(data.contactPhone || null);
      try {
        const sim = await listSimilarMarketplaceListingsRequest(listingId, 6);
        setSimilar(sim.items || []);
      } catch {
        setSimilar([]);
      }
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Listing not found');
      setListing(null);
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const images = useMemo(
    () => (listing?.images || []).map(String).filter(Boolean),
    [listing],
  );

  const onGalleryScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / SCREEN_W);
    if (idx !== imageIndex && idx >= 0 && idx < images.length) {
      setImageIndex(idx);
    }
  };

  const onToggleFavorite = async () => {
    if (!listing || favoriteBusy) return;
    setFavoriteBusy(true);
    const prev = Boolean(listing.favoritedByMe);
    setListing({...listing, favoritedByMe: !prev});
    try {
      const res = await toggleMarketplaceFavoriteRequest(listing.id);
      setListing(curr =>
        curr ? {...curr, favoritedByMe: res.favorited} : curr,
      );
    } catch (err) {
      setListing(curr => (curr ? {...curr, favoritedByMe: prev} : curr));
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Could not save',
        message: apiErr?.message || 'Try again',
      });
    } finally {
      setFavoriteBusy(false);
    }
  };

  const onShare = async () => {
    if (!listing) return;
    try {
      await Share.share({
        message: `${listing.title} — ${formatMarketplacePrice(
          listing.priceCents,
          listing.currency,
        )} on Keepers Marketplace`,
      });
    } catch {
      // user cancelled
    }
  };

  const onChat = async () => {
    if (!listing || isOwnListing) return;
    setChatting(true);
    try {
      const conversation = await openListingChat(listing.id);
      navigation.navigate('ChatThread', {
        conversationId: conversation.id,
        title: conversation.listing?.title || listing.title,
      });
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Chat unavailable',
        message:
          apiErr?.message ||
          'Could not open a conversation with this seller.',
      });
    } finally {
      setChatting(false);
    }
  };

  const onCall = async () => {
    if (!listing || isOwnListing) return;
    setContactBusy(true);
    try {
      let phone = revealedPhone;
      if (!phone) {
        const contact = await getMarketplaceListingContactRequest(listing.id);
        if (!contact.available || !contact.phone) {
          showAlert({
            type: 'info',
            title: 'Contact unavailable',
            message:
              'This seller has not shared a phone number. Use Chat Seller instead.',
          });
          return;
        }
        phone = contact.phone;
        setRevealedPhone(phone);
      }
      const tel = phone.replace(/[^\d+]/g, '');
      await Linking.openURL(`tel:${tel}`);
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Contact unavailable',
        message: apiErr?.message || 'Phone number is not available.',
      });
    } finally {
      setContactBusy(false);
    }
  };

  const onAddToCart = async () => {
    if (!listing) return;
    setAdding(true);
    try {
      await upsertMarketplaceCartItemRequest({
        listingId: listing.id,
        quantity: 1,
      });
      showAlert({
        type: 'success',
        title: 'Added to cart',
        message: 'Item saved in your marketplace cart.',
      });
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Could not add',
        message: apiErr?.message || 'Try again',
      });
    } finally {
      setAdding(false);
    }
  };

  if (loading && !listing) {
    return (
      <Screen>
        <BackHeader title="Listing" />
        <LoadingState />
      </Screen>
    );
  }

  if (error || !listing) {
    return (
      <Screen>
        <BackHeader title="Listing" />
        <ErrorState
          title="Unavailable"
          message={error || 'Listing not found'}
          actionLabel="Retry"
          onAction={() => {
            void refresh();
          }}
        />
      </Screen>
    );
  }

  const sellerName = marketplaceSellerName(listing);
  const posted = listingPostedLabel(listing);
  const contactAvailable =
    Boolean(listing.contactAvailable) || Boolean(revealedPhone);

  return (
    <Screen edges={['top']} padded={false}>
      <View style={styles.topBar}>
        <BackHeader title="Listing" />
        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save listing"
            hitSlop={8}
            onPress={() => {
              void onToggleFavorite();
            }}
            style={[styles.iconAction, {borderColor: theme.border}]}>
            <Icon
              name={listing.favoritedByMe ? 'heart-fill' : 'heart'}
              size={18}
              color={listing.favoritedByMe ? colors.orange : theme.text}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share listing"
            hitSlop={8}
            onPress={() => {
              void onShare();
            }}
            style={[styles.iconAction, {borderColor: theme.border}]}>
            <Icon name="share" size={18} color={theme.text} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.gallery}>
          {images.length > 0 ? (
            <FlatList
              ref={galleryRef}
              data={images}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(uri, idx) => `${uri}-${idx}`}
              onScroll={onGalleryScroll}
              scrollEventThrottle={16}
              renderItem={({item, index}) => (
                <Pressable
                  onPress={() =>
                    navigation.navigate('GalleryViewer', {
                      images: images.map(u => communityAssetUrl(u)),
                      index,
                    })
                  }>
                  <RemoteImage
                    uri={communityAssetUrl(item)}
                    style={{width: SCREEN_W, height: 280}}
                  />
                </Pressable>
              )}
            />
          ) : (
            <View
              style={[
                styles.galleryEmpty,
                {backgroundColor: theme.bgMuted, width: SCREEN_W},
              ]}>
              <Icon name="camera" size={28} color={theme.stone} />
            </View>
          )}
          {images.length > 1 ? (
            <View style={styles.counter}>
              <Text style={styles.counterText}>
                {imageIndex + 1}/{images.length}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.pad}>
          <Text style={[styles.title, {color: theme.text}]}>{listing.title}</Text>
          <Text style={[styles.price, {color: colors.orange}]}>
            {formatMarketplacePrice(listing.priceCents, listing.currency)}
          </Text>
          <View style={styles.metaRow}>
            {listing.categoryName ? (
              <Text style={[styles.chip, {color: theme.textMuted, borderColor: theme.border}]}>
                {listing.categoryName}
              </Text>
            ) : null}
            {listing.condition ? (
              <Text style={[styles.chip, {color: theme.textMuted, borderColor: theme.border}]}>
                {listing.condition === 'new' ? 'New' : 'Used'}
              </Text>
            ) : null}
            {listing.locationText ? (
              <Text style={[styles.chip, {color: theme.textMuted, borderColor: theme.border}]}>
                {listing.locationText}
              </Text>
            ) : null}
          </View>
          {posted ? (
            <Text style={[styles.posted, {color: theme.stone}]}>
              Listed {posted}
            </Text>
          ) : null}

          <View
            style={[
              styles.sellerCard,
              {borderColor: theme.border, backgroundColor: theme.surface},
            ]}>
            <Avatar
              uri={
                listing.seller?.avatarUrl
                  ? communityAssetUrl(listing.seller.avatarUrl)
                  : undefined
              }
              size={52}
            />
            <View style={styles.sellerBody}>
              <Text style={[styles.sellerName, {color: theme.text}]}>
                {sellerName}
              </Text>
              {listing.seller?.membershipLabel ? (
                <Text style={{color: theme.textMuted, fontSize: 12}}>
                  {listing.seller.membershipLabel}
                  {listing.seller.membershipNumber
                    ? ` · #${listing.seller.membershipNumber}`
                    : ''}
                </Text>
              ) : (
                <Text style={{color: theme.textMuted, fontSize: 12}}>
                  Keepers member
                </Text>
              )}
              {listing.seller?.memberSince ? (
                <Text style={{color: theme.stone, fontSize: 11}}>
                  Member since{' '}
                  {new Date(listing.seller.memberSince).toLocaleDateString(
                    'en-AE',
                    {month: 'short', year: 'numeric'},
                  )}
                </Text>
              ) : null}
            </View>
            {listing.sellerId ? (
              <Pressable
                onPress={() =>
                  navigation.navigate('MemberProfile', {
                    memberId: listing.sellerId,
                  })
                }>
                <Text style={{color: colors.orange, fontWeight: '600'}}>
                  View profile
                </Text>
              </Pressable>
            ) : null}
          </View>

          {!isOwnListing ? (
            <View style={styles.actions}>
              <Button
                label={chatting ? 'Opening chat…' : 'Chat with Seller'}
                loading={chatting}
                onPress={() => {
                  void onChat();
                }}
              />
              {contactAvailable ? (
                <Button
                  label={
                    contactBusy
                      ? 'Opening…'
                      : revealedPhone
                        ? `Call ${revealedPhone}`
                        : 'Call Seller'
                  }
                  variant="secondary"
                  loading={contactBusy}
                  onPress={() => {
                    void onCall();
                  }}
                />
              ) : (
                <Text style={[styles.contactHint, {color: theme.stone}]}>
                  Phone not shared — chat is the primary contact option.
                </Text>
              )}
            </View>
          ) : (
            <Button
              label="Edit listing"
              variant="secondary"
              onPress={() =>
                navigation.navigate('MarketplaceListingEditor', {
                  listingId: listing.id,
                })
              }
            />
          )}

          {listing.description ? (
            <View style={styles.block}>
              <Text style={[styles.blockTitle, {color: theme.text}]}>
                Description
              </Text>
              <Text style={[styles.desc, {color: theme.textMuted}]}>
                {listing.description}
              </Text>
            </View>
          ) : null}

          <View style={styles.block}>
            <Text style={[styles.blockTitle, {color: theme.text}]}>
              Details
            </Text>
            <DetailRow label="Type" value={listing.listingType} theme={theme} />
            <DetailRow
              label="Condition"
              value={
                listing.condition
                  ? listing.condition === 'new'
                    ? 'New'
                    : 'Used'
                  : '—'
              }
              theme={theme}
            />
            <DetailRow
              label="Location"
              value={listing.locationText || '—'}
              theme={theme}
            />
            <DetailRow
              label="Available"
              value={String(listing.inventory)}
              theme={theme}
            />
          </View>

          {similar.length > 0 ? (
            <View style={styles.block}>
              <Text style={[styles.blockTitle, {color: theme.text}]}>
                Similar listings
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.similarRow}>
                  {similar.map(item => {
                    const img = item.images?.[0];
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() =>
                          navigation.push('MarketplaceListingDetail', {
                            listingId: item.id,
                          })
                        }
                        style={[
                          styles.similarCard,
                          {
                            borderColor: theme.border,
                            backgroundColor: theme.surface,
                          },
                        ]}>
                        {img ? (
                          <RemoteImage
                            uri={communityAssetUrl(String(img))}
                            style={styles.similarImg}
                          />
                        ) : (
                          <View
                            style={[
                              styles.similarImg,
                              {backgroundColor: theme.bgMuted},
                            ]}
                          />
                        )}
                        <Text
                          numberOfLines={2}
                          style={[styles.similarTitle, {color: theme.text}]}>
                          {item.title}
                        </Text>
                        <Text style={{color: colors.orange, fontWeight: '700'}}>
                          {formatMarketplacePrice(
                            item.priceCents,
                            item.currency,
                          )}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          ) : null}

          <Button
            label={adding ? 'Adding…' : 'Add to cart'}
            variant="secondary"
            loading={adding}
            onPress={() => {
              void onAddToCart();
            }}
          />
          <Button
            label="View cart"
            variant="ghost"
            onPress={() => navigation.navigate('MarketplaceCart')}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

function DetailRow({
  label,
  value,
  theme,
}: {
  label: string;
  value: string;
  theme: {text: string; textMuted: string; border: string};
}) {
  return (
    <View style={[styles.detailRow, {borderBottomColor: theme.border}]}>
      <Text style={{color: theme.textMuted}}>{label}</Text>
      <Text style={{color: theme.text, textTransform: 'capitalize'}}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {flexDirection: 'row', gap: spacing.xs},
  iconAction: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {paddingBottom: spacing.xxl},
  gallery: {position: 'relative', backgroundColor: '#000'},
  galleryEmpty: {
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 8,
  },
  counterText: {color: colors.ivory, fontSize: 12, fontWeight: '600'},
  pad: {padding: spacing.md, gap: spacing.md},
  title: {...typography.hero, fontSize: 22},
  price: {...typography.title, fontSize: 22, fontWeight: '800'},
  metaRow: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs},
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    fontSize: 12,
    overflow: 'hidden',
  },
  posted: {...typography.caption},
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: spacing.md,
  },
  sellerBody: {flex: 1, gap: 2},
  sellerName: {...typography.title, fontSize: 15},
  actions: {gap: spacing.sm},
  contactHint: {...typography.caption, textAlign: 'center'},
  block: {gap: spacing.sm},
  blockTitle: {...typography.title, fontSize: 16},
  desc: {...typography.body, lineHeight: 22},
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  similarRow: {flexDirection: 'row', gap: spacing.sm},
  similarCard: {
    width: 140,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    overflow: 'hidden',
    paddingBottom: spacing.sm,
  },
  similarImg: {width: '100%', height: 90},
  similarTitle: {
    ...typography.caption,
    fontWeight: '600',
    paddingHorizontal: spacing.xs,
    marginTop: spacing.xs,
    minHeight: 32,
  },
});
