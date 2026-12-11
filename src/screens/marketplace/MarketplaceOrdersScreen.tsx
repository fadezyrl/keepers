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
  MarketplaceOrder,
  listMarketplaceOrdersRequest,
} from '../../api/communityApi';
import {spacing, surfaces, typography, useThemeColors} from '../../theme';
import {colors} from '../../theme';

function formatPrice(cents: number, currency: string) {
  return `${currency} ${(cents / 100).toFixed(2)}`;
}

export function MarketplaceOrdersScreen() {
  const theme = useThemeColors();
  const [orders, setOrders] = useState<MarketplaceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listMarketplaceOrdersRequest();
      setOrders(data.items);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Orders unavailable');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  if (loading && orders.length === 0) {
    return (
      <Screen>
        <BackHeader title="Orders" />
        <LoadingState />
      </Screen>
    );
  }

  if (error && orders.length === 0) {
    return (
      <Screen>
        <BackHeader title="Orders" />
        <ErrorState
          title="Orders unavailable"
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
      <BackHeader title="Orders" />
      <View style={styles.body}>
        {orders.length === 0 ? (
          <EmptyState title="No orders yet" message="Your marketplace orders appear here." />
        ) : (
          orders.map(o => (
            <View key={o.id} style={[surfaces.glass, styles.row]}>
              <Text style={[styles.id, {color: theme.text}]}>
                Order · {o.id.slice(0, 8)}
              </Text>
              <Text style={[styles.meta, {color: theme.textMuted}]}>
                {o.status} · {formatPrice(o.totalCents, o.currency)}
              </Text>
              <Text style={[styles.date, {color: colors.orange}]}>
                {o.createdAt
                  ? new Date(o.createdAt).toLocaleDateString()
                  : ''}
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
  row: {padding: spacing.md, marginBottom: spacing.sm},
  id: {...typography.body, fontWeight: '600'},
  meta: {...typography.caption, marginTop: spacing.xs},
  date: {...typography.caption, marginTop: spacing.xs},
});