import React, {useCallback, useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useFocusEffect} from '@react-navigation/native';
import {
  BackHeader,
  Button,
  ErrorState,
  LoadingState,
  RemoteImage,
  Screen,
} from '../../components';
import {showAlert} from '../../alerts';
import type {ApiError} from '../../api/client';
import {
  MarketplaceListing,
  communityAssetUrl,
  getMarketplaceListingRequest,
  upsertMarketplaceCartItemRequest,
} from '../../api/communityApi';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'MarketplaceListingDetail'
>;

function formatPrice(cents: number, currency: string) {
  return `${currency} ${(cents / 100).toFixed(2)}`;
}

export function MarketplaceListingDetailScreen({route, navigation}: Props) {
  const {listingId} = route.params;
  const theme = useThemeColors();
  const [listing, setListing] = useState<MarketplaceListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMarketplaceListingRequest(listingId);
      setListing(data);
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

  return (
    <Screen>
      <BackHeader title="Listing" />
      <ScrollView contentContainerStyle={styles.body}>
        {(listing.images || []).map((img, idx) => (
          <RemoteImage
            key={`${listing.id}-${idx}`}
            uri={communityAssetUrl(String(img))}
            style={styles.image}
          />
        ))}
        <View style={[surfaces.glassPanel, styles.panel]}>
          <Text style={[styles.title, {color: theme.text}]}>{listing.title}</Text>
          <Text style={[styles.price, {color: colors.orange}]}>
            {formatPrice(listing.priceCents, listing.currency)}
          </Text>
          <Text style={[styles.meta, {color: theme.textMuted}]}>
            {listing.listingType} · {listing.inventory} available
          </Text>
          {listing.description ? (
            <Text style={[styles.desc, {color: theme.textMuted}]}>
              {listing.description}
            </Text>
          ) : null}
        </View>
        <Button
          label={adding ? 'Adding…' : 'Add to cart'}
          loading={adding}
          onPress={() => {
            void onAddToCart();
          }}
        />
        <Button
          label="View cart"
          variant="secondary"
          onPress={() => navigation.navigate('MarketplaceCart')}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.md},
  image: {width: '100%', height: 220, borderRadius: 8},
  panel: {padding: spacing.md},
  title: {...typography.hero, fontSize: 20},
  price: {...typography.body, fontWeight: '700', marginTop: spacing.sm},
  meta: {...typography.caption, marginTop: spacing.xs},
  desc: {...typography.body, marginTop: spacing.md},
});