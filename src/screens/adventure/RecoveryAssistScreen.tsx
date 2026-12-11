import React, {useCallback, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {
  BackHeader,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Screen,
} from '../../components';
import {showAlert} from '../../alerts';
import {
  createRecoveryRequest,
  listRecoveryRequests,
  RecoveryRequest,
} from '../../api/adventureApi';
import {requestForegroundLocationPermission} from '../../adventure/locationPermissions';
import {RootStackParamList} from '../../navigation/types';
import {spacing, useThemeColors} from '../../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function RecoveryAssistScreen() {
  const theme = useThemeColors();
  const navigation = useNavigation<Nav>();
  const [items, setItems] = useState<RecoveryRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [problemType, setProblemType] = useState('stuck');
  const [description, setDescription] = useState('');
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listRecoveryRequests();
      setItems(data.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onCreate = async () => {
    if (!disclaimerAccepted) {
      showAlert({
        type: 'warning',
        title: 'Disclaimer required',
        message:
          'Confirm you understand Recovery Assist is not an emergency service.',
      });
      return;
    }
    setBusy(true);
    try {
      let latitude: number | undefined;
      let longitude: number | undefined;
      const perm = await requestForegroundLocationPermission();
      if (perm === 'granted') {
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const Geolocation = require('@react-native-community/geolocation').default;
          const pos = await new Promise<any>((resolve, reject) => {
            Geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 12000,
            });
          });
          latitude = pos.coords.latitude;
          longitude = pos.coords.longitude;
        } catch {
          // optional
        }
      }
      const created = await createRecoveryRequest({
        problemType,
        description,
        isEmergencyDisclaimerAccepted: true,
        latitude,
        longitude,
      });
      showAlert({
        type: 'success',
        title: 'Request sent',
        message: created.disclaimer,
      });
      setDescription('');
      await load();
      navigation.navigate('RecoveryRequestDetail', {requestId: created.id});
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Request failed',
        message: e instanceof Error ? e.message : 'Try again',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <BackHeader title="Recovery Assist" />
      <View style={styles.body}>
        <View style={[styles.warn, {borderColor: theme.accent}]}>
          <Text style={{color: theme.accent, fontWeight: '700'}}>
            Not an emergency service
          </Text>
          <Text style={{color: theme.textMuted, marginTop: 6}}>
            For immediate life-threatening emergencies, contact local emergency
            services. Keepers Recovery Assist is community vehicle assistance only.
          </Text>
        </View>
        <Input
          label="Problem type"
          value={problemType}
          onChangeText={setProblemType}
        />
        <Input
          label="Details"
          value={description}
          onChangeText={setDescription}
          multiline
        />
        <Pressable
          onPress={() => setDisclaimerAccepted(v => !v)}
          style={styles.checkRow}>
          <Text style={{color: theme.text}}>
            {disclaimerAccepted ? '☑' : '☐'} I understand this is not emergency rescue
          </Text>
        </Pressable>
        <Button label="Request assistance" onPress={onCreate} loading={busy} />
        <Text style={[styles.section, {color: theme.textMuted}]}>My requests</Text>
        {loading ? <LoadingState label="Loading…" /> : null}
        {!loading && error ? (
          <ErrorState
            title="Could not load"
            message={error}
            actionLabel="Retry"
            onAction={load}
          />
        ) : null}
        {!loading && !error && items.length === 0 ? (
          <EmptyState title="No requests" message="Your recovery history will appear here." />
        ) : null}
        {items.map(item => (
          <Pressable
            key={item.id}
            onPress={() =>
              navigation.navigate('RecoveryRequestDetail', {requestId: item.id})
            }
            style={[styles.card, {backgroundColor: theme.surface}]}>
            <Text style={{color: theme.text, fontWeight: '600'}}>
              {item.problemType} · {item.status}
            </Text>
            {item.description ? (
              <Text style={{color: theme.textMuted, marginTop: 4}} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm},
  warn: {
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  checkRow: {paddingVertical: spacing.sm},
  section: {
    marginTop: spacing.lg,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  card: {padding: spacing.md, borderRadius: 8, marginTop: spacing.sm},
});
