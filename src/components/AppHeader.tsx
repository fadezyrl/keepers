import React from 'react';
import {Pressable, StyleSheet, Text, View, ViewStyle} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useApp} from '../context/AppContext';
import {useAppDrawerOptional} from '../navigation/DrawerContext';
import {RootStackParamList} from '../navigation/types';
import {colors, surfaces, spacing, useThemeColors} from '../theme';
import {BrandLogo} from './BrandLogo';
import {Icon} from './Icon';

interface AppHeaderProps {
  style?: ViewStyle;
}

export function AppHeader({style}: AppHeaderProps) {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useThemeColors();
  const {unreadCount} = useApp();
  const drawer = useAppDrawerOptional();
  const badgeLabel =
    unreadCount > 99 ? '99+' : unreadCount > 0 ? String(unreadCount) : '';

  return (
    <View style={[styles.header, style]}>
      <View style={styles.side}>
        <Pressable
          onPress={() => drawer?.openDrawer()}
          hitSlop={8}
          disabled={!drawer}
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
          style={[surfaces.iconBtn, !theme.dark && styles.iconBtnLight]}>
          <Icon name="menu" size={18} color={theme.text} />
        </Pressable>
      </View>

      <View style={styles.center} pointerEvents="none">
        <BrandLogo
          variant="wordmark"
          size="md"
          tone={theme.dark ? 'dark' : 'light'}
        />
      </View>

      <View style={[styles.side, styles.sideRight]}>
        <Pressable
          onPress={() => navigation.navigate('Notifications')}
          hitSlop={8}
          style={[
            surfaces.iconBtn,
            styles.bellWrap,
            !theme.dark && styles.iconBtnLight,
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : 'Notifications'
          }>
          <Icon name="bell" size={18} color={theme.text} />
          {unreadCount > 0 ? (
            <View style={[styles.badge, {backgroundColor: theme.accent}]}>
              <Text style={styles.badgeText}>{badgeLabel}</Text>
            </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
  },
  side: {
    width: 48,
    zIndex: 2,
  },
  sideRight: {
    alignItems: 'flex-end',
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  iconBtnLight: {
    backgroundColor: 'rgba(18,18,18,0.06)',
    borderColor: 'rgba(18,18,18,0.12)',
  },
  bellWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.black,
  },
  badgeText: {
    color: colors.ivory,
    fontSize: 9,
    fontWeight: '700',
    lineHeight: 11,
  },
});
