import {IconName} from '../components';
import {MainTabParamList, RootStackParamList} from './types';

export type DrawerNavTarget =
  | {
      kind: 'tab';
      tab: keyof MainTabParamList;
      params?: MainTabParamList[keyof MainTabParamList];
    }
  | {
      kind: 'stack';
      screen: keyof RootStackParamList;
      params?: object;
    };

export type DrawerItemConfig = {
  id: string;
  label: string;
  icon: IconName;
  target: DrawerNavTarget;
  /** Hide unless the member has a Ranger / Pre-Ranger / admin role. */
  rangerOnly?: boolean;
};

export type DrawerSectionConfig = {
  id: string;
  title: string;
  items: DrawerItemConfig[];
};

/**
 * Left-drawer destinations mapped to existing routes (no Admin Portal).
 * Live Convoy requires a tripId — entry is via My Trips.
 */
export const DRAWER_SECTIONS: DrawerSectionConfig[] = [
  {
    id: 'main',
    title: 'Main',
    items: [
      {
        id: 'home',
        label: 'Home',
        icon: 'home',
        target: {kind: 'tab', tab: 'Home'},
      },
      {
        id: 'explore',
        label: 'Explore',
        icon: 'search',
        target: {kind: 'tab', tab: 'Explore'},
      },
      {
        id: 'explorer-map',
        label: 'Explorer Map',
        icon: 'map-pin',
        target: {kind: 'stack', screen: 'ExplorerMap'},
      },
      {
        id: 'notifications',
        label: 'Notifications',
        icon: 'bell',
        target: {kind: 'stack', screen: 'Notifications'},
      },
    ],
  },
  {
    id: 'adventures',
    title: 'Adventures',
    items: [
      {
        id: 'adventure-registration',
        label: 'Adventure Registration',
        icon: 'calendar',
        target: {kind: 'tab', tab: 'Explore', params: {tab: 'upcoming'}},
      },
      {
        id: 'my-trips',
        label: 'My Trips',
        icon: 'trips',
        target: {kind: 'tab', tab: 'Explore', params: {tab: 'mine'}},
      },
      {
        id: 'my-garage',
        label: 'My Garage',
        icon: 'car',
        target: {kind: 'stack', screen: 'Garage'},
      },
      {
        id: 'ranger-hub',
        label: 'Ranger Hub',
        icon: 'star',
        rangerOnly: true,
        target: {kind: 'stack', screen: 'MarshallHub'},
      },
      {
        id: 'adventure-passport',
        label: 'Adventure Passport',
        icon: 'badge',
        target: {kind: 'stack', screen: 'AdventurePassport'},
      },
      {
        id: 'adventure-intelligence',
        label: 'Adventure Intelligence',
        icon: 'map-pin',
        target: {kind: 'stack', screen: 'AdventureIntelligenceHub'},
      },
      {
        id: 'scouting',
        label: 'Scouting',
        icon: 'eye',
        target: {kind: 'stack', screen: 'ScoutSubmit'},
      },
      {
        id: 'live-convoy',
        label: 'Live Convoy',
        icon: 'play',
        target: {kind: 'tab', tab: 'Explore', params: {tab: 'mine'}},
      },
      {
        id: 'radar',
        label: 'Radar',
        icon: 'alert',
        target: {kind: 'stack', screen: 'AdventureRadar'},
      },
      {
        id: 'recovery',
        label: 'Recovery Assist',
        icon: 'phone',
        target: {kind: 'stack', screen: 'RecoveryAssist'},
      },
    ],
  },
  {
    id: 'community',
    title: 'Community',
    items: [
      {
        id: 'community',
        label: 'Community',
        icon: 'users',
        target: {kind: 'tab', tab: 'Community'},
      },
      {
        id: 'members',
        label: 'Members Directory',
        icon: 'users',
        target: {kind: 'stack', screen: 'MembersDirectory'},
      },
      {
        id: 'gallery',
        label: 'Gallery',
        icon: 'camera',
        target: {kind: 'stack', screen: 'Gallery'},
      },
      {
        id: 'marketplace',
        label: 'Marketplace',
        icon: 'car',
        target: {kind: 'stack', screen: 'MarketplaceHome'},
      },
      {
        id: 'chat',
        label: 'Trip Chats',
        icon: 'mail',
        target: {kind: 'stack', screen: 'ChatInbox'},
      },
      {
        id: 'sponsors',
        label: 'Sponsors & Partners',
        icon: 'globe',
        target: {kind: 'stack', screen: 'Sponsors'},
      },
    ],
  },
  {
    id: 'membership',
    title: 'Membership',
    items: [
      {
        id: 'academy',
        label: 'Keepers Academy',
        icon: 'book',
        target: {kind: 'stack', screen: 'AcademyHub'},
      },
      {
        id: 'rewards',
        label: 'Rewards',
        icon: 'star',
        target: {kind: 'stack', screen: 'RewardsHub'},
      },
      {
        id: 'progress',
        label: 'My Progress',
        icon: 'badge',
        target: {kind: 'stack', screen: 'MyProgress'},
      },
    ],
  },
  {
    id: 'account',
    title: 'Account',
    items: [
      {
        id: 'profile',
        label: 'Profile',
        icon: 'user',
        target: {kind: 'tab', tab: 'Profile'},
      },
      {
        id: 'settings',
        label: 'Settings',
        icon: 'settings',
        target: {kind: 'tab', tab: 'Profile'},
      },
      {
        id: 'edit-profile',
        label: 'Edit Profile',
        icon: 'edit',
        target: {kind: 'stack', screen: 'EditProfile'},
      },
      {
        id: 'notification-prefs',
        label: 'Notification Preferences',
        icon: 'bell',
        target: {kind: 'stack', screen: 'NotificationPreferences'},
      },
      {
        id: 'display-mode',
        label: 'Display Mode',
        icon: 'eye',
        target: {kind: 'stack', screen: 'DisplayMode'},
      },
      {
        id: 'about',
        label: 'About Keepers',
        icon: 'about',
        target: {kind: 'stack', screen: 'About'},
      },
    ],
  },
];

export function isRangerRole(hasRole: (code: string) => boolean): boolean {
  return (
    hasRole('marshall') ||
    hasRole('pre_marshall') ||
    hasRole('admin') ||
    hasRole('super_admin')
  );
}
