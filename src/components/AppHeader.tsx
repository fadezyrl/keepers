import React from 'react';
import {Linking, Pressable, StyleSheet, View, ViewStyle} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useApp} from '../context/AppContext';
import {RootStackParamList} from '../navigation/types';
import {surfaces, spacing, useThemeColors} from '../theme';
import {BrandLogo} from './BrandLogo';
import {Icon} from './Icon';

const INSTAGRAM_URL = 'https://www.instagram.com/keepersadventure/';

interface AppHeaderProps {
  style?: ViewStyle;
}

export function AppHeader({style}: AppHeaderProps) {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useThemeColors();
  const {unreadCount} = useApp();

  return (
    <View style={[styles.header, style]}>
      <BrandLogo
        variant="wordmark"
        size="md"
        tone={theme.dark ? 'dark' : 'light'}
        style={styles.logo}
      />
      <View style={styles.headerRight}>
        <Pressable
          onPress={() => Linking.openURL(INSTAGRAM_URL)}
          hitSlop={8}
          accessibilityRole="link"
          accessibilityLabel="Open Instagram"
          style={[surfaces.iconBtn, !theme.dark && styles.iconBtnLight]}>
          <Icon name="instagram" size={18} color={theme.text} />
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('ChatInbox')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Trip chats"
          style={[surfaces.iconBtn, !theme.dark && styles.iconBtnLight]}>
          <Icon name="mail" size={18} color={theme.text} />
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('Notifications')}
          hitSlop={8}
          style={[
            surfaces.iconBtn,
            styles.bellWrap,
            !theme.dark && styles.iconBtnLight,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Notifications">
          <Icon name="bell" size={18} color={theme.text} />
          {unreadCount > 0 ? (
            <View style={[styles.dot, {backgroundColor: theme.accent}]} />
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    alignItems: 'flex-start',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtnLight: {
    backgroundColor: 'rgba(18,18,18,0.06)',
    borderColor: 'rgba(18,18,18,0.12)',
  },
  bellWrap: {
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
