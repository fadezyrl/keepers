import React, {useCallback, useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useFocusEffect} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  Avatar,
  BackHeader,
  Button,
  EmptyState,
  ErrorState,
  Icon,
  Input,
  LoadingState,
  RemoteImage,
  Screen,
  VideoPlayer,
} from '../../components';
import {showAlert} from '../../alerts';
import type {ApiError} from '../../api/client';
import {
  CommunityComment,
  CommunityPost,
  addCommunityCommentRequest,
  communityAssetUrl,
  getCommunityPostRequest,
  listCommunityCommentsRequest,
  toggleCommunityReactionRequest,
} from '../../api/communityApi';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'CommunityPostDetail'>;

function authorLabel(first?: string | null, last?: string | null, user?: string | null) {
  const full = [first, last].filter(Boolean).join(' ');
  return full || user || 'Member';
}

export function CommunityPostDetailScreen({route}: Props) {
  const {postId} = route.params;
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();
  const [post, setPost] = useState<CommunityPost | null>(null);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, c] = await Promise.all([
        getCommunityPostRequest(postId),
        listCommunityCommentsRequest(postId, {limit: 50}),
      ]);
      setPost(p);
      setComments(c.items || []);
      const firstVideo = (p.media || []).find(m => m.mediaType === 'video');
      setActiveVideoId(firstVideo?.id || null);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Post not found');
      setPost(null);
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const onLike = async () => {
    if (!post) return;
    try {
      const res = await toggleCommunityReactionRequest(post.id, 'like');
      setPost({
        ...post,
        likedByMe: res.active,
        likeCount: Math.max(0, (post.likeCount || 0) + (res.active ? 1 : -1)),
      });
    } catch {
      /* ignore */
    }
  };

  const onSubmitComment = async () => {
    const text = commentText.trim();
    if (!text) return;
    setSubmitting(true);
    try {
      await addCommunityCommentRequest(postId, {body: text});
      setCommentText('');
      const c = await listCommunityCommentsRequest(postId, {limit: 50});
      setComments(c.items || []);
      if (post) {
        setPost({...post, commentCount: (post.commentCount || 0) + 1});
      }
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Comment failed',
        message: apiErr?.message || 'Try again',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !post) {
    return (
      <Screen>
        <BackHeader title="Post" />
        <LoadingState />
      </Screen>
    );
  }

  if (error || !post) {
    return (
      <Screen>
        <BackHeader title="Post" />
        <ErrorState
          title="Unavailable"
          message={error || 'Post not found'}
          actionLabel="Retry"
          onAction={() => {
            void refresh();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll={false} edges={['top']} padded={false}>
      <View style={styles.topBar}>
        <BackHeader title="Post" />
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}>
        <ScrollView
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          removeClippedSubviews={false}
          contentContainerStyle={[
            styles.body,
            {paddingBottom: spacing.xl},
          ]}>
          <View style={styles.cardHeader}>
            <Avatar
              uri={communityAssetUrl(post.author.avatarUrl)}
              size={44}
            />
            <Text style={[styles.author, {color: theme.text}]}>
              {authorLabel(
                post.author.firstName,
                post.author.lastName,
                post.author.username,
              )}
            </Text>
          </View>
          <Text style={[styles.postBody, {color: theme.text}]}>{post.body}</Text>
          {post.media.map(m =>
            m.mediaType === 'video' ? (
              <VideoPlayer
                key={m.id}
                uri={communityAssetUrl(m.mediaUrl)}
                poster={
                  m.thumbUrl ? communityAssetUrl(m.thumbUrl) : undefined
                }
                label="Community video"
                style={styles.mediaVideo}
                active={activeVideoId === m.id}
                onActivate={() => setActiveVideoId(m.id)}
                controls
                muted={false}
                repeat={false}
                resizeMode="contain"
              />
            ) : (
              <RemoteImage
                key={m.id}
                uri={communityAssetUrl(m.mediaUrl)}
                style={styles.media}
              />
            ),
          )}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void onLike();
              }}
              style={styles.actionBtn}>
              <Icon
                name="star"
                size={20}
                color={post.likedByMe ? colors.orange : theme.textMuted}
              />
              <Text style={{color: theme.textMuted}}>{post.likeCount ?? 0}</Text>
            </Pressable>
            <View style={styles.actionBtn}>
              <Icon name="mail" size={20} color={theme.textMuted} />
              <Text style={{color: theme.textMuted}}>
                {post.commentCount ?? comments.length}
              </Text>
            </View>
          </View>

          <Text style={[styles.section, {color: theme.textMuted}]}>Comments</Text>
          {comments.length === 0 ? (
            <EmptyState
              title="No comments"
              message="Be the first to reply."
            />
          ) : (
            comments.map(c => (
              <View key={c.id} style={[surfaces.glass, styles.comment]}>
                <Text style={[styles.commentAuthor, {color: theme.text}]}>
                  {authorLabel(
                    c.author.firstName,
                    c.author.lastName,
                    c.author.username,
                  )}
                </Text>
                <Text style={[styles.commentBody, {color: theme.textMuted}]}>
                  {c.body}
                </Text>
              </View>
            ))
          )}
        </ScrollView>

        <View
          style={[
            surfaces.glassPanel,
            styles.composer,
            {paddingBottom: Math.max(insets.bottom, spacing.md)},
          ]}>
          <Input
            label="Add a comment"
            value={commentText}
            onChangeText={setCommentText}
            placeholder="Write a reply…"
            multiline
          />
          <Button
            label={submitting ? 'Posting…' : 'Post comment'}
            loading={submitting}
            onPress={() => {
              void onSubmitComment();
            }}
          />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  topBar: {paddingHorizontal: spacing.md},
  body: {paddingHorizontal: spacing.md, paddingTop: spacing.sm},
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  author: {...typography.body, fontWeight: '600'},
  postBody: {...typography.body, marginBottom: spacing.md},
  media: {
    width: '100%',
    height: 220,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  mediaVideo: {
    width: '100%',
    marginBottom: spacing.sm,
    borderRadius: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginVertical: spacing.md,
  },
  actionBtn: {flexDirection: 'row', alignItems: 'center', gap: spacing.xs},
  section: {...typography.label, marginTop: spacing.lg, marginBottom: spacing.sm},
  comment: {padding: spacing.md, marginBottom: spacing.sm},
  commentAuthor: {...typography.caption, fontWeight: '600'},
  commentBody: {...typography.body, marginTop: spacing.xs},
  composer: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
});
