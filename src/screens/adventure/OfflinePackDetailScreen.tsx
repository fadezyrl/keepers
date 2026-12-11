import React, {useCallback, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {RouteProp, useFocusEffect, useRoute} from '@react-navigation/native';
import {BackHeader, EmptyState, Screen} from '../../components';
import {
  getStoredOfflinePack,
  isPackExpired,
  StoredOfflinePack,
} from '../../adventure/offlinePackStore';
import {RootStackParamList} from '../../navigation/types';
import {spacing, useThemeColors} from '../../theme';

type R = RouteProp<RootStackParamList, 'OfflinePackDetail'>;

export function OfflinePackDetailScreen() {
  const {params} = useRoute<R>();
  const theme = useThemeColors();
  const [pack, setPack] = useState<StoredOfflinePack | null>(null);

  useFocusEffect(
    useCallback(() => {
      getStoredOfflinePack(params.packId).then(setPack);
    }, [params.packId]),
  );

  if (!pack) {
    return (
      <Screen>
        <BackHeader title="Offline pack" />
        <EmptyState
          title="Pack not available"
          message="Incomplete or missing downloads cannot be opened."
        />
      </Screen>
    );
  }

  const payload = pack.payload || {};
  const routes = Array.isArray(payload.routes) ? payload.routes : [];
  const meetingPoints = Array.isArray(payload.meetingPoints)
    ? payload.meetingPoints
    : [];
  const safety = Array.isArray(payload.safetyInstructions)
    ? payload.safetyInstructions
    : [];
  const checklist = Array.isArray(payload.equipmentChecklist)
    ? payload.equipmentChecklist
    : [];

  return (
    <Screen>
      <BackHeader title={pack.title} />
      <View style={styles.body}>
        <Text style={{color: theme.accent}}>
          {isPackExpired(pack)
            ? 'This pack version has expired — refresh when online.'
            : 'Available offline (route data only)'}
        </Text>
        <Text style={{color: theme.textMuted, marginTop: 8}}>
          v{pack.version} · downloaded {new Date(pack.downloadedAt).toLocaleString()}
        </Text>
        <Text style={[styles.section, {color: theme.textMuted}]}>Meeting points</Text>
        {meetingPoints.length === 0 ? (
          <Text style={{color: theme.textSoft}}>None in pack</Text>
        ) : (
          meetingPoints.map((m: any, i: number) => (
            <Text key={i} style={{color: theme.text, marginBottom: 4}}>
              • {typeof m === 'string' ? m : m.name || JSON.stringify(m)}
            </Text>
          ))
        )}
        <Text style={[styles.section, {color: theme.textMuted}]}>Routes</Text>
        {routes.length === 0 ? (
          <Text style={{color: theme.textSoft}}>None in pack</Text>
        ) : (
          routes.map((r: any, i: number) => (
            <Text key={i} style={{color: theme.text, marginBottom: 4}}>
              • {r.title || r.name || `Route ${i + 1}`}
            </Text>
          ))
        )}
        <Text style={[styles.section, {color: theme.textMuted}]}>Safety</Text>
        {safety.map((s: any, i: number) => (
          <Text key={i} style={{color: theme.text, marginBottom: 4}}>
            • {String(s)}
          </Text>
        ))}
        <Text style={[styles.section, {color: theme.textMuted}]}>Equipment</Text>
        {checklist.map((s: any, i: number) => (
          <Text key={i} style={{color: theme.text, marginBottom: 4}}>
            • {String(s)}
          </Text>
        ))}
        <Text style={{color: theme.textSoft, marginTop: spacing.lg, fontSize: 12}}>
          Offline mode does not transmit messages or emergency requests without a connection.
        </Text>
      </View>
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
