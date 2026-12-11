import React, {useCallback, useState} from 'react';
import {StyleSheet, Switch, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useFocusEffect} from '@react-navigation/native';
import {
  Avatar,
  BackHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
} from '../../components';
import type {ApiError} from '../../api/client';
import {
  AdventurePassport,
  communityAssetUrl,
  getMemberPassportRequest,
  getMyPassportRequest,
  setPassportPrivacyRequest,
} from '../../api/communityApi';
import {useApp} from '../../context/AppContext';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'AdventurePassport'>;

export function AdventurePassportScreen({route}: Props) {
  const theme = useThemeColors();
  const {user} = useApp();
  const targetUserId = route.params?.userId;
  const isSelf = !targetUserId || targetUserId === user.id;

  const [passport, setPassport] = useState<AdventurePassport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [privacyBusy, setPrivacyBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = isSelf
        ? await getMyPassportRequest()
        : await getMemberPassportRequest(targetUserId!);
      setPassport(data);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Passport unavailable');
      setPassport(null);
    } finally {
      setLoading(false);
    }
  }, [isSelf, targetUserId]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const onTogglePrivacy = async (enabled: boolean) => {
    if (!isSelf || !passport) return;
    setPrivacyBusy(true);
    try {
      const res = await setPassportPrivacyRequest({publicEnabled: enabled});
      setPassport({
        ...passport,
        privacy: {
          ...passport.privacy,
          publicEnabled: res.publicEnabled,
          hasShareToken: !!res.shareToken,
        },
      });
    } catch {
      /* ignore */
    } finally {
      setPrivacyBusy(false);
    }
  };

  if (loading && !passport) {
    return (
      <Screen>
        <BackHeader title="Adventure Passport" />
        <LoadingState />
      </Screen>
    );
  }

  if (error || !passport) {
    return (
      <Screen>
        <BackHeader title="Adventure Passport" />
        <ErrorState
          title="Passport unavailable"
          message={error || 'Try again'}
          actionLabel="Retry"
          onAction={() => {
            void refresh();
          }}
        />
      </Screen>
    );
  }

  const member = passport.member;
  const displayName =
    [member.firstName, member.lastName].filter(Boolean).join(' ') ||
    member.username ||
    'Keeper';

  return (
    <Screen scroll onRefresh={refresh}>
      <BackHeader title="Adventure Passport" />
      <View style={styles.body}>
        <View style={[surfaces.glassPanel, styles.hero]}>
          <Avatar uri={communityAssetUrl(member.avatarUrl)} size={64} />
          <Text style={[styles.name, {color: theme.text}]}>{displayName}</Text>
          {member.membershipDisplayName ? (
            <Text style={[styles.level, {color: colors.orange}]}>
              {member.membershipDisplayName}
            </Text>
          ) : null}
          {member.membershipNumber ? (
            <Text style={[styles.meta, {color: theme.textMuted}]}>
              Member {member.membershipNumber} · {member.completedTrips} trips
            </Text>
          ) : (
            <Text style={[styles.meta, {color: theme.textMuted}]}>
              {member.completedTrips} trips completed
            </Text>
          )}
        </View>

        {isSelf ? (
          <View style={[surfaces.glass, styles.privacyRow]}>
            <View style={styles.privacyCopy}>
              <Text style={[styles.sectionTitle, {color: theme.text}]}>
                Public passport
              </Text>
              <Text style={[styles.meta, {color: theme.textMuted}]}>
                Allow other members to view your passport summary.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Public passport"
              value={passport.privacy.publicEnabled}
              disabled={privacyBusy}
              onValueChange={v => {
                void onTogglePrivacy(v);
              }}
              trackColor={{false: theme.bgMuted, true: colors.orange}}
            />
          </View>
        ) : null}

        {passport.note ? (
          <Text style={[styles.note, {color: theme.textMuted}]}>
            {passport.note}
          </Text>
        ) : null}

        <Text style={[styles.sectionTitle, {color: theme.textMuted}]}>
          Stamps
        </Text>
        {passport.stamps.length === 0 ? (
          <EmptyState
            title="No stamps yet"
            message="Stamps appear as you contribute and complete adventures."
          />
        ) : (
          passport.stamps.map(s => (
            <View key={s.id} style={[surfaces.glass, styles.stamp]}>
              <Text style={[styles.stampName, {color: theme.text}]}>
                {s.name}
              </Text>
              {s.description ? (
                <Text style={[styles.meta, {color: theme.textMuted}]}>
                  {s.description}
                </Text>
              ) : null}
            </View>
          ))
        )}

        <Text style={[styles.sectionTitle, {color: theme.textMuted}]}>
          Progression highlights
        </Text>
        {passport.progressionAchievements.length === 0 ? (
          <EmptyState title="No achievements" message="Keep exploring with the club." />
        ) : (
          passport.progressionAchievements.map(a => (
            <View key={a.id} style={[surfaces.glass, styles.stamp]}>
              <Text style={[styles.stampName, {color: theme.text}]}>
                {a.title}
              </Text>
              {a.description ? (
                <Text style={[styles.meta, {color: theme.textMuted}]}>
                  {a.description}
                </Text>
              ) : null}
            </View>
          ))
        )}

        <Text style={[styles.sectionTitle, {color: theme.textMuted}]}>
          Adventure history
        </Text>
        {passport.adventureHistory.length === 0 ? (
          <EmptyState title="No trips yet" message="Attended trips will show here." />
        ) : (
          passport.adventureHistory.map(t => (
            <View key={t.tripId} style={[surfaces.glass, styles.stamp]}>
              <Text style={[styles.stampName, {color: theme.text}]}>
                {t.title}
              </Text>
              {t.locationLabel ? (
                <Text style={[styles.meta, {color: theme.textMuted}]}>
                  {t.locationLabel}
                </Text>
              ) : null}
            </View>
          ))
        )}

        <Text style={[styles.sectionTitle, {color: theme.textMuted}]}>
          Academy certificates
        </Text>
        {passport.academyCertificates.length === 0 ? (
          <EmptyState
            title="No certificates"
            message="Complete Academy assessments to earn certificates."
          />
        ) : (
          passport.academyCertificates.map(c => (
            <View key={c.id} style={[surfaces.glass, styles.stamp]}>
              <Text style={[styles.stampName, {color: theme.text}]}>
                {c.manualTitle}
              </Text>
              <Text style={[styles.meta, {color: theme.textMuted}]}>
                {c.certificateCode}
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
  hero: {
    alignItems: 'center',
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  name: {...typography.hero, fontSize: 22},
  level: {...typography.body, fontWeight: '600'},
  meta: {...typography.caption, textAlign: 'center'},
  note: {...typography.caption, marginBottom: spacing.md},
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  privacyCopy: {flex: 1},
  sectionTitle: {
    ...typography.label,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  stamp: {padding: spacing.md, marginBottom: spacing.sm},
  stampName: {...typography.body, fontWeight: '600'},
});