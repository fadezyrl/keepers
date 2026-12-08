import React, {useCallback} from 'react';
import {StyleSheet, View} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {useIsFocused} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {showToast} from '../alerts';
import {Icon, IconName} from '../components';
import {GalleryScreen} from '../screens/gallery/GalleryScreen';
import {HomeScreen} from '../screens/home/HomeScreen';
import {MembersDirectoryScreen} from '../screens/settings/MembersDirectoryScreen';
import {SettingsScreen} from '../screens/settings/SettingsScreen';
import {colors, radii, shadows, spacing, useThemeColors} from '../theme';
import {useTabRootDoubleBack} from './backNavigation';
import {MainTabParamList} from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

const icons: Record<keyof MainTabParamList, IconName> = {
  Discover: 'home',
  Members: 'users',
  Gallery: 'camera',
  Profile: 'user',
};

export function MainTabNavigator() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const isFocused = useIsFocused();
  const onFirstBack = useCallback(() => {
    showToast({
      type: 'info',
      message: 'Press back again to exit',
      duration: 2000,
    });
  }, []);
  useTabRootDoubleBack(onFirstBack, isFocused);

  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.dark ? colors.greige : colors.stone,
        tabBarLabelStyle: {
          fontSize: 10,
          letterSpacing: 0.4,
          textTransform: 'none',
          fontWeight: '600',
          marginBottom: 4,
        },
        tabBarStyle: {
          position: 'absolute',
          left: spacing.md,
          right: spacing.md,
          bottom: Math.max(insets.bottom, 10),
          height: 68,
          borderRadius: radii.xl,
          backgroundColor: theme.dark
            ? 'rgba(18,18,18,0.78)'
            : 'rgba(18,18,18,0.92)',
          borderTopWidth: 0,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: 'rgba(255,255,255,0.14)',
          ...shadows.float,
          paddingTop: 8,
          paddingBottom: 8,
          elevation: 12,
        },
        tabBarIcon: ({color, focused}) => (
          <View
            style={[
              styles.iconWrap,
              focused && {
                backgroundColor: 'rgba(255,107,0,0.18)',
                borderColor: 'rgba(255,107,0,0.35)',
              },
            ]}>
            <Icon name={icons[route.name]} size={18} color={color} />
          </View>
        ),
      })}>
      <Tab.Screen
        name="Discover"
        component={HomeScreen}
        options={{tabBarLabel: 'Discover'}}
      />
      <Tab.Screen
        name="Members"
        component={MembersDirectoryScreen}
        options={{tabBarLabel: 'Members'}}
      />
      <Tab.Screen
        name="Gallery"
        component={GalleryScreen}
        options={{tabBarLabel: 'Gallery'}}
      />
      <Tab.Screen
        name="Profile"
        component={SettingsScreen}
        options={{tabBarLabel: 'Profile'}}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
});
