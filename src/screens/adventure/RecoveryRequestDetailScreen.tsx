import React, {useCallback, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {RouteProp, useFocusEffect, useRoute} from '@react-navigation/native';
import {
  BackHeader,
  Button,
  ErrorState,
  LoadingState,
  Screen,
} from '../../components';
import {showAlert} from '../../alerts';
import {
  cancelRecoveryRequest,
  getRecoveryRequest,
  RecoveryRequest,
} from '../../api/adventureApi';
import {RootStackParamList} from '../../navigation/types';
import {spacing, useThemeColors} from '../../theme';

type R = RouteProp<RootStackParamList, 'RecoveryRequestDetail'>;

export function RecoveryRequestDetailScreen() {
  const {params} = useRoute<R>();
  const theme = useThemeColors();
  const [item, setItem] = useState<RecoveryRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItem(await getRecoveryRequest(params.requestId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [params.requestId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onCancel = async () => {
    setBusy(true);
    try {
      const updated = await cancelRecoveryRequest(params.requestId);
      setItem(updated);
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Cancel failed',
        message: e instanceof Error ? e.message : 'Try again',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <BackHeader title="Recovery request" />
      {loading ? <LoadingState label="Loading…" /> : null}
      {!loading && error ? (
        <ErrorState
          title="Unavailable"
          message={error}
          actionLabel="Retry"
          onAction={load}
        />
      ) : null}
      {!loading && item ? (
        <View style={styles.body}>
          <Text style={{color: theme.accent, fontWeight: '700'}}>
            Status: {item.status}
          </Text>
          <Text style={{color: theme.text, marginTop: spacing.sm}}>
            {item.problemType}
          </Text>
          {item.description ? (
            <Text style={{color: theme.textMuted, marginTop: spacing.sm}}>
              {item.description}
            </Text>
          ) : null}
          <Text style={{color: theme.textSoft, marginTop: spacing.md, fontSize: 12}}>
            {item.disclaimer}
          </Text>
          <Text style={[styles.section, {color: theme.textMuted}]}>History</Text>
          {(item.events || []).map(ev => (
            <Text key={ev.id} style={{color: theme.text, marginBottom: 6}}>
              {ev.toStatus}
              {ev.note ? ` — ${ev.note}` : ''} ·{' '}
              {new Date(ev.createdAt).toLocaleString()}
            </Text>
          ))}
          {!['resolved', 'cancelled'].includes(item.status) ? (
            <Button
              label="Cancel request"
              variant="secondary"
              onPress={onCancel}
              loading={busy}
              style={{marginTop: spacing.lg}}
            />
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md},
  section: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
