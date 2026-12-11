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
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  AppHeader,
  Avatar,
  BackHeader,
  Button,
  EmptyState,
  ErrorState,
  Icon,
  LoadingState,
  RemoteImage,
  Screen,
  VideoPlayer,
} from '../../components';
import type {ApiError} from '../../api/client';
import {
  CommunityPost,
  communityAssetUrl,
  listCommunityFeedRequest,
  toggleCommunityReactionRequest,
} from '../../api/communityApi';
import {useIsMainTabRoot} from '../../navigation/useIsMainTabRoot';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const TAB_BAR_HEIGHT = 64;
const TAB_BAR_MIN_OFFSET = 10;

function authorName(post: CommunityPost): string {
  const a = post.author;
  const full = [a.firstName, a.lastName].filter(Boolean).join(' ');
  return full || a.username || 'Member';
}

function formatWhen(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export function CommunityFeedScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();
  const isTab = useIsMainTabRoot();
  const tabClearance = isTab
    ? TAB_BAR_HEIGHT + Math.max(insets.bottom, TAB_BAR_MIN_OFFSET) + spacing.lg
    : spacing.xxl;
  const [items, setItems] = useState<CommunityPost[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const cursorRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(async (mode: 'initial' | 'refresh' | 'more') => {
    if (mode === 'more' && !cursorRef.current) return;
    if (mode === 'initial') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);
    if (mode === 'more') setLoadingMore(true);
    if (mode !== 'more') {
      setError(null);
      cursorRef.current = null;
      setNextCursor(null);
    }
    try {
      const data = await listCommunityFeedRequest({
        cursor: mode === 'more' ? cursorRef.current ?? undefined : undefined,
        limit: 20,
      });
      cursorRef.current = data.nextCursor;
      setNextCursor(data.nextCursor);
      if (mode === 'more') {
        setItems(prev => {
          const ids = new Set(prev.map(p => p.id));
          const next = data.items.filter(p => !ids.has(p.id));
          return [...prev, ...next];
        });
      } else {
        setItems(data.items);
      }
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Could not load community feed');
      if (mode !== 'more') setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFeed('initial');
    }, [loadFeed]),
  );

  const onLike = async (post: CommunityPost) => {
    try {
      const res = await toggleCommunityReactionRequest(post.id, 'like');
      setItems(prev =>
        prev.map(p =>
          p.id === post.id
            ? {
                ...p,
                likedByMe: res.active,
                likeCount: Math.max(
                  0,
                  (p.likeCount || 0) + (res.active ? 1 : -1),
                ),
              }
            : p,
        ),
      );
    } catch {
      /* ignore toggle errors */
    }
  };

  const renderItem = ({item}: {item: CommunityPost}) => {
    const thumb = item.media[0];
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          navigation.navigate('CommunityPostDetail', {postId: item.id})
        }
        style={({pressed}) => [
          surfaces.glass,
          styles.card,
          {opacity: pressed ? 0.9 : 1},
        ]}>
        <View style={styles.cardHeader}>
          <Avatar
            uri={communityAssetUrl(item.author.avatarUrl)}
            size={40}
          />
          <View style={styles.headerCopy}>
            <Text style={[styles.author, {color: theme.text}]}>
              {authorName(item)}
            </Text>
            <Text style={[styles.meta, {color: theme.textMuted}]}>
              {formatWhen(item.publishedAt || item.createdAt)}
            </Text>
          </View>
        </View>
        {item.body ? (
          <Text numberOfLines={4} style={[styles.body, {color: theme.text}]}>
            {item.body}
          </Text>
        ) : null}
        {thumb ? (
          thumb.mediaType === 'video' ? (
            thumb.thumbUrl ? (
              <View style={styles.thumbWrap}>
                <RemoteImage
                  uri={communityAssetUrl(thumb.thumbUrl)}
                  style={styles.thumbInner}
                />
                <View style={styles.playBadge} pointerEvents="none">
                  <Icon name="play" size={18} color="#fff" />
                </View>
              </View>
            ) : (
              <VideoPlayer
                uri={communityAssetUrl(thumb.mediaUrl)}
                label="Community video preview"
                active={false}
                muted
                style={styles.videoThumb}
              />
            )
          ) : (
            <RemoteImage
              uri={communityAssetUrl(thumb.thumbUrl || thumb.mediaUrl)}
              style={styles.thumb}
            />
          )
        ) : null}
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Like post"
            onPress={() => {
              void onLike(item);
            }}
            style={styles.actionBtn}>
            <Icon
              name="star"
              size={18}
              color={item.likedByMe ? colors.orange : theme.textMuted}
            />
            <Text style={[styles.actionText, {color: theme.textMuted}]}>
              {item.likeCount ?? 0}
            </Text>
          </Pressable>
          <View style={styles.actionBtn}>
            <Icon name="mail" size={18} color={theme.textMuted} />
            <Text style={[styles.actionText, {color: theme.textMuted}]}>
              {item.commentCount ?? 0}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  const header = isTab ? (
    <AppHeader />
  ) : (
    <BackHeader title="Community" />
  );

  if (loading && items.length === 0 && !error) {
    return (
      <Screen edges={isTab ? ['top'] : undefined} padded={false}>
        {header}
        <LoadingState />
      </Screen>
    );
  }

  if (error && items.length === 0) {
    return (
      <Screen edges={isTab ? ['top'] : undefined} padded={false}>
        {header}
        <ErrorState
          title="Feed unavailable"
          message={error}
          actionLabel="Retry"
          onAction={() => {
            void loadFeed('initial');
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen edges={['top']} padded={false}>
      {header}
      <View style={styles.topBar}>
        <View style={styles.toolbar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Find members"
            onPress={() => navigation.navigate('CommunityMemberDiscovery')}
            style={({pressed}) => [{opacity: pressed ? 0.85 : 1}]}>
            <Icon name="search" size={22} color={theme.text} />
          </Pressable>
          <Button
            label="New post"
            variant="secondary"
            onPress={() => navigation.navigate('CommunityCompose')}
          />
        </View>
      </View>
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        removeClippedSubviews={false}
        contentContainerStyle={[
          styles.list,
          {paddingBottom: tabClearance},
          items.length === 0 && styles.listEmpty,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void loadFeed('refresh');
            }}
            tintColor={colors.orange}
          />
        }
        onEndReached={() => {
          if (!loadingMore && nextCursor) void loadFeed('more');
        }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          <EmptyState
            title="No posts yet"
            message="Stories and trip highlights from Keepers will appear here."
          />
        }
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator color={colors.orange} style={styles.footer} />
          ) : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {paddingHorizontal: spacing.md},
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  list: {paddingHorizontal: spacing.md},
  listEmpty: {flexGrow: 1, justifyContent: 'center'},
  card: {padding: spacing.md, marginBottom: spacing.sm},
  cardHeader: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  headerCopy: {flex: 1},
  author: {...typography.body, fontWeight: '600'},
  meta: {...typography.caption},
  body: {...typography.body, marginTop: spacing.sm},
  thumbWrap: {
    marginTop: spacing.sm,
    height: 180,
    borderRadius: 8,
    overflow: 'hidden',
  },
  thumbInner: {
    width: '100%',
    height: '100%',
  },
  thumb: {
    width: '100%',
    height: 180,
    borderRadius: 8,
    marginTop: spacing.sm,
  },
  videoThumb: {
    width: '100%',
    marginTop: spacing.sm,
    borderRadius: 8,
  },
  playBadge: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  actionBtn: {flexDirection: 'row', alignItems: 'center', gap: spacing.xs},
  actionText: {...typography.caption},
  footer: {paddingVertical: spacing.lg},
});