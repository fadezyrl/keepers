import React, {useEffect} from 'react';
import {
  BackHandler,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Icon, IconName} from '../components';
import {useApp} from '../context/AppContext';
import {colors, spacing, surfaces, typography, useThemeColors} from '../theme';
import {isRangerRole} from './drawerDestinations';
import {useAppDrawer} from './DrawerContext';
import {RootStackParamList} from './types';

type Action = {
  id: string;
  label: string;
  hint: string;
  icon: IconName;
  onPress: () => void;
};

export function CreateActionSheet() {
  const {isCreateSheetOpen, closeCreateSheet} = useAppDrawer();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const {hasPermission, hasRole} = useApp();
  const canCreateDrive =
    isRangerRole(hasRole) &&
    (hasPermission('trips.create') || hasPermission('trips.manage'));

  useEffect(() => {
    if (!isCreateSheetOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeCreateSheet();
      return true;
    });
    return () => sub.remove();
  }, [closeCreateSheet, isCreateSheetOpen]);

  const run = (fn: () => void) => {
    closeCreateSheet();
    requestAnimationFrame(fn);
  };

  const actions: Action[] = [
    {
      id: 'post',
      label: 'New community post',
      hint: 'Share a story or trip highlight',
      icon: 'edit',
      onPress: () => run(() => navigation.navigate('CommunityCompose')),
    },
    {
      id: 'sell',
      label: 'Sell on Marketplace',
      hint: 'Manage your listings',
      icon: 'car',
      onPress: () =>
        run(() => navigation.navigate('MarketplaceSellerListings')),
    },
    ...(canCreateDrive
      ? [
          {
            id: 'drive',
            label: 'Create Drive',
            hint: 'Organize a club adventure',
            icon: 'calendar' as IconName,
            onPress: () => run(() => navigation.navigate('CreateDrive')),
          },
        ]
      : []),
  ];

  return (
    <Modal
      visible={isCreateSheetOpen}
      transparent
      animationType="fade"
      onRequestClose={closeCreateSheet}>
      <Pressable
        style={styles.backdrop}
        onPress={closeCreateSheet}
        accessibilityRole="button"
        accessibilityLabel="Dismiss create actions"
      />
      <View
        style={[
          surfaces.sheet,
          styles.sheet,
          {
            paddingBottom: Math.max(insets.bottom, spacing.lg),
            backgroundColor: theme.dark ? colors.charcoal : colors.black,
          },
        ]}>
        <View style={styles.handle} />
        <Text style={[styles.title, {color: colors.ivory}]}>Create</Text>
        <Text style={styles.subtitle}>
          Start a post, listing, or drive from here.
        </Text>
        {actions.map(action => (
          <Pressable
            key={action.id}
            onPress={action.onPress}
            style={({pressed}) => [
              styles.row,
              pressed && {opacity: 0.82},
            ]}
            accessibilityRole="button"
            accessibilityLabel={action.label}>
            <View style={styles.iconWell}>
              <Icon name={action.icon} size={18} color={colors.orange} />
            </View>
            <View style={styles.copy}>
              <Text style={styles.label}>{action.label}</Text>
              <Text style={styles.hint}>{action.hint}</Text>
            </View>
            <Icon
              name="chevron-right"
              size={16}
              color="rgba(245,245,245,0.4)"
            />
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.title,
    fontSize: 20,
  },
  subtitle: {
    ...typography.caption,
    color: 'rgba(245,245,245,0.6)',
    marginTop: 4,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  iconWell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,107,0,0.14)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,107,0,0.35)',
  },
  copy: {flex: 1, minWidth: 0},
  label: {
    ...typography.body,
    color: colors.ivory,
    fontWeight: '600',
  },
  hint: {
    ...typography.caption,
    color: 'rgba(245,245,245,0.55)',
    marginTop: 2,
  },
});
