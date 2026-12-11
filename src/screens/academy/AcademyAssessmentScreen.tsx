import React, {useCallback, useMemo, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useFocusEffect} from '@react-navigation/native';
import {
  BackHeader,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
} from '../../components';
import {showAlert} from '../../alerts';
import type {ApiError} from '../../api/client';
import {
  AcademyAssessmentPack,
  getManualAssessmentRequest,
  submitAssessmentAttemptRequest,
} from '../../api/communityApi';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'AcademyAssessment'>;

type OptionItem = {id?: string; label?: string; value?: string; text?: string};

function normalizeOptions(raw: unknown): OptionItem[] {
  if (!Array.isArray(raw)) return [];
  return raw as OptionItem[];
}

function optionLabel(opt: OptionItem, index: number): string {
  return (
    opt.label ||
    opt.text ||
    opt.value ||
    opt.id ||
    `Option ${index + 1}`
  );
}

function optionValue(opt: OptionItem, index: number): string {
  return String(opt.id ?? opt.value ?? index);
}

export function AcademyAssessmentScreen({route, navigation}: Props) {
  const {manualId, manualTitle} = route.params;
  const theme = useThemeColors();
  const [pack, setPack] = useState<AcademyAssessmentPack | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    passed: boolean;
    passingScore: number;
  } | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await getManualAssessmentRequest(manualId);
      setPack(data);
      setAnswers({});
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Assessment unavailable');
      setPack(null);
    } finally {
      setLoading(false);
    }
  }, [manualId]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const assessment = pack?.assessment;
  const questions = pack?.questions || [];

  const allAnswered = useMemo(() => {
    if (!questions.length) return false;
    return questions.every(q => answers[String(q.id)]);
  }, [answers, questions]);

  const onSubmit = async () => {
    if (!assessment || !allAnswered) {
      showAlert({
        type: 'warning',
        title: 'Answer all questions',
        message: 'Select an answer for each question before submitting.',
      });
      return;
    }
    setSubmitting(true);
    try {
      const payload = Object.fromEntries(
        Object.entries(answers).map(([k, v]) => [k, v]),
      );
      const res = await submitAssessmentAttemptRequest(assessment.id, payload);
      setResult({
        score: res.score,
        passed: res.passed,
        passingScore: res.passingScore,
      });
      if (res.passed) {
        showAlert({
          type: 'success',
          title: 'Passed',
          message: 'Your Academy certificate has been recorded.',
        });
      } else {
        showAlert({
          type: 'warning',
          title: 'Not passed',
          message: `Score ${res.score}% — passing is ${res.passingScore}%.`,
        });
      }
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Submit failed',
        message: apiErr?.message || 'Try again',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !pack) {
    return (
      <Screen>
        <BackHeader title="Assessment" />
        <LoadingState />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <BackHeader title="Assessment" />
        <ErrorState
          title="Assessment unavailable"
          message={error}
          actionLabel="Retry"
          onAction={() => {
            void refresh();
          }}
        />
      </Screen>
    );
  }

  if (!assessment) {
    return (
      <Screen>
        <BackHeader title="Assessment" />
        <EmptyState
          title="No assessment yet"
          message="An assessment will appear when published for this manual."
        />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <BackHeader title="Assessment" />
      <View style={styles.body}>
        <Text style={[styles.title, {color: theme.text}]}>
          {assessment.title || manualTitle || 'Manual assessment'}
        </Text>
        <Text style={[styles.meta, {color: theme.textMuted}]}>
          Pass score {assessment.passingScore}% · up to{' '}
          {assessment.maxAttempts} attempts
        </Text>

        {result ? (
          <View style={[surfaces.glassPanel, styles.result]}>
            <Text style={[styles.resultScore, {color: colors.orange}]}>
              {result.score}%
            </Text>
            <Text style={{color: theme.text}}>
              {result.passed ? 'Passed' : 'Not passed'} (need{' '}
              {result.passingScore}%)
            </Text>
            {result.passed ? (
              <Button
                label="View certificates"
                variant="secondary"
                onPress={() => navigation.navigate('AcademyCertificates')}
              />
            ) : (
              <Button
                label="Try again"
                variant="secondary"
                onPress={() => {
                  setResult(null);
                  setAnswers({});
                }}
              />
            )}
          </View>
        ) : null}

        {questions.map((q, qIndex) => {
          const opts = normalizeOptions(q.options);
          return (
            <View key={q.id} style={[surfaces.glass, styles.question]}>
              <Text style={[styles.prompt, {color: theme.text}]}>
                {qIndex + 1}. {q.prompt}
              </Text>
              {opts.length === 0 ? (
                <Text style={[styles.meta, {color: theme.textMuted}]}>
                  No options configured for this question.
                </Text>
              ) : (
                opts.map((opt, idx) => {
                  const value = optionValue(opt, idx);
                  const selected = answers[String(q.id)] === value;
                  return (
                    <Pressable
                      key={`${q.id}-${value}`}
                      accessibilityRole="radio"
                      accessibilityState={{selected}}
                      onPress={() =>
                        setAnswers(prev => ({...prev, [String(q.id)]: value}))
                      }
                      style={({pressed}) => [
                        styles.option,
                        {
                          borderColor: selected ? colors.orange : theme.border,
                          opacity: pressed ? 0.9 : 1,
                        },
                      ]}>
                      <Text style={{color: theme.text}}>
                        {optionLabel(opt, idx)}
                      </Text>
                    </Pressable>
                  );
                })
              )}
            </View>
          );
        })}

        {!result ? (
          <Button
            label={submitting ? 'Submitting…' : 'Submit attempt'}
            loading={submitting}
            onPress={() => {
              void onSubmit();
            }}
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  title: {...typography.hero, fontSize: 20},
  meta: {...typography.caption, marginTop: spacing.xs, marginBottom: spacing.lg},
  question: {padding: spacing.md, marginBottom: spacing.sm},
  prompt: {...typography.body, fontWeight: '600', marginBottom: spacing.sm},
  option: {
    padding: spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: spacing.xs,
  },
  result: {
    padding: spacing.md,
    marginBottom: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
  },
  resultScore: {fontSize: 28, fontWeight: '700'},
});