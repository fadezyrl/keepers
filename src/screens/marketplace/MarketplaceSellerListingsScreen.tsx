import React, {useCallback, useState} from 'react';
import {FlatList, Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {
  BackHeader,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  RemoteImage,
  Screen,
} from '../../components';
import type {ApiError} from '../../api/client';
import {
  MarketplaceListing,
  communityAssetUrl,
  listMyMarketplaceListingsRequest,
} from '../../api/communityApi';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'MarketplaceSellerListings'>;

function formatPrice(cents: number, currency: string) {
  return `${currency} ${(cents / 100).toFixed(2)}`;
}

export function MarketplaceSellerListingsScreen({navigation}: Props) {
  const theme = useThemeColors();
  const [items, setItems] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mode === 'initial') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);
    setError(null);
    try {
      const data = await listMyMarketplaceListingsRequest();
      setItems(data.items);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Could not load your listings');
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load('initial');
    }, [load]),
  );

  if (loading && items.length === 0 && !error) {
    return (
      <Screen>
        <BackHeader title="My listings" />
        <LoadingState />
      </Screen>
    );
  }

  if (error && items.length === 0) {
    return (
      <Screen>
        <BackHeader title="My listings" />
        <ErrorState
          title="Listings unavailable"
          message={error}
          actionLabel="Retry"
          onAction={() => {
            void load('initial');
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen edges={['top']} padded={false}>
      <View style={styles.header}>
        <BackHeader title="My listings" />
        <Button
          label="New listing"
          onPress={() => navigation.navigate('MarketplaceListingEditor', {})}
        />
      </View>
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void load('refresh');
            }}
            tintColor={colors.orange}
          />
        }
        ListEmptyComponent={
          <EmptyState
            title="No listings yet"
            message="Create a draft listing. Admin reviews before it appears in the marketplace."
            actionLabel="Create listing"
            onAction={() => navigation.navigate('MarketplaceListingEditor', {})}
          />
        }
        renderItem={({item}) => {
          const image = item.images?.[0];
          return (
            <Pressable
              onPress={() =>
                navigation.navigate('MarketplaceListingEditor', {
                  listingId: item.id,
                })
              }
              style={[surfaces.glass, styles.card]}>
              {image ? (
                <RemoteImage
                  uri={communityAssetUrl(String(image))}
                  style={styles.thumb}
                />
              ) : (
                <View style={[styles.thumb, {backgroundColor: theme.bgMuted}]} />
              )}
              <View style={styles.body}>
                <Text style={[styles.title, {color: theme.text}]} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={{color: colors.orange}}>
                  {formatPrice(item.priceCents, item.currency)}
                </Text>
                <Text style={[styles.status, {color: theme.textMuted}]}>
                  {item.status.replace('_', ' ')}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  list: {padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl},
  card: {flexDirection: 'row', gap: spacing.md, padding: spacing.sm},
  thumb: {width: 72, height: 72, borderRadius: 8},
  body: {flex: 1, gap: 4},
  title: {...typography.title, fontSize: 15},
  status: {...typography.caption, textTransform: 'capitalize'},
});
