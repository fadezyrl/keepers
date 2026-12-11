import React, {useCallback, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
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
  MarketplaceCart,
  createMarketplaceOrderRequest,
  getMarketplaceCartRequest,
  removeMarketplaceCartItemRequest,
} from '../../api/communityApi';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'MarketplaceCart'>;
type Nav = NativeStackNavigationProp<RootStackParamList>;

function formatPrice(cents: number, currency: string) {
  return `${currency} ${(cents / 100).toFixed(2)}`;
}

export function MarketplaceCartScreen(_props: Props) {
  const navigation = useNavigation<Nav>();
  const theme = useThemeColors();
  const [cart, setCart] = useState<MarketplaceCart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMarketplaceCartRequest();
      setCart(data);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Cart unavailable');
      setCart(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const onRemove = async (listingId: string) => {
    try {
      const data = await removeMarketplaceCartItemRequest(listingId);
      setCart(data);
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Remove failed',
        message: apiErr?.message || 'Try again',
      });
    }
  };

  const onCheckout = async () => {
    setCheckingOut(true);
    try {
      const order = await createMarketplaceOrderRequest();
      showAlert({
        type: 'success',
        title: 'Order created',
        message: `Order ${order.status}. Payment: ${order.payment && typeof order.payment === 'object' && 'message' in order.payment ? String((order.payment as {message?: string}).message) : 'pending'}.`,
      });
      await refresh();
      navigation.navigate('MarketplaceOrders');
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Checkout failed',
        message: apiErr?.message || 'Try again',
      });
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading && !cart) {
    return (
      <Screen>
        <BackHeader title="Cart" />
        <LoadingState />
      </Screen>
    );
  }

  if (error && !cart) {
    return (
      <Screen>
        <BackHeader title="Cart" />
        <ErrorState
          title="Cart unavailable"
          message={error}
          actionLabel="Retry"
          onAction={() => {
            void refresh();
          }}
        />
      </Screen>
    );
  }

  const items = cart?.items || [];

  return (
    <Screen scroll onRefresh={refresh}>
      <BackHeader title="Cart" />
      <View style={styles.body}>
        {items.length === 0 ? (
          <EmptyState
            title="Cart is empty"
            message="Add marketplace listings from the home screen."
          />
        ) : (
          <>
            {items.map(line => (
              <View key={line.id} style={[surfaces.glass, styles.line]}>
                <View style={styles.lineCopy}>
                  <Text style={[styles.title, {color: theme.text}]}>
                    {line.title}
                  </Text>
                  <Text style={[styles.meta, {color: theme.textMuted}]}>
                    Qty {line.quantity} ·{' '}
                    {formatPrice(line.lineTotalCents, line.currency)}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove from cart"
                  onPress={() => {
                    void onRemove(line.listingId);
                  }}>
                  <Text style={{color: colors.orange}}>Remove</Text>
                </Pressable>
              </View>
            ))}
            <View style={[surfaces.glassPanel, styles.total]}>
              <Text style={[styles.meta, {color: theme.textMuted}]}>Subtotal</Text>
              <Text style={[styles.totalValue, {color: theme.text}]}>
                {formatPrice(cart!.subtotalCents, cart!.currency)}
              </Text>
            </View>
            <Button
              label={checkingOut ? 'Placing order…' : 'Checkout'}
              loading={checkingOut}
              onPress={() => {
                void onCheckout();
              }}
            />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  lineCopy: {flex: 1},
  title: {...typography.body, fontWeight: '600'},
  meta: {...typography.caption, marginTop: 2},
  total: {padding: spacing.md, marginVertical: spacing.md},
  totalValue: {fontSize: 22, fontWeight: '700', marginTop: spacing.xs},
});