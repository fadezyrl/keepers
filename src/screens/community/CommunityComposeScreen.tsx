import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {
  BackHeader,
  Button,
  ImagePickerSheet,
  Input,
  Screen,
} from '../../components';
import {showAlert} from '../../alerts';
import type {ApiError, UploadCancelHandle} from '../../api/client';
import {createCommunityPostRequest} from '../../api/communityApi';
import {
  fetchMyTripHistory,
  uploadMediaRequest,
} from '../../api/keepersApi';
import {RootStackParamList} from '../../navigation/types';
import {MemberTripHistoryItem} from '../../types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';
import {
  createLocalVideoThumbnail,
  prepareMediaForUpload,
} from '../../utils/mediaCompress';

type Props = NativeStackScreenProps<RootStackParamList, 'CommunityCompose'>;

type DraftMedia = {
  localId: string;
  uri: string;
  name: string;
  type: string;
  fileSize?: number;
  mediaType: 'image' | 'video';
  caption: string;
  status: 'pending' | 'compressing' | 'uploading' | 'ready' | 'error' | 'cancelled';
  progress: number;
  publicUrl?: string;
  thumbUrl?: string;
  error?: string;
};

const MAX_MEDIA = 12;

function formatTripOption(item: MemberTripHistoryItem): string {
  const when = item.date
    ? new Date(item.date).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';
  const place = item.destination || item.title;
  return [item.title, place !== item.title ? place : null, when]
    .filter(Boolean)
    .join(' · ');
}

export function CommunityComposeScreen({navigation, route}: Props) {
  const theme = useThemeColors();
  const [body, setBody] = useState('');
  const [tripId, setTripId] = useState(route.params?.tripId || '');
  const [trips, setTrips] = useState<MemberTripHistoryItem[]>([]);
  const [tripsLoading, setTripsLoading] = useState(true);
  const [tripsError, setTripsError] = useState<string | null>(null);
  const [tripPickerOpen, setTripPickerOpen] = useState(false);
  const [media, setMedia] = useState<DraftMedia[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const cancelHandles = useRef<Record<string, UploadCancelHandle>>({});

  const uploading = useMemo(
    () =>
      media.some(m => m.status === 'uploading' || m.status === 'compressing'),
    [media],
  );

  const selectedTrip = useMemo(
    () => trips.find(t => t.tripId === tripId) || null,
    [trips, tripId],
  );

  useEffect(() => {
    let cancelled = false;
    setTripsLoading(true);
    setTripsError(null);
    void fetchMyTripHistory({filter: 'all', page: 1, limit: 50})
      .then(page => {
        if (cancelled) return;
        setTrips(page.items || []);
      })
      .catch(err => {
        if (cancelled) return;
        const apiErr = err as ApiError;
        setTripsError(apiErr?.message || 'Could not load your trips');
        setTrips([]);
      })
      .finally(() => {
        if (!cancelled) setTripsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateMedia = (localId: string, patch: Partial<DraftMedia>) => {
    setMedia(prev => prev.map(m => (m.localId === localId ? {...m, ...patch} : m)));
  };

  const uploadOne = async (item: DraftMedia) => {
    const handle: UploadCancelHandle = {current: null};
    cancelHandles.current[item.localId] = handle;
    updateMedia(item.localId, {
      status: 'compressing',
      progress: 0,
      error: undefined,
    });
    try {
      const prepared = await prepareMediaForUpload(
        {
          uri: item.uri,
          name: item.name,
          type: item.type,
          fileSize: item.fileSize,
        },
        progress => {
          updateMedia(item.localId, {
            status: 'compressing',
            progress: Math.round(progress.percent * 0.35),
          });
        },
      );

      let thumbUrl: string | undefined;
      if (item.mediaType === 'video') {
        const thumb = await createLocalVideoThumbnail(prepared.uri);
        if (thumb) {
          try {
            const uploadedThumb = await uploadMediaRequest(
              thumb,
              'gallery',
              undefined,
              handle,
            );
            thumbUrl = uploadedThumb.publicUrl;
          } catch {
            /* thumbnail is optional; video can still publish */
          }
        }
      }

      updateMedia(item.localId, {
        status: 'uploading',
        progress: 35,
      });
      const uploaded = await uploadMediaRequest(
        prepared,
        'gallery',
        progress => {
          updateMedia(item.localId, {
            status: 'uploading',
            progress: 35 + Math.round(progress.percent * 0.65),
          });
        },
        handle,
      );
      updateMedia(item.localId, {
        status: 'ready',
        progress: 100,
        publicUrl: uploaded.publicUrl,
        thumbUrl:
          item.mediaType === 'image' ? uploaded.publicUrl : thumbUrl,
        error: undefined,
      });
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr?.code === 'UPLOAD_CANCELLED') {
        updateMedia(item.localId, {
          status: 'cancelled',
          progress: 0,
          error: 'Cancelled',
        });
        return;
      }
      updateMedia(item.localId, {
        status: 'error',
        progress: 0,
        error:
          apiErr?.message ||
          (err instanceof Error ? err.message : 'Upload failed'),
      });
    } finally {
      delete cancelHandles.current[item.localId];
    }
  };

  const onPick = async (file: {
    uri: string;
    name: string;
    type: string;
    fileSize?: number;
  }) => {
    if (media.length >= MAX_MEDIA) {
      showAlert({
        type: 'warning',
        title: 'Media limit',
        message: `You can attach up to ${MAX_MEDIA} files.`,
      });
      return;
    }
    const mediaType = file.type.startsWith('video/') ? 'video' : 'image';
    const draft: DraftMedia = {
      localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      uri: file.uri,
      name: file.name,
      type: file.type,
      fileSize: file.fileSize,
      mediaType,
      caption: '',
      status: 'pending',
      progress: 0,
    };
    setMedia(prev => [...prev, draft]);
    setPickerOpen(false);
    await uploadOne(draft);
  };

  const removeMedia = (localId: string) => {
    cancelHandles.current[localId]?.current?.();
    delete cancelHandles.current[localId];
    setMedia(prev => prev.filter(m => m.localId !== localId));
  };

  const moveMedia = (localId: string, direction: -1 | 1) => {
    setMedia(prev => {
      const index = prev.findIndex(m => m.localId === localId);
      if (index < 0) return prev;
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  };

  const retryMedia = (item: DraftMedia) => {
    void uploadOne(item);
  };

  const cancelUpload = (localId: string) => {
    cancelHandles.current[localId]?.current?.();
  };

  const onPublish = async () => {
    const text = body.trim();
    const ready = media.filter(m => m.status === 'ready' && m.publicUrl);
    if (!text && ready.length === 0) {
      showAlert({
        type: 'warning',
        title: 'Add content',
        message: 'Write a story or attach at least one photo or video.',
      });
      return;
    }
    if (media.some(m => m.status === 'uploading' || m.status === 'compressing')) {
      showAlert({
        type: 'warning',
        title: 'Uploads in progress',
        message: 'Wait for uploads to finish, or cancel them first.',
      });
      return;
    }
    if (media.some(m => m.status === 'error' || m.status === 'cancelled')) {
      showAlert({
        type: 'warning',
        title: 'Fix media first',
        message: 'Retry or remove failed uploads before publishing.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const hasVideo = ready.some(m => m.mediaType === 'video');
      const hasImage = ready.some(m => m.mediaType === 'image');
      const postType =
        hasVideo && !text && ready.length === 1
          ? 'video'
          : hasImage && !text && !hasVideo
            ? 'photo'
            : tripId.trim()
              ? 'trip_share'
              : 'story';
      const captionParts = ready
        .map(m => m.caption.trim())
        .filter(Boolean);
      const composedBody =
        text ||
        (captionParts.length ? captionParts.join('\n') : 'Shared adventure media');

      const post = await createCommunityPostRequest({
        body: composedBody,
        postType,
        status: 'published',
        tripId: tripId.trim() || null,
        media: ready.map(m => ({
          mediaUrl: m.publicUrl!,
          mediaType: m.mediaType,
          thumbUrl:
            m.mediaType === 'image'
              ? m.publicUrl
              : m.thumbUrl || undefined,
        })),
      });
      showAlert({
        type: 'success',
        title: 'Published',
        message: 'Your story is live in the community feed.',
      });
      navigation.replace('CommunityPostDetail', {postId: post.id});
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Could not publish',
        message: apiErr?.message || 'Try again',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen scroll>
      <BackHeader title="New post" />
      <View style={styles.body}>
        <Text style={[styles.hint, {color: theme.textMuted}]}>
          Share photos, video, or a field story with fellow Keepers. Media
          uploads to your secure gallery space.
        </Text>
        <Input
          label="Your story"
          value={body}
          onChangeText={setBody}
          placeholder="What happened on the trail?"
          multiline
          style={styles.textArea}
        />

        <Text style={[styles.fieldLabel, {color: theme.textMuted}]}>
          My Trips (optional)
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Select a trip"
          onPress={() => setTripPickerOpen(true)}
          style={[
            surfaces.glass,
            styles.tripSelect,
            {borderColor: theme.border},
          ]}>
          {tripsLoading ? (
            <View style={styles.tripSelectRow}>
              <ActivityIndicator color={colors.orange} size="small" />
              <Text style={{color: theme.textMuted}}>Loading your trips…</Text>
            </View>
          ) : selectedTrip ? (
            <View style={styles.tripSelectCopy}>
              <Text style={[styles.tripSelectTitle, {color: theme.text}]}>
                {selectedTrip.title}
              </Text>
              <Text style={[styles.tripSelectMeta, {color: theme.textMuted}]}>
                {formatTripOption(selectedTrip)}
              </Text>
            </View>
          ) : (
            <Text style={{color: theme.textMuted}}>
              {tripsError
                ? 'Could not load trips — tap to retry'
                : trips.length === 0
                  ? 'No trips yet'
                  : 'Link a trip you joined'}
            </Text>
          )}
        </Pressable>
        {tripId ? (
          <Pressable
            onPress={() => setTripId('')}
            style={styles.clearTrip}
            accessibilityRole="button"
            accessibilityLabel="Clear selected trip">
            <Text style={{color: colors.orange}}>Clear trip</Text>
          </Pressable>
        ) : null}

        <View style={styles.mediaHeader}>
          <Text style={[styles.section, {color: theme.text}]}>
            Media ({media.length}/{MAX_MEDIA})
          </Text>
          <Button
            label="Add media"
            variant="secondary"
            disabled={media.length >= MAX_MEDIA || submitting}
            onPress={() => setPickerOpen(true)}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.mediaRow}>
          {media.map((item, index) => (
            <View
              key={item.localId}
              style={[surfaces.media, styles.mediaCard, {borderColor: theme.border}]}>
              {item.mediaType === 'image' ? (
                <Image source={{uri: item.uri}} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.videoThumb]}>
                  <Text style={{color: theme.text}}>Video</Text>
                </View>
              )}
              {item.status === 'uploading' || item.status === 'compressing' ? (
                <View style={styles.overlay}>
                  <ActivityIndicator color={colors.orange} />
                  <Text style={styles.progressText}>
                    {item.status === 'compressing'
                      ? `Optimizing ${item.progress}%`
                      : `${item.progress}%`}
                  </Text>
                  <Pressable onPress={() => cancelUpload(item.localId)}>
                    <Text style={styles.cancelText}>Cancel</Text>
                  </Pressable>
                </View>
              ) : null}
              {item.status === 'error' || item.status === 'cancelled' ? (
                <View style={styles.overlay}>
                  <Text style={styles.errorText}>{item.error || 'Failed'}</Text>
                  <Pressable onPress={() => retryMedia(item)}>
                    <Text style={styles.retryText}>Retry</Text>
                  </Pressable>
                </View>
              ) : null}
              <Input
                label="Caption"
                value={item.caption}
                onChangeText={value => updateMedia(item.localId, {caption: value})}
                placeholder="Optional"
                style={styles.caption}
              />
              <View style={styles.mediaActions}>
                <Pressable
                  disabled={index === 0}
                  onPress={() => moveMedia(item.localId, -1)}
                  accessibilityLabel="Move media earlier">
                  <Text style={{color: index === 0 ? theme.textMuted : colors.orange}}>
                    ←
                  </Text>
                </Pressable>
                <Pressable
                  disabled={index === media.length - 1}
                  onPress={() => moveMedia(item.localId, 1)}
                  accessibilityLabel="Move media later">
                  <Text
                    style={{
                      color:
                        index === media.length - 1
                          ? theme.textMuted
                          : colors.orange,
                    }}>
                    →
                  </Text>
                </Pressable>
                <Pressable onPress={() => removeMedia(item.localId)}>
                  <Text style={{color: colors.orange}}>Remove</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </ScrollView>

        <Button
          label={
            submitting ? 'Publishing…' : uploading ? 'Waiting for uploads…' : 'Publish'
          }
          loading={submitting}
          disabled={submitting || uploading}
          onPress={() => {
            void onPublish();
          }}
        />
      </View>

      <Modal
        visible={tripPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setTripPickerOpen(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setTripPickerOpen(false)}>
          <Pressable
            style={[surfaces.sheet, styles.modalSheet]}
            onPress={e => e.stopPropagation()}>
            <Text style={[styles.modalTitle, {color: theme.text}]}>My Trips</Text>
            <Text style={[styles.hint, {color: theme.textMuted}]}>
              Link a trip you registered for or attended.
            </Text>
            {tripsLoading ? (
              <ActivityIndicator
                color={colors.orange}
                style={{marginVertical: spacing.lg}}
              />
            ) : tripsError ? (
              <View style={styles.emptyTrips}>
                <Text style={{color: theme.textMuted}}>{tripsError}</Text>
                <Button
                  label="Retry"
                  variant="secondary"
                  onPress={() => {
                    setTripPickerOpen(false);
                    setTripsLoading(true);
                    void fetchMyTripHistory({filter: 'all', page: 1, limit: 50})
                      .then(page => {
                        setTrips(page.items || []);
                        setTripsError(null);
                      })
                      .catch(err => {
                        const apiErr = err as ApiError;
                        setTripsError(
                          apiErr?.message || 'Could not load your trips',
                        );
                      })
                      .finally(() => setTripsLoading(false));
                  }}
                  style={{marginTop: spacing.md}}
                />
              </View>
            ) : trips.length === 0 ? (
              <Text
                style={[
                  styles.hint,
                  {color: theme.textMuted, marginTop: spacing.md},
                ]}>
                You have no trip history yet. Join a drive first, then share it
                here.
              </Text>
            ) : (
              <ScrollView style={styles.tripList}>
                {trips.map(item => {
                  const selected = item.tripId === tripId;
                  return (
                    <Pressable
                      key={item.tripId}
                      style={[
                        surfaces.glass,
                        styles.tripRow,
                        selected && {borderColor: colors.orange},
                      ]}
                      onPress={() => {
                        setTripId(item.tripId);
                        setTripPickerOpen(false);
                      }}>
                      <Text style={[styles.tripSelectTitle, {color: theme.text}]}>
                        {item.title}
                      </Text>
                      <Text style={[styles.tripSelectMeta, {color: theme.textMuted}]}>
                        {formatTripOption(item)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
            <Button
              label="Close"
              variant="secondary"
              onPress={() => setTripPickerOpen(false)}
              style={{marginTop: spacing.md}}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <ImagePickerSheet
        visible={pickerOpen}
        title="Attach adventure media"
        mediaType="mixed"
        uploading={uploading}
        onClose={() => setPickerOpen(false)}
        onSelect={file => {
          void onPick(file);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  hint: {...typography.caption, marginBottom: spacing.md},
  textArea: {minHeight: 120, textAlignVertical: 'top'},
  fieldLabel: {...typography.label, marginBottom: spacing.xs},
  tripSelect: {
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  tripSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tripSelectCopy: {gap: 4},
  tripSelectTitle: {...typography.body, fontWeight: '600'},
  tripSelectMeta: {...typography.caption},
  clearTrip: {marginBottom: spacing.md, alignSelf: 'flex-start'},
  section: {...typography.title, fontSize: 16},
  mediaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  mediaRow: {gap: spacing.md, paddingBottom: spacing.md},
  mediaCard: {
    width: 180,
    padding: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  thumb: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    backgroundColor: '#0A0A0A',
  },
  videoThumb: {alignItems: 'center', justifyContent: 'center'},
  overlay: {
    ...StyleSheet.absoluteFill,
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    height: 120,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  progressText: {color: '#F5F5F5', ...typography.caption},
  cancelText: {color: colors.orange, ...typography.caption},
  errorText: {color: '#F5F5F5', ...typography.caption, textAlign: 'center'},
  retryText: {color: colors.orange, ...typography.caption},
  caption: {marginTop: spacing.sm},
  mediaActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '70%',
    padding: spacing.lg,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  modalTitle: {...typography.title, marginBottom: spacing.xs},
  tripList: {marginTop: spacing.sm},
  tripRow: {
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyTrips: {marginTop: spacing.md},
});
