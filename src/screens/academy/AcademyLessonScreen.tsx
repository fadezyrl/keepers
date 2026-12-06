import React, {useEffect, useMemo, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useQueryClient} from '@tanstack/react-query';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  BackHeader,
  Button,
  ErrorState,
  LoadingState,
  RemoteImage,
  Screen,
} from '../../components';
import {showToast} from '../../alerts';
import {
  academyAssetUrl,
  updateAcademyLessonProgress,
} from '../../api/keepersApi';
import {queryKeys, useCacheSession} from '../../cache';
import {useCachedAcademyLesson} from '../../hooks/useCachedQueries';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'AcademyLesson'>;

export function AcademyLessonScreen({navigation, route}: Props) {
  const {manualSlug, lessonSlug} = route.params;
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const {activeUserId} = useCacheSession();
  const userId = activeUserId || '';
  const query = useCachedAcademyLesson(manualSlug, lessonSlug);
  const [saving, setSaving] = useState(false);

  const pack = query.data;
  const lesson = pack?.lesson;
  const siblings = pack?.lessons || [];

  const nextLesson = useMemo(() => {
    if (!lesson) return null;
    return (
      siblings.find(item => item.lessonNumber === lesson.lessonNumber + 1) ||
      null
    );
  }, [lesson, siblings]);

  useEffect(() => {
    if (!lesson?.id || lesson.status !== 'not_started') return;
    let cancelled = false;
    (async () => {
      try {
        const updated = await updateAcademyLessonProgress(
          lesson.id,
          'in_progress',
        );
        if (cancelled) return;
        queryClient.setQueryData(
          queryKeys.academy.manual(userId, manualSlug),
          updated,
        );
        queryClient.setQueryData(
          queryKeys.academy.lesson(userId, manualSlug, lessonSlug),
          (prev: typeof pack) =>
            prev
              ? {
                  ...prev,
                  lesson: {...prev.lesson, status: 'in_progress'},
                  progress: updated.progress,
                  lessons: updated.lessons.map(l => ({
                    id: l.id,
                    slug: l.slug,
                    lessonNumber: l.lessonNumber,
                    title: l.title,
                    status: l.status,
                  })),
                }
              : prev,
        );
      } catch {
        // Non-blocking — member can still read the lesson.
      }
    })();
    return () => {
      cancelled = true;
    };
    // Intentionally omit query object from deps to avoid refetch loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id, lesson?.status, lessonSlug, manualSlug, queryClient, userId]);

  const markComplete = async () => {
    if (!lesson?.id) return;
    setSaving(true);
    try {
      const updated = await updateAcademyLessonProgress(lesson.id, 'completed');
      queryClient.setQueryData(
        queryKeys.academy.manual(userId, manualSlug),
        updated,
      );
      await query.refetch();
      showToast({type: 'success', message: 'Lesson marked complete'});
      if (nextLesson) {
        navigation.replace('AcademyLesson', {
          manualSlug,
          lessonSlug: nextLesson.slug,
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Could not save progress',
      });
    } finally {
      setSaving(false);
    }
  };

  if (query.isLoading && !pack) {
    return (
      <Screen>
        <BackHeader title="Academy" />
        <LoadingState />
      </Screen>
    );
  }

  if ((query.isError && !pack) || !lesson) {
    return (
      <Screen>
        <BackHeader title="Academy" />
        <ErrorState
          title="Lesson unavailable"
          message="We could not load this Academy lesson."
          actionLabel="Retry"
          onAction={() => {
            void query.refetch();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      padded={false}
      edges={['top']}
      onRefresh={async () => {
        await query.refetch();
      }}>
      <View style={[styles.body, {paddingBottom: insets.bottom + spacing.xl}]}>
        <BackHeader title="Academy" />

        <Text style={[styles.eyebrow, {color: theme.textMuted}]}>
          Lesson {String(lesson.lessonNumber).padStart(2, '0')} / 10
        </Text>
        <Text style={[styles.title, {color: theme.text}]}>{lesson.title}</Text>
        {lesson.subtitle ? (
          <Text style={[styles.subtitle, {color: theme.textMuted}]}>
            {lesson.subtitle}
          </Text>
        ) : null}

        {lesson.illustrationUrl ? (
          <View
            style={[
              styles.illustrationWrap,
              {borderColor: theme.border, backgroundColor: theme.surface},
            ]}>
            <RemoteImage
              uri={academyAssetUrl(lesson.illustrationUrl)}
              style={styles.illustration}
            />
            <Text style={[styles.illustrationCaption, {color: theme.textMuted}]}>
              Original illustrated page from the official manual
            </Text>
          </View>
        ) : null}

        {(lesson.sections || []).map(section => (
          <View key={section.heading} style={styles.section}>
            <Text style={[styles.sectionHeading, {color: theme.text}]}>
              {section.heading}
            </Text>
            <Text style={[styles.sectionBody, {color: theme.textMuted}]}>
              {section.body}
            </Text>
          </View>
        ))}

        {(lesson.illustrationNotes || []).length > 0 ? (
          <View
            style={[
              styles.notes,
              {borderColor: theme.border, backgroundColor: theme.bgMuted},
            ]}>
            <Text style={[styles.notesTitle, {color: theme.text}]}>
              Illustration notes
            </Text>
            {lesson.illustrationNotes?.map(note => (
              <Text
                key={note}
                style={[styles.notesItem, {color: theme.textMuted}]}>
                • {note}
              </Text>
            ))}
          </View>
        ) : null}

        <View
          style={[
            styles.discussion,
            {
              borderColor: theme.dark ? 'rgba(243,240,234,0.25)' : colors.black,
              backgroundColor: theme.dark ? colors.black : colors.ivory,
            },
          ]}>
          <Text
            style={[
              styles.discussionEyebrow,
              {color: theme.dark ? colors.stone : colors.stone},
            ]}>
            WhatsApp discussion
          </Text>
          <Text
            style={[
              styles.discussionBody,
              {color: theme.dark ? colors.ivory : colors.black},
            ]}>
            {lesson.discussionPrompt}
          </Text>
        </View>

        <View style={styles.actions}>
          {lesson.status !== 'completed' ? (
            <Button
              label="Mark lesson complete"
              loading={saving}
              onPress={() => {
                void markComplete();
              }}
            />
          ) : nextLesson ? (
            <Button
              label={`Next: ${nextLesson.title}`}
              onPress={() =>
                navigation.replace('AcademyLesson', {
                  manualSlug,
                  lessonSlug: nextLesson.slug,
                })
              }
            />
          ) : (
            <Button
              label="Back to Academy"
              onPress={() => navigation.navigate('AcademyHub')}
            />
          )}
        </View>

        <View style={styles.navRow}>
          {siblings.map(item => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`Go to lesson ${item.lessonNumber}`}
              onPress={() =>
                navigation.replace('AcademyLesson', {
                  manualSlug,
                  lessonSlug: item.slug,
                })
              }
              style={[
                styles.navDot,
                {
                  backgroundColor:
                    item.slug === lesson.slug
                      ? theme.dark
                        ? colors.ivory
                        : colors.black
                      : theme.bgMuted,
                },
              ]}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: spacing.lg,
  },
  eyebrow: {
    ...typography.label,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.hero,
    fontSize: 30,
    lineHeight: 36,
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  illustrationWrap: {
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  illustration: {
    width: '100%',
    aspectRatio: 1190 / 1684,
  },
  illustrationCaption: {
    ...typography.label,
    fontSize: 9,
    padding: spacing.sm,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionHeading: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.xs,
  },
  sectionBody: {
    ...typography.body,
    lineHeight: 22,
  },
  notes: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  notesTitle: {
    ...typography.label,
    marginBottom: spacing.xs,
  },
  notesItem: {
    ...typography.caption,
    lineHeight: 18,
    marginBottom: 4,
  },
  discussion: {
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  discussionEyebrow: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  discussionBody: {
    ...typography.body,
    lineHeight: 22,
  },
  actions: {
    marginBottom: spacing.md,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  navDot: {
    width: 8,
    height: 8,
  },
});
