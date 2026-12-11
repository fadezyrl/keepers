import React, {useCallback, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {
  BackHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
} from '../../components';
import type {ApiError} from '../../api/client';
import {
  AcademyCertificateItem,
  listMyAcademyCertificatesRequest,
} from '../../api/communityApi';
import {spacing, surfaces, typography, useThemeColors} from '../../theme';
import {colors} from '../../theme';

export function AcademyCertificatesScreen() {
  const theme = useThemeColors();
  const [items, setItems] = useState<AcademyCertificateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listMyAcademyCertificatesRequest();
      setItems(data.items);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Certificates unavailable');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  if (loading && items.length === 0) {
    return (
      <Screen>
        <BackHeader title="Certificates" />
        <LoadingState />
      </Screen>
    );
  }

  if (error && items.length === 0) {
    return (
      <Screen>
        <BackHeader title="Certificates" />
        <ErrorState
          title="Unavailable"
          message={error}
          actionLabel="Retry"
          onAction={() => {
            void refresh();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll onRefresh={refresh}>
      <BackHeader title="Certificates" />
      <View style={styles.body}>
        {items.length === 0 ? (
          <EmptyState
            title="No certificates yet"
            message="Pass an Academy assessment to earn your certificate."
          />
        ) : (
          items.map(c => (
            <View key={c.id} style={[surfaces.glass, styles.card]}>
              <Text style={[styles.title, {color: theme.text}]}>
                {c.manualTitle}
              </Text>
              <Text style={[styles.code, {color: colors.orange}]}>
                {c.certificateCode}
              </Text>
              <Text style={[styles.meta, {color: theme.textMuted}]}>
                Issued{' '}
                {c.issuedAt
                  ? new Date(c.issuedAt).toLocaleDateString()
                  : '—'}
              </Text>
            </View>
          ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  card: {padding: spacing.md, marginBottom: spacing.sm},
  title: {...typography.body, fontWeight: '600'},
  code: {...typography.caption, marginTop: spacing.xs, fontWeight: '600'},
  meta: {...typography.caption, marginTop: spacing.xs},
});