import React, {useCallback, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {
  BackHeader,
  Button,
  EmptyState,
  ErrorState,
  Icon,
  Input,
  LoadingState,
  RemoteImage,
  Screen,
} from '../../components';
import type {ApiError} from '../../api/client';
import {
  MarketplaceCategory,
  MarketplaceListing,
  communityAssetUrl,
  listMarketplaceCategoriesRequest,
  listMarketplaceListingsRequest,
} from '../../api/communityApi';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function formatPrice(cents: number, currency: string) {
  const major = (cents / 100).toFixed(2);
  return `${currency} ${major}`;
}

export function MarketplaceHomeScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useThemeColors();
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<MarketplaceListing[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const cursorRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadListings = useCallback(
    async (mode: 'initial' | 'refresh' | 'more') => {
      if (mode === 'more' && !cursorRef.current) return;
      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      if (mode !== 'more') setError(null);
      try {
        const data = await listMarketplaceListingsRequest({
          categoryId: categoryId || undefined,
          q: query.trim() || undefined,
          cursor: mode === 'more' ? cursorRef.current ?? undefined : undefined,
          limit: 24,
        });
        cursorRef.current = data.nextCursor;
        setNextCursor(data.nextCursor);
        if (mode === 'more') {
          setItems(prev => {
            const ids = new Set(prev.map(i => i.id));
            return [...prev, ...data.items.filter(i => !ids.has(i.id))];
          });
        } else {
          setItems(data.items);
        }
      } catch (err) {
        const apiErr = err as ApiError;
        setError(apiErr?.message || 'Marketplace unavailable');
        if (mode !== 'more') setItems([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [categoryId, query],
  );

  const loadMeta = useCallback(async () => {
    try {
      const cats = await listMarketplaceCategoriesRequest();
      setCategories(cats.items);
    } catch {
      setCategories([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMeta();
      void loadListings('initial');
    }, [loadMeta, loadListings]),
  );

  const renderItem = ({item}: {item: MarketplaceListing}) => {
    const image = item.images?.[0];
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          navigation.navigate('MarketplaceListingDetail', {listingId: item.id})
        }
        style={({pressed}) => [
          surfaces.glass,
          styles.card,
          {opacity: pressed ? 0.9 : 1},
        ]}>
        {image ? (
          <RemoteImage
            uri={communityAssetUrl(String(image))}
            style={styles.thumb}
          />
        ) : (
          <View style={[styles.thumb, {backgroundColor: theme.bgMuted}]} />
        )}
        <View style={styles.cardBody}>
          <Text numberOfLines={2} style={[styles.title, {color: theme.text}]}>
            {item.title}
          </Text>
          <Text style={[styles.price, {color: colors.orange}]}>
            {formatPrice(item.priceCents, item.currency)}
          </Text>
        </View>
      </Pressable>
    );
  };

  if (loading && items.length === 0 && !error) {
    return (
      <Screen>
        <BackHeader title="Marketplace" />
        <LoadingState />
      </Screen>
    );
  }

  return (
    <Screen edges={['top']} padded={false}>
      <View style={styles.headerPad}>
        <BackHeader title="Marketplace" />
        <View style={styles.toolbar}>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('MarketplaceCart')}
            style={({pressed}) => [{opacity: pressed ? 0.85 : 1}]}>
            <Icon name="trips" size={22} color={theme.text} />
          </Pressable>
          <Button
            label="Sell"
            variant="secondary"
            onPress={() => navigation.navigate('MarketplaceSellerListings')}
          />
          <Button
            label="Orders"
            variant="secondary"
            onPress={() => navigation.navigate('MarketplaceOrders')}
          />
        </View>
        <Input
          label="Search listings"
          icon="search"
          value={query}
          onChangeText={setQuery}
          placeholder="Search"
          onSubmitEditing={() => {
            cursorRef.current = null;
            void loadListings('initial');
          }}
        />
        {categories.length > 0 ? (
          <View style={styles.chips}>
            <Pressable
              onPress={() => {
                setCategoryId(null);
                cursorRef.current = null;
                void loadListings('initial');
              }}
              style={[
                styles.chip,
                {
                  borderColor: !categoryId ? colors.orange : theme.border,
                },
              ]}>
              <Text style={{color: theme.text}}>All</Text>
            </Pressable>
            {categories.map(c => (
              <Pressable
                key={c.id}
                onPress={() => {
                  setCategoryId(c.id);
                  cursorRef.current = null;
                  void loadListings('initial');
                }}
                style={[
                  styles.chip,
                  {
                    borderColor:
                      categoryId === c.id ? colors.orange : theme.border,
                  },
                ]}>
                <Text style={{color: theme.text}}>{c.name}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
      {error && items.length === 0 ? (
        <ErrorState
          title="Marketplace unavailable"
          message={error}
          actionLabel="Retry"
          onAction={() => {
            void loadListings('initial');
          }}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={i => i.id}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[
            styles.list,
            items.length === 0 && styles.listEmpty,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                cursorRef.current = null;
                void loadListings('refresh');
              }}
              tintColor={colors.orange}
            />
          }
          onEndReached={() => {
            if (!loadingMore && nextCursor) void loadListings('more');
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <EmptyState
              title="No listings"
              message="Member listings will appear when published."
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.orange} style={styles.footer} />
            ) : undefined
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerPad: {paddingHorizontal: spacing.md},
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    borderWidth: 1,
  },
  list: {paddingHorizontal: spacing.md, paddingBottom: spacing.xxl},
  listEmpty: {flexGrow: 1, justifyContent: 'center'},
  row: {gap: spacing.sm},
  card: {flex: 1, marginBottom: spacing.sm, overflow: 'hidden'},
  thumb: {width: '100%', height: 120},
  cardBody: {padding: spacing.sm},
  title: {...typography.caption, fontWeight: '600'},
  price: {...typography.caption, marginTop: spacing.xs},
  footer: {paddingVertical: spacing.lg},
});