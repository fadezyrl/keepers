import React, {useEffect, useState} from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {
  Avatar,
  BackHeader,
  EmptyState,
  ErrorState,
  Icon,
  Input,
  LoadingState,
  Screen,
} from '../../components';
import type {ApiError} from '../../api/client';
import {communityAssetUrl, followMemberRequest} from '../../api/communityApi';
import {fetchDirectory} from '../../api/keepersApi';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';
import {ClubMember} from '../../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function CommunityMemberDiscoveryScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useThemeColors();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<ClubMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [following, setFollowing] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (debounced.length < 2) {
        setItems([]);
        setError(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const list = await fetchDirectory({q: debounced});
        if (!cancelled) setItems(list.slice(0, 40));
      } catch (err) {
        if (!cancelled) {
          const apiErr = err as ApiError;
          setError(apiErr?.message || 'Search failed');
          setItems([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const onFollow = async (memberId: string) => {
    try {
      await followMemberRequest(memberId);
      setFollowing(prev => ({...prev, [memberId]: true}));
    } catch {
      /* ignore */
    }
  };

  const memberName = (m: ClubMember) => m.name || m.username || 'Member';

  return (
    <Screen scroll>
      <BackHeader title="Find members" />
      <View style={styles.body}>
        <Input
          label="Search"
          icon="search"
          value={query}
          onChangeText={setQuery}
          placeholder="Name or username"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {loading ? <LoadingState /> : null}
        {error ? (
          <ErrorState title="Search error" message={error} />
        ) : null}
        {!loading && debounced.length >= 2 && items.length === 0 && !error ? (
          <EmptyState
            title="No matches"
            message="Try another name or username."
          />
        ) : null}
        {debounced.length < 2 && !loading ? (
          <Text style={[styles.hint, {color: theme.textMuted}]}>
            Enter at least 2 characters to search the members directory.
          </Text>
        ) : null}
        {items.map(m => (
          <View key={m.id} style={[surfaces.glass, styles.row]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('MemberProfile', {memberId: m.id})}
              style={styles.rowMain}>
              <Avatar uri={communityAssetUrl(m.avatar)} size={44} />
              <View style={styles.copy}>
                <Text style={[styles.name, {color: theme.text}]}>
                  {memberName(m)}
                </Text>
                {m.username ? (
                  <Text style={[styles.meta, {color: theme.textMuted}]}>
                    @{m.username}
                  </Text>
                ) : null}
              </View>
              <Icon name="chevron-right" size={18} color={theme.textMuted} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Follow member"
              onPress={() => {
                void onFollow(m.id);
              }}
              style={({pressed}) => [
                styles.followBtn,
                {
                  borderColor: colors.orange,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <Text style={{color: colors.orange, fontWeight: '600'}}>
                {following[m.id] ? 'Following' : 'Follow'}
              </Text>
            </Pressable>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  hint: {...typography.caption, marginTop: spacing.sm},
  row: {
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  rowMain: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  copy: {flex: 1},
  name: {...typography.body, fontWeight: '600'},
  meta: {...typography.caption},
  followBtn: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: 999,
    borderWidth: 1,
  },
});