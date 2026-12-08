import React, {useEffect, useMemo, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {showAlert} from '../../alerts';
import {
  BackHeader,
  BusyOverlay,
  Button,
  ErrorState,
  Input,
  LoadingState,
  Screen,
  StarRating,
} from '../../components';
import {
  fetchReviewEligibility,
  submitMarshallReviewRequest,
  submitTripReviewRequest,
} from '../../api/keepersApi';
import {invalidateAfterTripMutation, useCacheSession} from '../../cache';
import {useApp} from '../../context/AppContext';
import {RootStackParamList} from '../../navigation/types';
import {goBackSafely, parentsFor} from '../../navigation/backNavigation';
import {spacing, surfaces, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'ReviewAdventure'>;

type MarshallTarget = {
  id: string;
  name: string;
  roleLabel?: string;
  alreadyReviewed: boolean;
  canReview: boolean;
};

const MARSHALL_DIMS: Array<{key: string; label: string}> = [
  {key: 'leadership', label: 'Leadership'},
  {key: 'communication', label: 'Communication'},
  {key: 'safetyManagement', label: 'Safety Management'},
  {key: 'drivingGuidance', label: 'Driving Guidance'},
  {key: 'overallPerformance', label: 'Overall Performance'},
];

export function ReviewAdventureScreen({navigation, route}: Props) {
  const theme = useThemeColors();
  const {user} = useApp();
  const {queryClient, activeUserId} = useCacheSession();
  const {tripId, tripTitle} = route.params;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canReviewTrip, setCanReviewTrip] = useState(false);
  const [myTripReview, setMyTripReview] = useState<{
    overallRating: number;
    comment?: string | null;
    highlights?: string | null;
  } | null>(null);
  const [marshalls, setMarshalls] = useState<MarshallTarget[]>([]);
  const [step, setStep] = useState<'trip' | 'marshall' | 'done'>('trip');
  const [activeMarshallId, setActiveMarshallId] = useState<string | null>(null);

  const [tripRating, setTripRating] = useState(5);
  const [tripComment, setTripComment] = useState('');
  const [tripHighlights, setTripHighlights] = useState('');
  const [marshallScores, setMarshallScores] = useState<Record<string, number>>({
    leadership: 5,
    communication: 5,
    safetyManagement: 5,
    drivingGuidance: 5,
    overallPerformance: 5,
  });
  const [marshallComment, setMarshallComment] = useState('');

  const pendingMarshalls = useMemo(
    () => marshalls.filter(m => m.canReview),
    [marshalls],
  );
  const activeMarshall = marshalls.find(m => m.id === activeMarshallId) || null;

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchReviewEligibility(tripId);
      setCanReviewTrip(data.canReviewTrip);
      setMyTripReview(data.myTripReview);
      setMarshalls(data.marshalls || []);
      if (data.myTripReview) {
        setTripRating(data.myTripReview.overallRating || 5);
        setTripComment(data.myTripReview.comment || '');
        setTripHighlights(data.myTripReview.highlights || '');
      }
      if (!data.canReviewTrip) {
        setError(
          data.completed
            ? 'Only members who attended this adventure can leave a review.'
            : 'Reviews open after the adventure is marked completed.',
        );
        setStep('done');
      } else if (data.myTripReview) {
        const next = (data.marshalls || []).find(m => m.canReview);
        if (next) {
          setActiveMarshallId(next.id);
          setStep('marshall');
        } else {
          setStep('done');
        }
      } else {
        setStep('trip');
      }
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String((err as {message: string}).message)
          : 'Unable to load review options.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [tripId]);

  const submitTrip = async () => {
    setSaving(true);
    setError(null);
    try {
      await submitTripReviewRequest(tripId, {
        overallRating: tripRating,
        comment: tripComment.trim() || undefined,
        highlights: tripHighlights.trim() || undefined,
        allowUpdate: Boolean(myTripReview),
      });
      const uid = user.id || activeUserId;
      if (uid) {
        await invalidateAfterTripMutation(queryClient, uid, tripId);
      }
      const next = pendingMarshalls[0] || null;
      if (next) {
        setMyTripReview({
          overallRating: tripRating,
          comment: tripComment,
          highlights: tripHighlights,
        });
        setActiveMarshallId(next.id);
        setStep('marshall');
      } else {
        setStep('done');
        showAlert({
          type: 'success',
          title: 'Thank you',
          message: 'Your adventure review was submitted.',
          buttonText: 'Done',
          onClose: () =>
            goBackSafely(navigation, parentsFor('ReviewAdventure', route.params)),
        });
      }
    } catch (err) {
      const message =
        err && typeof err === 'object' && 'message' in err
          ? String((err as {message: string}).message)
          : 'Unable to submit trip review.';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const submitMarshall = async () => {
    if (!activeMarshallId) return;
    setSaving(true);
    setError(null);
    try {
      await submitMarshallReviewRequest(tripId, {
        marshallId: activeMarshallId,
        scores: {
          leadership: marshallScores.leadership,
          communication: marshallScores.communication,
          safetyManagement: marshallScores.safetyManagement,
          drivingGuidance: marshallScores.drivingGuidance,
          overallPerformance: marshallScores.overallPerformance,
        },
        comment: marshallComment.trim() || undefined,
      });
      const uid = user.id || activeUserId;
      if (uid) {
        await invalidateAfterTripMutation(queryClient, uid, tripId);
      }
      const remaining = pendingMarshalls.filter(m => m.id !== activeMarshallId);
      setMarshalls(prev =>
        prev.map(m =>
          m.id === activeMarshallId
            ? {...m, alreadyReviewed: true, canReview: false}
            : m,
        ),
      );
      setMarshallComment('');
      setMarshallScores({
        leadership: 5,
        communication: 5,
        safetyManagement: 5,
        drivingGuidance: 5,
        overallPerformance: 5,
      });
      if (remaining[0]) {
        setActiveMarshallId(remaining[0].id);
      } else {
        setStep('done');
        showAlert({
          type: 'success',
          title: 'Reviews complete',
          message: 'Thanks for helping Keepers improve every adventure.',
          buttonText: 'Done',
          onClose: () =>
            goBackSafely(navigation, parentsFor('ReviewAdventure', route.params)),
        });
      }
    } catch (err) {
      const message =
        err && typeof err === 'object' && 'message' in err
          ? String((err as {message: string}).message)
          : 'Unable to submit Ranger review.';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Screen>
        <BackHeader />
        <LoadingState label="Loading review…" />
      </Screen>
    );
  }

  if (!canReviewTrip && step === 'done' && error) {
    return (
      <Screen>
        <BackHeader />
        <ErrorState
          title="Reviews unavailable"
          message={error}
          actionLabel="Retry"
          onAction={() => {
            void load();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <BackHeader />
      <Text style={[styles.kicker, {color: theme.textMuted}]}>After the drive</Text>
      <Text style={[styles.title, {color: theme.text}]}>
        {step === 'marshall' ? 'Review Ranger' : 'Review adventure'}
      </Text>
      <Text style={[styles.sub, {color: theme.textMuted}]}>
        {tripTitle || 'Completed adventure'}
      </Text>

      {step === 'trip' ? (
        <View style={[surfaces.glassPanel, styles.module]}>
          <StarRating
            label="Overall experience"
            value={tripRating}
            onChange={setTripRating}
          />
          <Input
            label="Feedback"
            value={tripComment}
            onChangeText={setTripComment}
            placeholder="How was the adventure?"
            multiline
            numberOfLines={4}
            style={{minHeight: 100, textAlignVertical: 'top'}}
          />
          <Input
            label="Highlights (optional)"
            value={tripHighlights}
            onChangeText={setTripHighlights}
            placeholder="A moment worth remembering"
          />
          {error ? (
            <Text style={[styles.error, {color: theme.text}]}>{error}</Text>
          ) : null}
          <Button
            label={myTripReview ? 'Update trip review' : 'Submit trip review'}
            onPress={submitTrip}
            loading={saving}
            style={{marginTop: spacing.md}}
          />
          {pendingMarshalls.length > 0 ? (
            <Button
              label="Skip to Ranger review"
              variant="ghost"
              onPress={() => {
                setActiveMarshallId(pendingMarshalls[0].id);
                setStep('marshall');
              }}
              style={{marginTop: spacing.sm}}
            />
          ) : null}
        </View>
      ) : null}

      {step === 'marshall' && activeMarshall ? (
        <View style={[surfaces.glassPanel, styles.module]}>
          <Text style={[styles.marshallName, {color: theme.text}]}>
            {activeMarshall.name}
          </Text>
          <Text style={[styles.sub, {color: theme.textMuted, marginBottom: spacing.md}]}>
            {activeMarshall.roleLabel || 'Ranger'}
          </Text>
          {MARSHALL_DIMS.map(dim => (
            <StarRating
              key={dim.key}
              label={dim.label}
              value={marshallScores[dim.key] || 3}
              onChange={value =>
                setMarshallScores(prev => ({...prev, [dim.key]: value}))
              }
              size={24}
            />
          ))}
          <Input
            label="Feedback (optional)"
            value={marshallComment}
            onChangeText={setMarshallComment}
            placeholder="Leadership, communication, guidance…"
            multiline
            numberOfLines={3}
            style={{minHeight: 80, textAlignVertical: 'top'}}
          />
          {error ? (
            <Text style={[styles.error, {color: theme.text}]}>{error}</Text>
          ) : null}
          <Button
            label="Submit Ranger review"
            onPress={submitMarshall}
            loading={saving}
            style={{marginTop: spacing.md}}
          />
        </View>
      ) : null}

      {step === 'done' && canReviewTrip ? (
        <View style={[surfaces.glass, styles.module]}>
          <Text style={[styles.doneTitle, {color: theme.text}]}>
            You’re all set
          </Text>
          <Text style={[styles.sub, {color: theme.textMuted}]}>
            Published reviews help fellow Keepers choose their next adventure.
          </Text>
          <Button
            label="Close"
            onPress={() =>
              goBackSafely(navigation, parentsFor('ReviewAdventure', route.params))
            }
            style={{marginTop: spacing.lg}}
          />
        </View>
      ) : null}

      <BusyOverlay visible={saving} message="Submitting…" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {...typography.label},
  title: {...typography.hero, fontSize: 28, marginTop: spacing.xs},
  sub: {
    ...typography.subtitle,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  module: {
    padding: spacing.md,
    marginBottom: spacing.xxl,
  },
  marshallName: {...typography.title, fontSize: 20},
  doneTitle: {...typography.title, fontSize: 22},
  error: {...typography.caption, marginTop: spacing.sm},
});
