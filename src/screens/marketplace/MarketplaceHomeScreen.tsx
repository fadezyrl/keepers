import React, {useCallback, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {
  AppHeader,
  EmptyState,
  ErrorState,
  Icon,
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
  toggleMarketplaceFavoriteRequest,
} from '../../api/communityApi';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, typography, useThemeColors} from '../../theme';
import {MarketplaceSegmentBar} from './MarketplaceSegmentBar';
import {
  formatMarketplacePrice,
  marketplaceCategoryIcon,
  marketplaceCategoryLabel,
  marketplaceSellerName,
  pickPrimaryCategories,
  type MarketplaceSegment,
} from './marketplaceFormat';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function MarketplaceHomeScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useThemeColors();
  const {width} = useWindowDimensions();
  const columns = width >= 720 ? 3 : 2;
  const categoryColumns = width >= 720 ? 3 : 3;

  const [segment, setSegment] = useState<MarketplaceSegment>('buy');
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [condition, setCondition] = useState<'new' | 'used' | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [items, setItems] = useState<MarketplaceListing[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const cursorRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [favoriteBusy, setFavoriteBusy] = useState<string | null>(null);

  const primaryCategories = useMemo(
    () => pickPrimaryCategories(categories),
    [categories],
  );
  const moreCategories = useMemo(() => {
    const primaryIds = new Set(primaryCategories.map(c => c.id));
    return categories.filter(c => !primaryIds.has(c.id));
  }, [categories, primaryCategories]);

  const parsePriceCents = (raw: string) => {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || raw.trim() === '') return undefined;
    return Math.round(n * 100);
  };

  const loadListings = useCallback(
    async (mode: 'initial' | 'refresh' | 'more', overrides?: {
      categoryId?: string | null;
      q?: string;
    }) => {
      if (mode === 'more' && !cursorRef.current) return;
      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      if (mode !== 'more') setError(null);

      const activeCategoryId =
        overrides && 'categoryId' in overrides
          ? overrides.categoryId
          : categoryId;
      const activeQuery = overrides?.q ?? query;

      try {
        const data = await listMarketplaceListingsRequest({
          categoryId: activeCategoryId || undefined,
          q: activeQuery.trim() || undefined,
          cursor: mode === 'more' ? cursorRef.current ?? undefined : undefined,
          limit: 24,
          minPriceCents: parsePriceCents(minPrice),
          maxPriceCents: parsePriceCents(maxPrice),
          condition: condition || undefined,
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
    [categoryId, query, minPrice, maxPrice, condition],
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
      setSegment('buy');
      void loadMeta();
      void loadListings('initial');
    }, [loadMeta, loadListings]),
  );

  const onSegmentChange = (next: MarketplaceSegment) => {
    if (next === 'sell') {
      navigation.navigate('MarketplaceListingEditor', {});
      return;
    }
    if (next === 'mine') {
      navigation.navigate('MarketplaceSellerListings');
      return;
    }
    setSegment('buy');
  };

  const selectCategory = (id: string | null) => {
    setCategoryId(id);
    setMoreOpen(false);
    cursorRef.current = null;
    void loadListings('initial', {categoryId: id});
  };

  const onToggleFavorite = async (listing: MarketplaceListing) => {
    if (favoriteBusy) return;
    setFavoriteBusy(listing.id);
    const prev = Boolean(listing.favoritedByMe);
    setItems(curr =>
      curr.map(i =>
        i.id === listing.id ? {...i, favoritedByMe: !prev} : i,
      ),
    );
    try {
      const res = await toggleMarketplaceFavoriteRequest(listing.id);
      setItems(curr =>
        curr.map(i =>
          i.id === listing.id ? {...i, favoritedByMe: res.favorited} : i,
        ),
      );
    } catch {
      setItems(curr =>
        curr.map(i =>
          i.id === listing.id ? {...i, favoritedByMe: prev} : i,
        ),
      );
    } finally {
      setFavoriteBusy(null);
    }
  };

  const cardWidth =
    (width - spacing.md * 2 - spacing.sm * (columns - 1)) / columns;

  const renderListing = ({item}: {item: MarketplaceListing}) => {
    const image = item.images?.[0];
    const favorited = Boolean(item.favoritedByMe);
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          navigation.navigate('MarketplaceListingDetail', {listingId: item.id})
        }
        style={({pressed}) => [
          styles.card,
          {
            width: cardWidth,
            borderColor: theme.border,
            backgroundColor: theme.surface,
            opacity: pressed ? 0.92 : 1,
          },
        ]}>
        <View style={styles.imageWrap}>
          {image ? (
            <RemoteImage
              uri={communityAssetUrl(String(image))}
              style={styles.thumb}
            />
          ) : (
            <View style={[styles.thumb, {backgroundColor: theme.bgMuted}]} />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={favorited ? 'Remove favourite' : 'Save listing'}
            hitSlop={8}
            onPress={e => {
              e.stopPropagation?.();
              void onToggleFavorite(item);
            }}
            style={[styles.favBtn, {backgroundColor: 'rgba(0,0,0,0.55)'}]}>
            <Icon
              name={favorited ? 'heart-fill' : 'heart'}
              size={16}
              color={favorited ? colors.orange : colors.ivory}
            />
          </Pressable>
        </View>
        <View style={styles.cardBody}>
          <Text numberOfLines={2} style={[styles.title, {color: theme.text}]}>
            {item.title}
          </Text>
          <Text style={[styles.price, {color: colors.orange}]}>
            {formatMarketplacePrice(item.priceCents, item.currency)}
          </Text>
          <Text numberOfLines={1} style={[styles.meta, {color: theme.textMuted}]}>
            {item.categoryName || 'Marketplace'}
            {item.locationText ? ` · ${item.locationText}` : ''}
          </Text>
          <Text numberOfLines={1} style={[styles.seller, {color: theme.stone}]}>
            By {marketplaceSellerName(item)}
          </Text>
        </View>
      </Pressable>
    );
  };

  const listHeader = (
    <View style={styles.headerBlock}>
      <AppHeader />
      <View style={styles.pagePad}>
        <Text style={[styles.pageTitle, {color: theme.text}]}>Marketplace</Text>
        <MarketplaceSegmentBar active={segment} onChange={onSegmentChange} />

        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchBox,
              {borderColor: theme.border, backgroundColor: theme.bgMuted},
            ]}>
            <Icon name="search" size={16} color={theme.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search listings"
              placeholderTextColor={theme.stone}
              style={[styles.searchInput, {color: theme.text}]}
              returnKeyType="search"
              onSubmitEditing={() => {
                cursorRef.current = null;
                void loadListings('initial');
              }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filters"
            onPress={() => setFiltersOpen(true)}
            style={[
              styles.filterBtn,
              {borderColor: theme.border, backgroundColor: theme.bgMuted},
            ]}>
            <Icon name="settings" size={18} color={theme.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cart"
            onPress={() => navigation.navigate('MarketplaceCart')}
            style={[
              styles.filterBtn,
              {borderColor: theme.border, backgroundColor: theme.bgMuted},
            ]}>
            <Icon name="trips" size={18} color={theme.text} />
          </Pressable>
        </View>

        <Text style={[styles.sectionLabel, {color: theme.textMuted}]}>
          Categories
        </Text>
        <View style={styles.categoryGrid}>
          {primaryCategories.map(cat => {
            const selected = categoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => selectCategory(selected ? null : cat.id)}
                style={[
                  styles.categoryTile,
                  {
                    width: `${100 / categoryColumns - 2}%` as unknown as number,
                    borderColor: selected ? colors.orange : theme.border,
                    backgroundColor: theme.surface,
                  },
                ]}>
                <Icon
                  name={marketplaceCategoryIcon(cat.slug)}
                  size={22}
                  color={selected ? colors.orange : theme.text}
                />
                <Text
                  numberOfLines={2}
                  style={[
                    styles.categoryLabel,
                    {color: selected ? colors.orange : theme.text},
                  ]}>
                  {marketplaceCategoryLabel(cat.slug, cat.name)}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => setMoreOpen(true)}
            style={[
              styles.categoryTile,
              {
                width: `${100 / categoryColumns - 2}%` as unknown as number,
                borderColor: theme.border,
                backgroundColor: theme.surface,
              },
            ]}>
            <Icon name="more" size={22} color={theme.text} />
            <Text style={[styles.categoryLabel, {color: theme.text}]}>More</Text>
          </Pressable>
        </View>

        <View style={styles.feedHeader}>
          <Text style={[styles.sectionTitle, {color: theme.text}]}>
            Latest listings
          </Text>
          <Pressable onPress={() => navigation.navigate('MarketplaceOrders')}>
            <Text style={{color: colors.orange, fontWeight: '600'}}>Orders</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );

  if (loading && items.length === 0 && !error) {
    return (
      <Screen edges={['top']} padded={false}>
        {listHeader}
        <LoadingState label="Loading marketplace..." />
      </Screen>
    );
  }

  return (
    <Screen edges={['top']} padded={false}>
      {error && items.length === 0 ? (
        <View style={{flex: 1}}>
          {listHeader}
          <ErrorState
            title="Marketplace unavailable"
            message={error}
            actionLabel="Retry"
            onAction={() => {
              void loadListings('initial');
            }}
          />
        </View>
      ) : (
        <FlatList
          data={items}
          key={`cols-${columns}`}
          keyExtractor={i => i.id}
          renderItem={renderListing}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? styles.row : undefined}
          ListHeaderComponent={listHeader}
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
                void loadMeta();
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
              title="No listings yet"
              message="Published member listings will appear here. Try another category or clear filters."
              actionLabel="Clear filters"
              onAction={() => {
                setCategoryId(null);
                setQuery('');
                setMinPrice('');
                setMaxPrice('');
                setCondition(null);
                cursorRef.current = null;
                void loadListings('initial', {categoryId: null, q: ''});
              }}
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.orange} style={styles.footer} />
            ) : undefined
          }
        />
      )}

      <Modal
        visible={moreOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMoreOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setMoreOpen(false)}>
          <Pressable
            style={[styles.sheet, {backgroundColor: theme.surface, borderColor: theme.border}]}
            onPress={e => e.stopPropagation?.()}>
            <Text style={[styles.sheetTitle, {color: theme.text}]}>
              All categories
            </Text>
            <View style={styles.moreList}>
              <Pressable
                onPress={() => selectCategory(null)}
                style={[styles.moreRow, {borderColor: theme.border}]}>
                <Text style={{color: theme.text}}>All listings</Text>
              </Pressable>
              {categories.map(cat => (
                <Pressable
                  key={cat.id}
                  onPress={() => selectCategory(cat.id)}
                  style={[styles.moreRow, {borderColor: theme.border}]}>
                  <Icon
                    name={marketplaceCategoryIcon(cat.slug)}
                    size={18}
                    color={categoryId === cat.id ? colors.orange : theme.text}
                  />
                  <Text
                    style={{
                      color: categoryId === cat.id ? colors.orange : theme.text,
                      flex: 1,
                    }}>
                    {cat.name}
                  </Text>
                </Pressable>
              ))}
              {moreCategories.length === 0 && categories.length === 0 ? (
                <Text style={{color: theme.textMuted}}>No categories available.</Text>
              ) : null}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={filtersOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFiltersOpen(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setFiltersOpen(false)}>
          <Pressable
            style={[styles.sheet, {backgroundColor: theme.surface, borderColor: theme.border}]}
            onPress={e => e.stopPropagation?.()}>
            <Text style={[styles.sheetTitle, {color: theme.text}]}>Filters</Text>
            <Text style={[styles.filterLabel, {color: theme.textMuted}]}>
              Price (AED)
            </Text>
            <View style={styles.priceRow}>
              <TextInput
                value={minPrice}
                onChangeText={setMinPrice}
                placeholder="Min"
                placeholderTextColor={theme.stone}
                keyboardType="decimal-pad"
                style={[
                  styles.priceInput,
                  {color: theme.text, borderColor: theme.border},
                ]}
              />
              <Text style={{color: theme.textMuted}}>—</Text>
              <TextInput
                value={maxPrice}
                onChangeText={setMaxPrice}
                placeholder="Max"
                placeholderTextColor={theme.stone}
                keyboardType="decimal-pad"
                style={[
                  styles.priceInput,
                  {color: theme.text, borderColor: theme.border},
                ]}
              />
            </View>
            <Text style={[styles.filterLabel, {color: theme.textMuted}]}>
              Condition
            </Text>
            <View style={styles.conditionRow}>
              {([null, 'new', 'used'] as const).map(value => {
                const selected = condition === value;
                const label =
                  value == null ? 'Any' : value === 'new' ? 'New' : 'Used';
                return (
                  <Pressable
                    key={label}
                    onPress={() => setCondition(value)}
                    style={[
                      styles.conditionChip,
                      {
                        borderColor: selected ? colors.orange : theme.border,
                        backgroundColor: selected
                          ? 'rgba(255,107,0,0.15)'
                          : 'transparent',
                      },
                    ]}>
                    <Text style={{color: selected ? colors.orange : theme.text}}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              onPress={() => {
                setFiltersOpen(false);
                cursorRef.current = null;
                void loadListings('initial');
              }}
              style={[styles.applyBtn, {backgroundColor: colors.orange}]}>
              <Text style={styles.applyLabel}>Apply filters</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerBlock: {marginBottom: spacing.sm},
  pagePad: {paddingHorizontal: spacing.md, gap: spacing.sm},
  pageTitle: {
    ...typography.hero,
    fontSize: 28,
    fontWeight: '700',
  },
  searchRow: {flexDirection: 'row', gap: spacing.xs, alignItems: 'center'},
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: spacing.sm,
    minHeight: 44,
  },
  searchInput: {flex: 1, ...typography.body, paddingVertical: spacing.xs},
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    ...typography.label,
    marginTop: spacing.xs,
  },
  sectionTitle: {...typography.title, fontSize: 16},
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  categoryTile: {
    aspectRatio: 1.05,
    minWidth: '30%',
    maxWidth: '32%',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    gap: spacing.xs,
  },
  categoryLabel: {
    ...typography.caption,
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 11,
  },
  feedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  list: {paddingHorizontal: spacing.md, paddingBottom: spacing.xxl},
  listEmpty: {flexGrow: 1},
  row: {gap: spacing.sm, justifyContent: 'flex-start'},
  card: {
    marginBottom: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    overflow: 'hidden',
  },
  imageWrap: {position: 'relative'},
  thumb: {width: '100%', height: 140},
  favBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {padding: spacing.sm, gap: 3},
  title: {...typography.caption, fontWeight: '700', fontSize: 13, minHeight: 34},
  price: {...typography.body, fontWeight: '700', fontSize: 15},
  meta: {...typography.caption, fontSize: 11},
  seller: {...typography.caption, fontSize: 11},
  footer: {paddingVertical: spacing.lg},
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.sm,
    maxHeight: '80%',
  },
  sheetTitle: {...typography.title, fontSize: 18, marginBottom: spacing.xs},
  moreList: {gap: spacing.xs},
  moreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filterLabel: {...typography.label, marginTop: spacing.xs},
  priceRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  priceInput: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    ...typography.body,
  },
  conditionRow: {flexDirection: 'row', gap: spacing.xs},
  conditionChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  applyBtn: {
    marginTop: spacing.md,
    borderRadius: 10,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  applyLabel: {color: colors.ivory, fontWeight: '700', fontSize: 15},
});
