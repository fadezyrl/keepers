import React, {useCallback} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {useIsFocused} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {showToast} from '../alerts';
import {Icon, IconName} from '../components';
import {CommunityFeedScreen} from '../screens/community/CommunityFeedScreen';
import {HomeScreen} from '../screens/home/HomeScreen';
import {SettingsScreen} from '../screens/settings/SettingsScreen';
import {TripsScreen} from '../screens/trips/TripsScreen';
import {colors, radii, shadows, spacing, useThemeColors} from '../theme';
import {useTabRootDoubleBack} from './backNavigation';
import {useAppDrawer} from './DrawerContext';
import {MainTabParamList} from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

function CreatePlaceholder() {
  return <View style={{flex: 1}} />;
}

function CreateTabButton({
  accessibilityState,
}: {
  accessibilityState?: {selected?: boolean};
}) {
  const {openCreateSheet} = useAppDrawer();
  const focused = !!accessibilityState?.selected;

  return (
    <Pressable
      onPress={openCreateSheet}
      accessibilityRole="button"
      accessibilityLabel="Create"
      accessibilityState={accessibilityState}
      style={styles.createHit}>
      <View
        style={[
          styles.createBtn,
          focused && {borderColor: 'rgba(255,107,0,0.65)'},
        ]}>
        <Icon name="plus" size={26} color={colors.ivory} strokeWidth={2} />
      </View>
    </Pressable>
  );
}

const icons: Partial<Record<keyof MainTabParamList, IconName>> = {
  Home: 'home',
  Explore: 'search',
  Community: 'users',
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
        tabBarShowLabel: route.name !== 'Create',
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
        tabBarIcon: ({color, focused}) => {
          if (route.name === 'Create') {
            return null;
          }
          const icon = icons[route.name];
          if (!icon) return null;
          return (
            <View
              style={[
                styles.iconWrap,
                focused && {
                  backgroundColor: 'rgba(255,107,0,0.18)',
                  borderColor: 'rgba(255,107,0,0.35)',
                },
              ]}>
              <Icon name={icon} size={18} color={color} />
            </View>
          );
        },
      })}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{tabBarLabel: 'Home'}}
      />
      <Tab.Screen
        name="Explore"
        component={TripsScreen}
        options={{tabBarLabel: 'Explore'}}
      />
      <Tab.Screen
        name="Create"
        component={CreatePlaceholder}
        options={{
          tabBarLabel: '',
          tabBarButton: props => <CreateTabButton {...props} />,
        }}
        listeners={{
          tabPress: e => {
            e.preventDefault();
          },
        }}
      />
      <Tab.Screen
        name="Community"
        component={CommunityFeedScreen}
        options={{tabBarLabel: 'Community'}}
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
  createHit: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    top: -18,
  },
  createBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.18)',
    ...shadows.float,
  },
});
