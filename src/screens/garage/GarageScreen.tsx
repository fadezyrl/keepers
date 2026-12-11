import React, {useCallback, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {showAlert, showToast} from '../../alerts';
import {
  BackHeader,
  BusyOverlay,
  Button,
  ConfirmModal,
  EmptyState,
  ErrorState,
  LoadingState,
  RemoteImage,
  Screen,
} from '../../components';
import {
  deleteVehicleRequest,
  fetchMyVehicles,
} from '../../api/keepersApi';
import {RootStackParamList} from '../../navigation/types';
import {GarageVehicle} from '../../types';
import {spacing, surfaces, typography, useThemeColors} from '../../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function GarageScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useThemeColors();
  const [vehicles, setVehicles] = useState<GarageVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const rows = await fetchMyVehicles();
      setVehicles(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load garage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onDelete = async () => {
    if (!deleteId) return;
    setBusy(true);
    try {
      await deleteVehicleRequest(deleteId);
      setDeleteId(null);
      showToast({type: 'success', message: 'Vehicle removed'});
      await load();
    } catch (err) {
      showAlert({
        type: 'error',
        title: 'Remove failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll onRefresh={load}>
      <BackHeader />
      <Text style={[styles.kicker, {color: theme.textMuted}]}>My Keepers</Text>
      <Text style={[styles.title, {color: theme.text}]}>My Garage</Text>
      <Text style={[styles.sub, {color: theme.textMuted}]}>
        Manage your vehicles for adventure registration.
      </Text>

      <Button
        label="Add vehicle"
        onPress={() => navigation.navigate('GarageVehicleForm', {})}
        style={styles.addBtn}
      />

      {loading ? <LoadingState label="Loading garage…" /> : null}
      {!loading && error ? (
        <ErrorState
          title="Unable to load garage"
          message={error}
          actionLabel="Retry"
          onAction={load}
        />
      ) : null}
      {!loading && !error && vehicles.length === 0 ? (
        <EmptyState
          title="No vehicles yet"
          message="Add your first vehicle to use it when registering for adventures."
          actionLabel="Add vehicle"
          onAction={() => navigation.navigate('GarageVehicleForm', {})}
        />
      ) : null}

      <View style={styles.list}>
        {vehicles.map(vehicle => (
          <Pressable
            key={vehicle.id}
            onPress={() =>
              navigation.navigate('GarageVehicleForm', {vehicleId: vehicle.id})
            }
            style={({pressed}) => [
              surfaces.card,
              styles.card,
              pressed && {opacity: 0.92},
            ]}>
            <View style={styles.cardRow}>
              {vehicle.image ? (
                <RemoteImage uri={vehicle.image} style={styles.thumb} />
              ) : (
                <View
                  style={[
                    styles.thumb,
                    styles.thumbFallback,
                    {backgroundColor: 'rgba(255,107,0,0.12)'},
                  ]}
                />
              )}
              <View style={styles.cardCopy}>
                <Text style={[styles.cardTitle, {color: theme.text}]}>
                  {vehicle.manufacturer} {vehicle.model}
                </Text>
                <Text style={[styles.cardMeta, {color: theme.textMuted}]}>
                  {[vehicle.year, vehicle.driveType, vehicle.color]
                    .filter(Boolean)
                    .join(' · ') || 'No specs yet'}
                </Text>
                {vehicle.isPrimary ? (
                  <Text style={styles.primaryBadge}>Primary</Text>
                ) : null}
              </View>
            </View>
            <View style={styles.cardActions}>
              <Button
                label="Edit"
                variant="secondary"
                onPress={() =>
                  navigation.navigate('GarageVehicleForm', {
                    vehicleId: vehicle.id,
                  })
                }
                style={styles.cardBtn}
              />
              <Button
                label="Remove"
                variant="secondary"
                onPress={() => setDeleteId(vehicle.id)}
                style={styles.cardBtn}
              />
            </View>
          </Pressable>
        ))}
      </View>

      <ConfirmModal
        visible={Boolean(deleteId)}
        title="Remove vehicle?"
        message="This removes the vehicle from your garage. Existing registrations keep historical linkage where possible."
        confirmLabel="Remove"
        cancelLabel="Cancel"
        onConfirm={onDelete}
        onCancel={() => setDeleteId(null)}
      />
      <BusyOverlay visible={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    ...typography.caption,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
  },
  title: {
    ...typography.hero,
    fontSize: 28,
    marginTop: spacing.xs,
  },
  sub: {
    ...typography.body,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  addBtn: {
    marginBottom: spacing.md,
  },
  list: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  card: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
  },
  thumbFallback: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,107,0,0.35)',
  },
  cardCopy: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  cardTitle: {
    ...typography.title,
  },
  cardMeta: {
    ...typography.caption,
  },
  primaryBadge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    color: '#FF6B00',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  cardActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cardBtn: {
    flex: 1,
  },
});
