import React, {useMemo, useState} from 'react';
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  BackHeader,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  RemoteImage,
  Screen,
} from '../../components';
import {
  academyAssetUrl,
  DEFAULT_ACADEMY_SLUG,
} from '../../api/keepersApi';
import {useCachedAcademyManual} from '../../hooks/useCachedQueries';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'AcademyHub'>;

function statusLabel(status: string) {
  switch (status) {
    case 'completed':
      return 'Completed';
    case 'in_progress':
      return 'In progress';
    default:
      return 'Not started';
  }
}

export function AcademyHubScreen({navigation}: Props) {
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();
  const query = useCachedAcademyManual(DEFAULT_ACADEMY_SLUG);
  const [openingPdf, setOpeningPdf] = useState(false);

  const pack = query.data;
  const manual = pack?.manual;
  const progress = pack?.progress;
  const lessons = pack?.lessons || [];

  const resumeLesson = useMemo(() => {
    if (!progress?.resumeLessonSlug) return lessons[0];
    return (
      lessons.find(l => l.slug === progress.resumeLessonSlug) || lessons[0]
    );
  }, [lessons, progress?.resumeLessonSlug]);

  const ctaLabel =
    progress?.overallStatus === 'not_started'
      ? 'Start Learning'
      : progress?.overallStatus === 'completed'
        ? 'Review Lessons'
        : 'Continue Learning';

  const openPdf = async () => {
    const url = academyAssetUrl(manual?.pdfUrl);
    if (!url) return;
    setOpeningPdf(true);
    try {
      await Linking.openURL(url);
    } finally {
      setOpeningPdf(false);
    }
  };

  if (query.isLoading && !pack) {
    return (
      <Screen>
        <BackHeader title="Profile" />
        <LoadingState />
      </Screen>
    );
  }

  if (query.isError && !pack) {
    return (
      <Screen>
        <BackHeader title="Profile" />
        <ErrorState
          title="Academy unavailable"
          message="We could not load Keepers Adventure Academy."
          actionLabel="Retry"
          onAction={() => {
            void query.refetch();
          }}
        />
      </Screen>
    );
  }

  if (!manual) {
    return (
      <Screen>
        <BackHeader title="Profile" />
        <EmptyState
          title="No manual yet"
          message="Academy content will appear here once published."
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
        <BackHeader title="Profile" />

        <View style={styles.heroCopy}>
          <Text style={[styles.eyebrow, {color: theme.textMuted}]}>
            {manual.brandName || 'Keepers Adventure Academy'}
          </Text>
          <Text style={[styles.tagline, {color: theme.text}]}>
            {manual.tagline || 'Learn together. Explore together.'}
          </Text>
          <Text style={[styles.manualTitle, {color: theme.text}]}>
            {manual.title} – {manual.volumeLabel || 'Vol. 01'}
          </Text>
          {manual.subtitle ? (
            <Text style={[styles.subtitle, {color: theme.textMuted}]}>
              {manual.subtitle}
            </Text>
          ) : null}
        </View>

        {manual.coverImageUrl ? (
          <View
            style={[
              styles.coverWrap,
              {borderColor: theme.border, backgroundColor: theme.surface},
            ]}>
            <RemoteImage
              uri={academyAssetUrl(manual.coverImageUrl)}
              style={styles.coverImage}
            />
          </View>
        ) : null}

        <View
          style={[
            styles.progressCard,
            {backgroundColor: theme.surface, borderColor: theme.border},
          ]}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressLabel, {color: theme.textMuted}]}>
              Learning progress
            </Text>
            <Text style={[styles.statusText, {color: theme.textMuted}]}>
              {statusLabel(progress?.overallStatus || 'not_started')}
            </Text>
          </View>
          <Text style={[styles.progressStats, {color: theme.text}]}>
            {progress?.completedLessons ?? 0} of {progress?.totalLessons ?? 10}{' '}
            lessons complete
          </Text>
          <View style={[styles.track, {backgroundColor: theme.bgMuted}]}>
            <View
              style={[
                styles.fill,
                {
                  width: `${progress?.percentComplete ?? 0}%`,
                  backgroundColor: theme.dark ? colors.ivory : colors.black,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.actions}>
          <Button
            label={ctaLabel}
            onPress={() => {
              if (!resumeLesson) return;
              navigation.navigate('AcademyLesson', {
                manualSlug: manual.slug,
                lessonSlug: resumeLesson.slug,
              });
            }}
          />
          <Button
            label={openingPdf ? 'Opening PDF…' : 'Open full manual PDF'}
            variant="secondary"
            loading={openingPdf}
            onPress={() => {
              void openPdf();
            }}
          />
        </View>

        <View
          style={[
            styles.disclaimer,
            {borderColor: theme.border, backgroundColor: theme.bgMuted},
          ]}>
          <Text style={[styles.disclaimerTitle, {color: theme.text}]}>
            Important
          </Text>
          <Text style={[styles.disclaimerBody, {color: theme.textMuted}]}>
            {manual.disclaimer}
          </Text>
          {manual.vehicleGuidance ? (
            <Text
              style={[
                styles.disclaimerBody,
                styles.disclaimerGap,
                {color: theme.textMuted},
              ]}>
              {manual.vehicleGuidance}
            </Text>
          ) : null}
        </View>

        <Text style={[styles.sectionHeading, {color: theme.text}]}>
          Lessons
        </Text>
        <View style={styles.lessonList}>
          {lessons.map(lesson => (
            <Pressable
              key={lesson.id}
              accessibilityRole="button"
              accessibilityLabel={`Lesson ${lesson.lessonNumber}: ${lesson.title}`}
              android_ripple={{color: theme.bgMuted}}
              onPress={() =>
                navigation.navigate('AcademyLesson', {
                  manualSlug: manual.slug,
                  lessonSlug: lesson.slug,
                })
              }
              style={({pressed}) => [
                styles.lessonRow,
                {
                  borderColor: theme.border,
                  backgroundColor: pressed ? theme.bgMuted : theme.surface,
                },
              ]}>
              <View style={styles.lessonIndex}>
                <Text style={[styles.lessonNumber, {color: theme.textMuted}]}>
                  {String(lesson.lessonNumber).padStart(2, '0')}
                </Text>
              </View>
              <View style={styles.lessonCopy}>
                <Text style={[styles.lessonTitle, {color: theme.text}]}>
                  {lesson.title}
                </Text>
                {lesson.subtitle ? (
                  <Text
                    numberOfLines={2}
                    style={[styles.lessonSubtitle, {color: theme.textMuted}]}>
                    {lesson.subtitle}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.statusText, {color: theme.textMuted}]}>
                {statusLabel(lesson.status)}
              </Text>
            </Pressable>
          ))}
        </View>

        {manual.checklist?.title ? (
          <View style={styles.checklist}>
            <Text style={[styles.sectionHeading, {color: theme.text}]}>
              {manual.checklist.title}
            </Text>
            {(manual.checklist.items || []).map(item => (
              <View
                key={item.heading}
                style={[
                  styles.checklistItem,
                  {borderColor: theme.border, backgroundColor: theme.surface},
                ]}>
                <Text style={[styles.checklistHeading, {color: theme.text}]}>
                  {item.heading}
                </Text>
                <Text style={[styles.checklistBody, {color: theme.textMuted}]}>
                  {item.body}
                </Text>
              </View>
            ))}
            {manual.furtherLearningNote ? (
              <Text style={[styles.furtherNote, {color: theme.textMuted}]}>
                {manual.furtherLearningNote}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: spacing.lg,
  },
  heroCopy: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  eyebrow: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  tagline: {
    ...typography.hero,
    fontSize: 28,
    lineHeight: 34,
    marginBottom: spacing.sm,
  },
  manualTitle: {
    ...typography.title,
    fontSize: 18,
    letterSpacing: 0.2,
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.xs,
  },
  coverWrap: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  coverImage: {
    width: '100%',
    aspectRatio: 1190 / 1684,
  },
  progressCard: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  progressLabel: {
    ...typography.label,
  },
  statusText: {
    ...typography.label,
    fontSize: 10,
  },
  progressStats: {
    ...typography.body,
    marginBottom: spacing.sm,
  },
  track: {
    height: 4,
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  actions: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  disclaimer: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.xl,
  },
  disclaimerTitle: {
    ...typography.label,
    marginBottom: spacing.xs,
  },
  disclaimerBody: {
    ...typography.caption,
    lineHeight: 20,
  },
  disclaimerGap: {
    marginTop: spacing.sm,
  },
  sectionHeading: {
    ...typography.title,
    marginBottom: spacing.md,
  },
  lessonList: {
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  lessonRow: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  lessonIndex: {
    width: 36,
  },
  lessonNumber: {
    ...typography.label,
  },
  lessonCopy: {
    flex: 1,
  },
  lessonTitle: {
    ...typography.body,
    fontWeight: '600',
  },
  lessonSubtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  checklist: {
    marginBottom: spacing.lg,
  },
  checklistItem: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  checklistHeading: {
    ...typography.label,
    marginBottom: spacing.xs,
  },
  checklistBody: {
    ...typography.caption,
    lineHeight: 20,
  },
  furtherNote: {
    ...typography.caption,
    marginTop: spacing.sm,
    lineHeight: 20,
  },
});
