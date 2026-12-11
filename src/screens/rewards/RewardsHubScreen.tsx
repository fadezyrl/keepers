import React, {useCallback, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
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
  LoyaltyLedgerEntry,
  RewardCatalogItem,
  RewardRedemption,
  getRewardsLedgerRequest,
  listRewardRedemptionsRequest,
  listRewardsCatalogRequest,
  redeemRewardRequest,
} from '../../api/communityApi';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function RewardsHubScreen() {
  const theme = useThemeColors();
  const navigation = useNavigation<Nav>();
  const [balance, setBalance] = useState(0);
  const [catalog, setCatalog] = useState<RewardCatalogItem[]>([]);
  const [ledger, setLedger] = useState<LoyaltyLedgerEntry[]>([]);
  const [redemptions, setRedemptions] = useState<RewardRedemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [redeemingId, setRedeemingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ledgerRes, catalogRes, redemptionsRes] = await Promise.all([
        getRewardsLedgerRequest({limit: 15}),
        listRewardsCatalogRequest(),
        listRewardRedemptionsRequest(),
      ]);
      setBalance(ledgerRes.balance);
      setLedger(ledgerRes.items);
      setCatalog(catalogRes.items);
      setRedemptions(redemptionsRes.items);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Rewards unavailable');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const onRedeem = async (item: RewardCatalogItem) => {
    if (item.pointsCost > balance) {
      showAlert({
        type: 'warning',
        title: 'Not enough points',
        message: 'Earn more loyalty points before redeeming this reward.',
      });
      return;
    }
    setRedeemingId(item.id);
    try {
      await redeemRewardRequest(item.id);
      showAlert({
        type: 'success',
        title: 'Redemption requested',
        message: 'Your reward redemption is pending fulfilment.',
      });
      await refresh();
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Redemption failed',
        message: apiErr?.message || 'Try again',
      });
    } finally {
      setRedeemingId(null);
    }
  };

  if (loading && catalog.length === 0 && !error) {
    return (
      <Screen>
        <BackHeader title="Rewards" />
        <LoadingState />
      </Screen>
    );
  }

  if (error && catalog.length === 0) {
    return (
      <Screen>
        <BackHeader title="Rewards" />
        <ErrorState
          title="Rewards unavailable"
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
      <BackHeader title="Rewards" />
      <View style={styles.body}>
        <View style={[surfaces.glassPanel, styles.balanceCard]}>
          <Text style={[styles.balanceLabel, {color: theme.textMuted}]}>
            Loyalty balance
          </Text>
          <Text style={[styles.balanceValue, {color: colors.orange}]}>
            {balance} pts
          </Text>
        </View>

        <Text style={[styles.section, {color: theme.textMuted}]}>Catalog</Text>
        {catalog.length === 0 ? (
          <EmptyState
            title="No rewards yet"
            message="The rewards catalog will appear when items are published."
          />
        ) : (
          catalog.map(item => (
            <View key={item.id} style={[surfaces.glass, styles.rewardRow]}>
              <View style={styles.rewardCopy}>
                <Text style={[styles.rewardTitle, {color: theme.text}]}>
                  {item.title}
                </Text>
                {item.description ? (
                  <Text style={[styles.meta, {color: theme.textMuted}]}>
                    {item.description}
                  </Text>
                ) : null}
                <Text style={[styles.cost, {color: colors.orange}]}>
                  {item.pointsCost} pts
                </Text>
              </View>
              <Button
                label={redeemingId === item.id ? '…' : 'Redeem'}
                variant="secondary"
                loading={redeemingId === item.id}
                onPress={() => {
                  void onRedeem(item);
                }}
              />
            </View>
          ))
        )}

        <Text style={[styles.section, {color: theme.textMuted}]}>
          Recent activity
        </Text>
        {ledger.length === 0 ? (
          <EmptyState title="No ledger entries" message="Points activity will show here." />
        ) : (
          ledger.map(entry => (
            <View key={entry.id} style={[surfaces.glass, styles.ledgerRow]}>
              <Text style={[styles.rewardTitle, {color: theme.text}]}>
                {entry.reason || entry.sourceType || entry.entryType}
              </Text>
              <Text style={[styles.meta, {color: theme.textMuted}]}>
                {entry.entryType === 'earn' ? '+' : ''}
                {entry.points} · balance {entry.balanceAfter}
              </Text>
            </View>
          ))
        )}

        <Text style={[styles.section, {color: theme.textMuted}]}>
          Redemptions
        </Text>
        {redemptions.length === 0 ? (
          <EmptyState title="No redemptions" message="Redeemed rewards appear here." />
        ) : (
          redemptions.slice(0, 10).map(r => (
            <View key={r.id} style={[surfaces.glass, styles.ledgerRow]}>
              <Text style={[styles.rewardTitle, {color: theme.text}]}>
                {r.rewardTitle || r.rewardId}
              </Text>
              <Text style={[styles.meta, {color: theme.textMuted}]}>
                {r.status} · {r.pointsSpent} pts
              </Text>
            </View>
          ))
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('AdventurePassport')}
          style={({pressed}) => [{opacity: pressed ? 0.85 : 1, marginTop: spacing.lg}]}>
          <Text style={{color: colors.orange, fontWeight: '600'}}>
            View Adventure Passport →
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  balanceCard: {padding: spacing.lg, marginBottom: spacing.md},
  balanceLabel: {...typography.label},
  balanceValue: {fontSize: 32, fontWeight: '700', marginTop: spacing.xs},
  section: {...typography.label, marginTop: spacing.lg, marginBottom: spacing.sm},
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rewardCopy: {flex: 1},
  rewardTitle: {...typography.body, fontWeight: '600'},
  meta: {...typography.caption, marginTop: 2},
  cost: {...typography.caption, marginTop: spacing.xs, fontWeight: '600'},
  ledgerRow: {padding: spacing.md, marginBottom: spacing.sm},
});