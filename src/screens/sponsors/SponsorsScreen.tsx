import React, {useCallback, useState} from 'react';
import {Image, Linking, Pressable, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {
  BackHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SponsorBrandMark,
} from '../../components';
import {fetchSponsors} from '../../api/keepersApi';
import {brandLogoPaths} from '../../data/brandLogoPaths';
import {Sponsor} from '../../types';
import {spacing, surfaces, typography, useThemeColors} from '../../theme';

function isRemoteLogo(logo: string | undefined): boolean {
  if (!logo) return false;
  return /^https?:\/\//i.test(logo) || logo.startsWith('/');
}

export function SponsorsScreen() {
  const theme = useThemeColors();
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchSponsors(true, 'partners');
      const fallback = rows.length ? rows : await fetchSponsors(true);
      setSponsors(fallback);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sponsors.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <Screen scroll onRefresh={load}>
      <BackHeader />
      <Text style={[styles.kicker, {color: theme.textMuted}]}>Partners</Text>
      <Text style={[styles.title, {color: theme.text}]}>Our Sponsors</Text>
      <Text style={[styles.sub, {color: theme.textMuted}]}>
        Official partners supporting Keepers Adventures.
      </Text>

      {loading ? <LoadingState label="Loading sponsors…" /> : null}
      {!loading && error ? (
        <ErrorState
          title="Unable to load sponsors"
          message={error}
          actionLabel="Retry"
          onAction={load}
        />
      ) : null}
      {!loading && !error && sponsors.length === 0 ? (
        <EmptyState
          title="No sponsors yet"
          message="Partner logos will appear here when published by Admin."
        />
      ) : null}

      <View style={styles.list}>
        {sponsors.map(sponsor => {
          const logo = sponsor.logo?.trim() || '';
          const remote = isRemoteLogo(logo);
          const slug = logo.toLowerCase();
          const hasBrandPath = Boolean(brandLogoPaths[slug]);
          return (
            <Pressable
              key={sponsor.id}
              disabled={!sponsor.url}
              onPress={() => {
                if (sponsor.url) void Linking.openURL(sponsor.url);
              }}
              style={({pressed}) => [
                surfaces.card,
                styles.card,
                pressed && sponsor.url ? {opacity: 0.9} : null,
              ]}>
              <View style={styles.logoWrap}>
                {remote ? (
                  <Image
                    source={{uri: logo}}
                    style={styles.logo}
                    resizeMode="contain"
                  />
                ) : hasBrandPath ? (
                  <SponsorBrandMark
                    slug={slug}
                    color={theme.text}
                    width={96}
                    height={36}
                  />
                ) : (
                  <Text style={[styles.nameFallback, {color: theme.text}]}>
                    {sponsor.name.slice(0, 1)}
                  </Text>
                )}
              </View>
              <View style={styles.copy}>
                <Text style={[styles.name, {color: theme.text}]}>
                  {sponsor.name}
                </Text>
                {sponsor.description ? (
                  <Text style={[styles.desc, {color: theme.textMuted}]}>
                    {sponsor.description}
                  </Text>
                ) : null}
                {sponsor.url ? (
                  <Text style={styles.link}>Visit partner</Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    ...typography.label,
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
  list: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  logoWrap: {
    width: 72,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 72,
    height: 40,
  },
  nameFallback: {
    fontSize: 22,
    fontWeight: '700',
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  name: {
    ...typography.title,
  },
  desc: {
    ...typography.caption,
  },
  link: {
    marginTop: 4,
    color: '#FF6B00',
    fontSize: 12,
    fontWeight: '600',
  },
});
