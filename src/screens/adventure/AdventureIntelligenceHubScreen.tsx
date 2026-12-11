import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {BackHeader, Icon, IconName, Screen} from '../../components';
import {RootStackParamList} from '../../navigation/types';
import {spacing, useThemeColors} from '../../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const ITEMS: Array<{
  title: string;
  subtitle: string;
  icon: IconName;
  route: keyof RootStackParamList;
}> = [
  {
    title: 'Explorer Map',
    subtitle: 'Discover adventure routes',
    icon: 'map-pin',
    route: 'ExplorerMap',
  },
  {
    title: 'GPS Recording',
    subtitle: 'Record a field route',
    icon: 'play',
    route: 'GpsRecorder',
  },
  {
    title: 'Route Scouting',
    subtitle: 'Submit observations for review',
    icon: 'eye',
    route: 'ScoutSubmit',
  },
  {
    title: 'Offline Packs',
    subtitle: 'Download route-data packs',
    icon: 'wifi-off',
    route: 'OfflinePacks',
  },
  {
    title: 'Keepers Radar',
    subtitle: 'Adventure conditions',
    icon: 'globe',
    route: 'AdventureRadar',
  },
  {
    title: 'Recovery Assist',
    subtitle: 'Community vehicle assistance',
    icon: 'alert',
    route: 'RecoveryAssist',
  },
];

export function AdventureIntelligenceHubScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useThemeColors();

  return (
    <Screen>
      <BackHeader title="Adventure Intelligence" />
      <View style={styles.body}>
        <Text style={{color: theme.textMuted, marginBottom: spacing.lg}}>
          Vision 2030 Phase 2 tools — maps, recording, scouting, offline packs,
          radar conditions, and recovery assist.
        </Text>
        {ITEMS.map(item => (
          <Pressable
            key={item.route}
            onPress={() => navigation.navigate(item.route as any)}
            style={({pressed}) => [
              styles.card,
              {backgroundColor: theme.surface, opacity: pressed ? 0.85 : 1},
            ]}>
            <Icon name={item.icon} size={22} color={theme.accent} />
            <View style={styles.copy}>
              <Text style={{color: theme.text, fontWeight: '600'}}>
                {item.title}
              </Text>
              <Text style={{color: theme.textMuted, marginTop: 4}}>
                {item.subtitle}
              </Text>
            </View>
            <Icon name="chevron-right" size={18} color={theme.textSoft} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl},
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  copy: {flex: 1},
});
