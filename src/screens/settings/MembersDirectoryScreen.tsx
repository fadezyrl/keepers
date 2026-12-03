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
  MembersSearchSkeleton,
  Screen,
} from '../../components';
import {
  fetchDirectory,
  fetchProgressionLevels,
  ProgressionLevelOption,
} from '../../api/keepersApi';
import {useApp} from '../../context/AppContext';
import {RootStackParamList} from '../../navigation/types';
import {radii, spacing, typography, useThemeColors} from '../../theme';
import {ClubMember} from '../../types';

/** Floating tab bar: height 64 + bottom offset + internal padding buffer. */
const TAB_BAR_HEIGHT = 64;
const TAB_BAR_INTERNAL_PAD = 16;
const TAB_BAR_MIN_OFFSET = 10;

type LevelFilter = 'All' | string;

function roleLabel(member: ClubMember): string {
  const roles = (member.roles || [])
    .map(r => (typeof r === 'string' ? r : r?.name || r?.code || ''))
    .filter(Boolean);
  if (roles.some(r => /super.?admin/i.test(String(r)))) return 'Super Admin';
  if (roles.some(r => /^admin$/i.test(String(r)))) return 'Admin';
  if (roles.some(r => /marshall/i.test(String(r)) && !/pre/i.test(String(r)))) {
    return 'Marshall';
  }
  if (roles.some(r => /pre.?marshall/i.test(String(r)))) return 'Pre-Marshall';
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

export function MembersDirectoryScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();
  const {members, ensureDirectory} = useApp();
  const [query, setQuery] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [level, setLevel] = useState<LevelFilter>('All');
  const [levelOptions, setLevelOptions] = useState<ProgressionLevelOption[]>([]);
  const [remoteItems, setRemoteItems] = useState<ClubMember[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [directoryLoading, setDirectoryLoading] = useState(members.length === 0);
  const [error, setError] = useState<string | null>(null);
  const searchGenRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchProgressionLevels();
        if (!cancelled) {
          setLevelOptions(data.levels || []);
        }
      } catch {
        if (!cancelled) {
          setLevelOptions([]);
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

  const parentState = navigation.getParent()?.getState?.();
  const isTab =
    Array.isArray(parentState?.routeNames) &&
    parentState.routeNames.includes('Discover');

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
    if (!debouncedQ && level === 'All') {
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
  }, [debouncedQ, level]);

  useEffect(() => {
    void runSearch();
  }, [runSearch]);

  const displayed = useMemo(() => {
    if (remoteItems) return remoteItems;
    if (level === 'All') return members;
    return members.filter(m => memberMatchesFilter(m, level));
  }, [remoteItems, members, level]);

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

  const tabClearance = isTab
    ? TAB_BAR_HEIGHT +
      TAB_BAR_INTERNAL_PAD +
      Math.max(insets.bottom, TAB_BAR_MIN_OFFSET) +
      spacing.lg
    : spacing.xl;

  const showDirectorySkeleton = directoryLoading && members.length === 0 && !loading;
  const showEmpty =
    !directoryLoading &&
    !loading &&
    !error &&
    displayed.length === 0;

  return (
    <Screen
      scroll
      padded={false}
      edges={['top']}
      contentStyle={{paddingBottom: tabClearance}}>
      {isTab ? <AppHeader /> : null}
      <View style={styles.pad}>
        {isTab ? null : <BackHeader />}
        <Text style={[styles.kicker, {color: theme.textMuted}]}>Community</Text>
        <Text style={[styles.title, {color: theme.text}]}>Members</Text>
        <Text style={[styles.sub, {color: theme.textMuted}]}>
          Search Keepers members only — name, Marshall rank and driving level.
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
  vehicle: {...typography.caption, marginTop: 4},
});
