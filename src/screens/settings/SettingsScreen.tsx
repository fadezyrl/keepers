import React, {useCallback, useRef, useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {showAlert} from '../../alerts';
import {
  AppHeader,
  Avatar,
  ConfirmModal,
  Icon,
  IconName,
  Screen,
  ScreenScrollHandle,
} from '../../components';
import {useApp} from '../../context/AppContext';
import {RootStackParamList} from '../../navigation/types';
import {spacing, surfaces, typography, useThemeColors} from '../../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** Matches the floating tab bar in MainTabNavigator. */
const TAB_BAR_HEIGHT = 64;
const TAB_BAR_MIN_OFFSET = 10;

type SettingsItem = {
  icon: IconName;
  label: string;
  value?: string;
  onPress: () => void;
};

type SettingsSection = {
  title: string;
  items: SettingsItem[];
};

export function SettingsScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();
  const {user, displayMode, logout, deleteAccount, hasRole} = useApp();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const scrollHandleRef = useRef<ScreenScrollHandle | null>(null);
  const savedScrollY = useRef(0);

  const tabClearance =
    TAB_BAR_HEIGHT + Math.max(insets.bottom, TAB_BAR_MIN_OFFSET) + spacing.lg;

  const showRanger =
    hasRole('marshall') ||
    hasRole('pre_marshall') ||
    hasRole('admin') ||
    hasRole('super_admin');

  useFocusEffect(
    useCallback(() => {
      const y = savedScrollY.current;
      if (y > 0) {
        requestAnimationFrame(() => {
          scrollHandleRef.current?.scrollTo({y, animated: false});
        });
      }
      return () => {
        savedScrollY.current = scrollHandleRef.current?.getOffsetY() ?? 0;
      };
    }, []),
  );

  const onDelete = async () => {
    if (!deletePassword.trim()) {
      showAlert({
        type: 'warning',
        title: 'Password required',
        message: 'Enter your password to confirm deletion.',
      });
      return;
    }
    setDeleting(true);
    try {
      await deleteAccount(deletePassword);
      setDeleteOpen(false);
      setDeletePassword('');
      // Session cleared → RootNavigator shows auth stack (login).
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Delete failed',
        message:
          error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const myKeepersItems: SettingsItem[] = [
    {
      icon: 'badge',
      label: 'My Progress',
      onPress: () => navigation.navigate('MyProgress'),
    },
    {
      icon: 'trips',
      label: 'My Garage',
      onPress: () => navigation.navigate('Garage'),
    },
    {
      icon: 'book',
      label: 'Adventure Academy',
      onPress: () => navigation.navigate('AcademyHub'),
    },
    {
      icon: 'map-pin',
      label: 'Adventure Intelligence',
      onPress: () => navigation.navigate('AdventureIntelligenceHub'),
    },
    {
      icon: 'users',
      label: 'Community',
      onPress: () => navigation.navigate('CommunityFeed'),
    },
    {
      icon: 'badge',
      label: 'Adventure Passport',
      onPress: () => navigation.navigate('AdventurePassport'),
    },
    {
      icon: 'star',
      label: 'Rewards',
      onPress: () => navigation.navigate('RewardsHub'),
    },
    {
      icon: 'car',
      label: 'Marketplace',
      onPress: () => navigation.navigate('MarketplaceHome'),
    },
    {
      icon: 'trips',
      label: 'My Trips',
      onPress: () => navigation.navigate('Trips', {tab: 'mine'}),
    },
    ...(showRanger
      ? [
          {
            icon: 'star' as IconName,
            label: 'Manage My Drives',
            onPress: () => navigation.navigate('MarshallHub'),
          },
        ]
      : []),
    {
      icon: 'mail',
      label: 'Trip Chats',
      onPress: () => navigation.navigate('ChatInbox'),
    },
  ];

  const sections: SettingsSection[] = [
    {title: 'My Keepers', items: myKeepersItems},
    {
      title: 'Preferences',
      items: [
        {
          icon: 'bell',
          label: 'Notification Preferences',
          onPress: () => navigation.navigate('NotificationPreferences'),
        },
        {
          icon: 'home',
          label: 'Home Preferences',
          onPress: () => navigation.navigate('HomepagePreferences'),
        },
        {
          icon: 'eye',
          label: 'Display Mode',
          value: displayMode === 'dark' ? 'Dark' : 'Light',
          onPress: () => navigation.navigate('DisplayMode'),
        },
        {
          icon: 'eye-off',
          label: 'Blocked Members',
          onPress: () => navigation.navigate('BlockedMembers'),
        },
      ],
    },
    {
      title: 'About',
      items: [
        {
          icon: 'about',
          label: 'About Keepers',
          onPress: () => navigation.navigate('About'),
        },
        {
          icon: 'globe',
          label: 'Terms and Privacy Policy',
          onPress: () => navigation.navigate('Legal', {type: 'terms'}),
        },
      ],
    },
    {
      title: 'Account',
      items: [
        {
          icon: 'logout',
          label: 'Logout',
          onPress: () => setLogoutOpen(true),
        },
        {
          icon: 'trash',
          label: 'Delete Account',
          onPress: () => setDeleteOpen(true),
        },
      ],
    },
  ];

  return (
    <Screen
      scroll
      padded={false}
      edges={['top']}
      scrollHandleRef={scrollHandleRef}>
      <AppHeader />
      <View style={[styles.content, {paddingBottom: tabClearance}]}>
        <Text style={[styles.screenKicker, {color: theme.textMuted}]}>
          Profile
        </Text>
        <Text style={[styles.screenTitle, {color: theme.text}]}>Settings</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit profile"
          onPress={() => navigation.navigate('EditProfile')}
          style={({pressed}) => [
            surfaces.glassPanel,
            styles.profile,
            {opacity: pressed ? 0.88 : 1},
          ]}>
          <Avatar uri={user.avatar} size={64} />
          <View style={styles.profileText}>
            <Text style={[styles.name, {color: theme.text}]} numberOfLines={1}>
              {user.firstName} {user.lastName}
            </Text>
            <Text
              style={[styles.membership, {color: theme.textMuted}]}
              numberOfLines={1}>
              {[user.membershipNumber, user.membership]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <Text style={[styles.editHint, {color: theme.text}]}>
              Edit Profile
            </Text>
          </View>
          <Icon name="chevron-right" size={18} color={theme.textMuted} />
        </Pressable>

        {sections.map(section => (
          <View key={section.title} style={styles.section}>
            <Text style={[styles.sectionLabel, {color: theme.textMuted}]}>
              {section.title}
            </Text>
            <View style={[surfaces.glass, styles.sectionBody]}>
              {section.items.map((item, index) => (
                <SettingsRow
                  key={item.label}
                  icon={item.icon}
                  label={item.label}
                  value={item.value}
                  last={index === section.items.length - 1}
                  onPress={item.onPress}
                />
              ))}
            </View>
          </View>
        ))}

        <ConfirmModal
          visible={logoutOpen}
          title="Log out?"
          message="You will need to sign in again to access your Keepers membership."
          confirmLabel="Logout"
          cancelLabel="Cancel"
          onCancel={() => setLogoutOpen(false)}
          onConfirm={async () => {
            setLogoutOpen(false);
            await logout();
          }}
        />

        <ConfirmModal
          visible={deleteOpen}
          title="Delete account?"
          message="This permanently deletes your Keepers account, profile data, and related media. Enter your password to confirm."
          confirmLabel={deleting ? 'Deleting…' : 'Delete permanently'}
          cancelLabel="Cancel"
          danger
          loading={deleting}
          onCancel={() => {
            if (deleting) return;
            setDeleteOpen(false);
            setDeletePassword('');
          }}
          onConfirm={onDelete}
          children={
            <TextInput
              value={deletePassword}
              onChangeText={setDeletePassword}
              secureTextEntry
              placeholder="Current password"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.passwordInput,
                {
                  color: theme.text,
                  borderColor: theme.border,
                  backgroundColor: theme.bgMuted,
                },
              ]}
            />
          }
        />
      </View>
    </Screen>
  );
}

function SettingsRow({
  icon,
  label,
  value,
  onPress,
  last,
}: {
  icon: IconName;
  label: string;
  value?: string;
  onPress: () => void;
  last?: boolean;
}) {
  const theme = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({pressed}) => [
        styles.row,
        !last && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.border,
        },
        pressed && {opacity: 0.72},
      ]}>
      <View style={styles.rowLeft}>
        <View style={styles.iconSlot}>
          <Icon name={icon} size={18} color={theme.text} />
        </View>
        <Text style={[styles.rowLabel, {color: theme.text}]}>{label}</Text>
      </View>
      <View style={styles.rowRight}>
        {value ? (
          <Text style={[styles.rowValue, {color: theme.textMuted}]}>
            {value}
          </Text>
        ) : null}
        <Icon name="chevron-right" size={16} color={theme.textMuted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
  },
  screenKicker: {
    ...typography.label,
    marginTop: spacing.sm,
  },
  screenTitle: {
    ...typography.hero,
    fontSize: 28,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  profileText: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    ...typography.title,
    fontSize: 18,
    lineHeight: 24,
  },
  membership: {
    ...typography.caption,
    marginTop: 2,
  },
  editHint: {
    ...typography.label,
    marginTop: spacing.xs,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionLabel: {
    ...typography.section,
    marginBottom: spacing.xs,
  },
  sectionBody: {
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingVertical: spacing.md,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    gap: spacing.sm,
    paddingRight: spacing.sm,
  },
  iconSlot: {
    width: 22,
    alignItems: 'center',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 0,
  },
  rowLabel: {
    ...typography.body,
    flexShrink: 1,
  },
  rowValue: {
    ...typography.caption,
  },
  passwordInput: {
    marginTop: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
  },
});
