import React, {useCallback, useMemo, useState} from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
import {colors, spacing, typography, useThemeColors} from '../../theme';
import {MarketplaceSegmentBar} from './MarketplaceSegmentBar';
import {
  formatMarketplacePrice,
  marketplaceStatusLabel,
} from './marketplaceFormat';

type Props = NativeStackScreenProps<RootStackParamList, 'MarketplaceSellerListings'>;

type StatusFilter =
  | 'all'
  | 'published'
  | 'pending_review'
  | 'rejected'
  | 'draft'
  | 'sold'
  | 'archived';

const FILTERS: Array<{key: StatusFilter; label: string}> = [
  {key: 'all', label: 'All'},
  {key: 'published', label: 'Active'},
  {key: 'pending_review', label: 'Pending'},
  {key: 'draft', label: 'Drafts'},
  {key: 'rejected', label: 'Rejected'},
  {key: 'sold', label: 'Sold'},
  {key: 'archived', label: 'Inactive'},
];

export function MarketplaceSellerListingsScreen({navigation}: Props) {
  const theme = useThemeColors();
  const [items, setItems] = useState<MarketplaceListing[]>([]);
  const [filter, setFilter] = useState<StatusFilter>('all');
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

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter(i => i.status === filter);
  }, [items, filter]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {all: items.length};
    for (const item of items) {
      map[item.status] = (map[item.status] || 0) + 1;
    }
    return map;
  }, [items]);

  if (loading && items.length === 0 && !error) {
    return (
      <Screen>
        <BackHeader title="My Listings" />
        <LoadingState />
      </Screen>
    );
  }

  if (error && items.length === 0) {
    return (
      <Screen>
        <BackHeader title="My Listings" />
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
        <BackHeader title="My Listings" />
        <MarketplaceSegmentBar
          active="mine"
          onChange={next => {
            if (next === 'buy') navigation.navigate('MarketplaceHome');
            if (next === 'sell') {
              navigation.navigate('MarketplaceListingEditor', {});
            }
          }}
        />
        <Button
          label="New listing"
          onPress={() => navigation.navigate('MarketplaceListingEditor', {})}
        />
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={f => f.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
          renderItem={({item: f}) => {
            const selected = filter === f.key;
            const count = counts[f.key] || 0;
            if (f.key !== 'all' && count === 0 && filter !== f.key) {
              return null;
            }
            return (
              <Pressable
                onPress={() => setFilter(f.key)}
                style={[
                  styles.filterChip,
                  {
                    borderColor: selected ? colors.orange : theme.border,
                    backgroundColor: selected
                      ? 'rgba(255,107,0,0.15)'
                      : theme.surface,
                  },
                ]}>
                <Text
                  style={{
                    color: selected ? colors.orange : theme.text,
                    fontWeight: '600',
                    fontSize: 12,
                  }}>
                  {f.label}
                  {f.key === 'all' || count > 0 ? ` (${count})` : ''}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>
      <FlatList
        data={filtered}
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
            title="No listings in this view"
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
              style={[
                styles.card,
                {borderColor: theme.border, backgroundColor: theme.surface},
              ]}>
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
                <Text style={{color: colors.orange, fontWeight: '700'}}>
                  {formatMarketplacePrice(item.priceCents, item.currency)}
                </Text>
                <Text style={[styles.status, {color: theme.textMuted}]}>
                  {marketplaceStatusLabel(item.status)}
                  {item.locationText ? ` · ${item.locationText}` : ''}
                </Text>
                <View style={styles.rowActions}>
                  <Pressable
                    onPress={() =>
                      navigation.navigate('MarketplaceListingDetail', {
                        listingId: item.id,
                      })
                    }>
                    <Text style={{color: colors.orange, fontWeight: '600'}}>
                      View
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      navigation.navigate('MarketplaceListingEditor', {
                        listingId: item.id,
                      })
                    }>
                    <Text style={{color: theme.text, fontWeight: '600'}}>
                      Manage
                    </Text>
                  </Pressable>
                </View>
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
  filters: {gap: spacing.xs, paddingVertical: spacing.xs},
  filterChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginRight: spacing.xs,
  },
  list: {padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl},
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  thumb: {width: 84, height: 84, borderRadius: 8},
  body: {flex: 1, gap: 4},
  title: {...typography.title, fontSize: 15},
  status: {...typography.caption},
  rowActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
});
