import React, {useCallback, useRef, useState} from 'react';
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
import {
  OfflinePackSummary,
  downloadOfflinePackRequest,
  listOfflinePacksRequest,
} from '../../api/adventureApi';
import {
  deleteStoredOfflinePack,
  isPackExpired,
  listStoredOfflinePacks,
  saveOfflinePack,
  StoredOfflinePack,
} from '../../adventure/offlinePackStore';
import {RootStackParamList} from '../../navigation/types';
import {spacing, useThemeColors} from '../../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function OfflinePacksScreen() {
  const theme = useThemeColors();
  const navigation = useNavigation<Nav>();
  const [remote, setRemote] = useState<OfflinePackSummary[]>([]);
  const [local, setLocal] = useState<StoredOfflinePack[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const cancelRef = useRef<Record<string, boolean>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const stored = await listStoredOfflinePacks();
      setLocal(stored);
      try {
        const data = await listOfflinePacksRequest();
        setRemote(data.items || []);
      } catch (e) {
        // Offline: still show local packs
        if (!stored.length) {
          throw e;
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load packs');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const onDownload = async (pack: OfflinePackSummary) => {
    cancelRef.current[pack.id] = false;
    setProgress(p => ({...p, [pack.id]: 10}));
    try {
      setProgress(p => ({...p, [pack.id]: 40}));
      if (cancelRef.current[pack.id]) {
        setProgress(p => ({...p, [pack.id]: 0}));
        return;
      }
      const full = await downloadOfflinePackRequest(pack.id);
      setProgress(p => ({...p, [pack.id]: 80}));
      if (cancelRef.current[pack.id]) {
        setProgress(p => ({...p, [pack.id]: 0}));
        return;
      }
      if (!full.downloadComplete || !full.payload) {
        throw new Error('Incomplete download — pack not marked available');
      }
      await saveOfflinePack({
        id: full.id,
        slug: full.slug,
        title: full.title,
        version: full.version,
        checksumSha256: full.checksumSha256,
        byteSize: full.byteSize,
        expiresAt: full.expiresAt,
        payload: full.payload,
      });
      setProgress(p => ({...p, [pack.id]: 100}));
      await refresh();
      showAlert({
        type: 'success',
        title: 'Downloaded',
        message:
          'Route-data pack saved. Map tiles are not included (provider licensing).',
      });
    } catch (e) {
      setProgress(p => ({...p, [pack.id]: 0}));
      showAlert({
        type: 'error',
        title: 'Download failed',
        message: e instanceof Error ? e.message : 'Try again',
      });
    }
  };

  const onCancel = (id: string) => {
    cancelRef.current[id] = true;
    setProgress(p => ({...p, [id]: 0}));
  };

  const onDelete = async (id: string) => {
    await deleteStoredOfflinePack(id);
    await refresh();
  };

  const localIds = new Set(local.map(p => p.id));

  return (
    <Screen>
      <BackHeader title="Offline Adventure Packs" />
      <View style={styles.body}>
        <Text style={{color: theme.textMuted, marginBottom: spacing.md}}>
          Packs include itinerary, routes, and safety notes — not map tiles.
        </Text>
        {loading ? <LoadingState label="Loading packs…" /> : null}
        {!loading && error ? (
          <ErrorState
            title="Could not load packs"
            message={error}
            actionLabel="Retry"
            onAction={refresh}
          />
        ) : null}
        <Text style={[styles.section, {color: theme.textMuted}]}>Downloaded</Text>
        {!loading && local.length === 0 ? (
          <EmptyState title="Nothing offline" message="Download a pack before departure." />
        ) : null}
        {local.map(pack => (
          <View key={pack.id} style={[styles.card, {backgroundColor: theme.surface}]}>
            <Pressable
              onPress={() =>
                navigation.navigate('OfflinePackDetail', {packId: pack.id})
              }>
              <Text style={{color: theme.text, fontWeight: '600'}}>{pack.title}</Text>
              <Text style={{color: theme.textMuted, marginTop: 4}}>
                v{pack.version}
                {pack.byteSize ? ` · ${(pack.byteSize / 1024).toFixed(1)} KB` : ''}
                {isPackExpired(pack) ? ' · EXPIRED' : ' · Available offline'}
              </Text>
            </Pressable>
            <Button
              label="Delete"
              variant="secondary"
              onPress={() => onDelete(pack.id)}
              style={{marginTop: spacing.sm}}
            />
          </View>
        ))}
        <Text style={[styles.section, {color: theme.textMuted}]}>Available to download</Text>
        {remote.map(pack => (
          <View key={pack.id} style={[styles.card, {backgroundColor: theme.surface}]}>
            <Text style={{color: theme.text, fontWeight: '600'}}>{pack.title}</Text>
            <Text style={{color: theme.textMuted, marginTop: 4}}>
              v{pack.version}
              {pack.byteSize != null
                ? ` · ~${(pack.byteSize / 1024).toFixed(1)} KB`
                : ''}
            </Text>
            {progress[pack.id] > 0 && progress[pack.id] < 100 ? (
              <>
                <Text style={{color: theme.accent, marginTop: 8}}>
                  Downloading… {progress[pack.id]}%
                </Text>
                <Button
                  label="Cancel"
                  variant="secondary"
                  onPress={() => onCancel(pack.id)}
                  style={{marginTop: spacing.sm}}
                />
              </>
            ) : (
              <Button
                label={localIds.has(pack.id) ? 'Re-download' : 'Download'}
                onPress={() => onDownload(pack)}
                style={{marginTop: spacing.sm}}
              />
            )}
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  section: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  card: {padding: spacing.md, borderRadius: 8, marginBottom: spacing.sm},
});
