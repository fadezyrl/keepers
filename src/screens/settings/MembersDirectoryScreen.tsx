import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  AppHeader,
  Avatar,
  BackHeader,
  EmptyState,
  Icon,
  MarshallSpecializationBadges,
  MembersSearchSkeleton,
  Screen,
} from '../../components';
import {
  fetchDirectory,
  fetchMarshallSpecializations,
  fetchProgressionLevels,
  ProgressionLevelOption,
} from '../../api/keepersApi';
import {useApp} from '../../context/AppContext';
import {RootStackParamList} from '../../navigation/types';
import {radii, spacing, typography, useThemeColors} from '../../theme';
import {ClubMember} from '../../types';
import type {MarshallSpecialization} from '../../utils/marshallSpecializations';

/** Floating tab bar — match MainTabNavigator + Home/Gallery clearance. */
const TAB_BAR_HEIGHT = 64;
const TAB_BAR_MIN_OFFSET = 10;

type LevelFilter = 'All' | string;
type SpecFilter = 'All' | string;

function roleLabel(member: ClubMember): string {
  const roles = (member.roles || [])
    .map(r => (typeof r === 'string' ? r : r?.name || r?.code || ''))
    .filter(Boolean);
  if (roles.some(r => /super.?admin/i.test(String(r)))) return 'Super Admin';
  if (roles.some(r => /^admin$/i.test(String(r)))) return 'Admin';
  if (
    roles.some(
      r =>
        /^(marshall|ranger)$/i.test(String(r).trim()) ||
        (/marshall|ranger/i.test(String(r)) && !/pre/i.test(String(r))),
    )
  ) {
    return 'Ranger';
  }
  if (roles.some(r => /pre.?marshall|pre.?ranger/i.test(String(r)))) {
    return 'Pre-Ranger';
  }
  return member.membership || 'Member';
}

function memberMatchesFilter(member: ClubMember, filter: LevelFilter): boolean {
  if (filter === 'All') return true;
  if (member.membershipCode && member.membershipCode === filter) return true;
  if (member.membershipRankGroup && member.membershipRankGroup === filter) {
    return true;
  }
  return false;
}

function memberMatchesSpecialization(
  member: ClubMember,
  filter: SpecFilter,
): boolean {
  if (filter === 'All') return true;
  return (member.marshallSpecializations || []).some(s => s.code === filter);
}

export function MembersDirectoryScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();
  const {members, ensureDirectory} = useApp();
  const [query, setQuery] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [level, setLevel] = useState<LevelFilter>('All');
  const [specFilter, setSpecFilter] = useState<SpecFilter>('All');
  const [levelOptions, setLevelOptions] = useState<ProgressionLevelOption[]>([]);
  const [specOptions, setSpecOptions] = useState<MarshallSpecialization[]>([]);
  const [remoteItems, setRemoteItems] = useState<ClubMember[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [directoryLoading, setDirectoryLoading] = useState(members.length === 0);
  const [error, setError] = useState<string | null>(null);
  const searchGenRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [levels, specs] = await Promise.all([
          fetchProgressionLevels(),
          fetchMarshallSpecializations(),
        ]);
        if (!cancelled) {
          setLevelOptions(levels.levels || []);
          setSpecOptions(specs || []);
        }
      } catch {
        if (!cancelled) {
          setLevelOptions([]);
          setSpecOptions([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (members.length > 0) {
      setDirectoryLoading(false);
      return;
    }
    let cancelled = false;
    setDirectoryLoading(true);
    void ensureDirectory().finally(() => {
      if (!cancelled) setDirectoryLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [ensureDirectory, members.length]);

  // Tab roots live in MainTabNavigator (routeNames include Discover).
  // Stack pushes of this screen (MembersDirectory) use the root stack instead.
  const navState = navigation.getState?.();
  const parentState = navigation.getParent()?.getState?.();
  const isTab =
    (Array.isArray(navState?.routeNames) &&
      navState.routeNames.includes('Discover')) ||
    (Array.isArray(parentState?.routeNames) &&
      parentState.routeNames.includes('Discover'));

  const clearSearch = useCallback(() => {
    searchGenRef.current += 1;
    setQuery('');
    setDebouncedQ('');
    setRemoteItems(null);
    setError(null);
    setLoading(false);
  }, []);

  const onChangeQuery = useCallback((text: string) => {
    setQuery(text);
    if (!text.trim()) {
      searchGenRef.current += 1;
      setDebouncedQ('');
      setRemoteItems(null);
      setError(null);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setDebouncedQ('');
      return;
    }
    const handle = setTimeout(() => setDebouncedQ(trimmed), 300);
    return () => clearTimeout(handle);
  }, [query]);

  const runSearch = useCallback(async () => {
    if (!debouncedQ && level === 'All' && specFilter === 'All') {
      searchGenRef.current += 1;
      setRemoteItems(null);
      setError(null);
      setLoading(false);
      return;
    }
    const gen = ++searchGenRef.current;
    setLoading(true);
    setError(null);
    try {
      const items = await fetchDirectory({
        q: debouncedQ || undefined,
        membership: level === 'All' ? undefined : level,
        specialization: specFilter === 'All' ? undefined : specFilter,
      });
      if (gen !== searchGenRef.current) return;
      setRemoteItems(items);
    } catch (err) {
      if (gen !== searchGenRef.current) return;
      setError(
        err instanceof Error ? err.message : 'Unable to search members.',
      );
      setRemoteItems([]);
    } finally {
      if (gen === searchGenRef.current) {
        setLoading(false);
      }
    }
  }, [debouncedQ, level, specFilter]);

  useEffect(() => {
    void runSearch();
  }, [runSearch]);

  const displayed = useMemo(() => {
    const base = remoteItems
      ? remoteItems
      : level === 'All'
        ? members
        : members.filter(m => memberMatchesFilter(m, level));
    if (specFilter === 'All') return base;
    return base.filter(m => memberMatchesSpecialization(m, specFilter));
  }, [remoteItems, members, level, specFilter]);

  const filterChips = useMemo(() => {
    const chips: Array<{key: string; label: string}> = [{key: 'All', label: 'All'}];
    for (const levelOption of levelOptions) {
      chips.push({
        key: levelOption.code,
        label: levelOption.displayName || levelOption.name,
      });
    }
    return chips;
  }, [levelOptions]);

  const specializationChips = useMemo(() => {
    const chips: Array<{key: string; label: string}> = [
      {key: 'All', label: 'All specialties'},
    ];
    for (const spec of specOptions) {
      chips.push({key: spec.code, label: spec.name});
    }
    return chips;
  }, [specOptions]);

  const tabClearance = isTab
    ? TAB_BAR_HEIGHT +
      Math.max(insets.bottom, TAB_BAR_MIN_OFFSET) +
      spacing.md
    : Math.max(insets.bottom, spacing.xl);

  const showDirectorySkeleton = directoryLoading && members.length === 0 && !loading;
  const showEmpty =
    !directoryLoading &&
    !loading &&
    !error &&
    displayed.length === 0;

  return (
    <Screen scroll padded={false} edges={['top']}>
      {isTab ? <AppHeader /> : null}
      <View style={[styles.pad, {paddingBottom: tabClearance}]}>
        {isTab ? null : <BackHeader />}
        <Text style={[styles.kicker, {color: theme.textMuted}]}>Community</Text>
        <Text style={[styles.title, {color: theme.text}]}>Members</Text>
        <Text style={[styles.sub, {color: theme.textMuted}]}>
          Search Keepers members — name, Ranger rank, driving level, or Ranger
          specialty.
        </Text>

        <View
          style={[
            styles.search,
            {borderColor: theme.border, backgroundColor: theme.surface},
          ]}>
          <Icon name="search" size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={onChangeQuery}
            placeholder="Search members"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, {color: theme.text}]}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <Pressable
              onPress={clearSearch}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Clear search">
              <Icon name="close" size={18} color={theme.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}>
          {filterChips.map(item => {
            const active = level === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setLevel(item.key)}
                style={[
                  styles.filterChip,
                  {
                    borderColor: theme.border,
                    backgroundColor: active ? theme.inverse : theme.surface,
                  },
                ]}>
                <Text
                  style={[
                    styles.filterLabel,
                    {color: active ? theme.onInverse : theme.textMuted},
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {specializationChips.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}>
            {specializationChips.map(item => {
              const active = specFilter === item.key;
              return (
                <Pressable
                  key={`spec-${item.key}`}
                  onPress={() => setSpecFilter(item.key)}
                  style={[
                    styles.filterChip,
                    {
                      borderColor: theme.border,
                      backgroundColor: active ? theme.inverse : theme.surface,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.filterLabel,
                      {color: active ? theme.onInverse : theme.textMuted},
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {showDirectorySkeleton || loading ? <MembersSearchSkeleton /> : null}
        {!loading && !directoryLoading && error ? (
          <EmptyState
            title="Search failed"
            message={error}
            actionLabel="Retry"
            onAction={() => void runSearch()}
          />
        ) : null}
        {showEmpty ? (
          <EmptyState
            title="No members found"
            message="Try a different name or membership filter."
            actionLabel="Reset"
            onAction={() => {
              clearSearch();
              setLevel('All');
              setSpecFilter('All');
            }}
          />
        ) : null}

        {!loading && !directoryLoading && !error
          ? displayed.map(member => (
              <Pressable
                key={member.id}
                onPress={() =>
                  navigation.navigate('MemberProfile', {memberId: member.id})
                }
                style={({pressed}) => [
                  styles.banner,
                  {
                    borderColor: theme.border,
                    backgroundColor: theme.surface,
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}>
                <Avatar uri={member.avatar} size={64} />
                <View style={styles.bannerCopy}>
                  <Text style={[styles.name, {color: theme.text}]}>
                    {member.name}
                  </Text>
                  <Text style={[styles.meta, {color: theme.textMuted}]}>
                    {roleLabel(member)}
                    {member.username ? `  ·  @${member.username}` : ''}
                  </Text>
                  {(member.marshallSpecializations || []).length > 0 ? (
                    <View style={styles.specRow}>
                      <MarshallSpecializationBadges
                        items={member.marshallSpecializations}
                        maxVisible={2}
                      />
                    </View>
                  ) : null}
                  {member.vehicle ? (
                    <Text style={[styles.vehicle, {color: theme.textMuted}]}>
                      {member.vehicle}
                    </Text>
                  ) : null}
                </View>
                <Icon name="chevron-right" size={16} color={theme.textMuted} />
              </Pressable>
            ))
          : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingHorizontal: spacing.lg,
  },
  kicker: {...typography.label, letterSpacing: 2},
  title: {...typography.hero, fontSize: 30, marginTop: spacing.xs},
  sub: {
    ...typography.subtitle,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    marginBottom: spacing.md,
  },
  input: {flex: 1, paddingVertical: spacing.sm, fontSize: 14},
  filters: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
    paddingRight: spacing.md,
  },
  filterChip: {
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  filterLabel: {...typography.label, letterSpacing: 1.4},
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.sm,
  },
  bannerCopy: {flex: 1},
  name: {...typography.title, fontSize: 17},
  meta: {...typography.caption, marginTop: 4, letterSpacing: 1.1},
  specRow: {marginTop: 6},
  vehicle: {...typography.caption, marginTop: 4},
});
