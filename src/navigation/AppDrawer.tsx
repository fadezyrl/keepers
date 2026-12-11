import React, {useEffect, useMemo, useRef} from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Avatar, BrandLogo, Icon} from '../components';
import {useApp} from '../context/AppContext';
import {colors, spacing, typography, useThemeColors} from '../theme';
import {
  DRAWER_SECTIONS,
  DrawerItemConfig,
  isRangerRole,
} from './drawerDestinations';
import {useAppDrawer} from './DrawerContext';
import {navigateDrawerTarget} from './navigateDrawerTarget';
import {RootStackParamList} from './types';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.86, 340);

export function AppDrawer() {
  const {isDrawerOpen, closeDrawer} = useAppDrawer();
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const {user, hasRole} = useApp();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdrop = useRef(new Animated.Value(0)).current;
  const showRanger = isRangerRole(hasRole);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: isDrawerOpen ? 0 : -DRAWER_WIDTH,
        duration: 260,
        useNativeDriver: true,
      }),
      Animated.timing(backdrop, {
        toValue: isDrawerOpen ? 1 : 0,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdrop, isDrawerOpen, translateX]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeDrawer();
      return true;
    });
    return () => sub.remove();
  }, [closeDrawer, isDrawerOpen]);

  const sections = useMemo(
    () =>
      DRAWER_SECTIONS.map(section => ({
        ...section,
        items: section.items.filter(item => !item.rangerOnly || showRanger),
      })).filter(section => section.items.length > 0),
    [showRanger],
  );

  const onItemPress = (item: DrawerItemConfig) => {
    closeDrawer();
    // Let the close animation start before navigating.
    requestAnimationFrame(() => {
      navigateDrawerTarget(navigation, item.target);
    });
  };

  const pointerEvents = isDrawerOpen ? 'auto' : 'none';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={pointerEvents}>
      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: backdrop.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.62],
            }),
          },
        ]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={closeDrawer}
          accessibilityRole="button"
          accessibilityLabel="Close navigation drawer"
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.drawer,
          {
            width: DRAWER_WIDTH,
            paddingTop: insets.top + spacing.sm,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            backgroundColor: theme.dark ? colors.black : colors.charcoal,
            borderRightColor: 'rgba(255,107,0,0.28)',
            transform: [{translateX}],
          },
        ]}>
        <View style={styles.brandRow}>
          <BrandLogo variant="complete" size="sm" tone="dark" />
          <Pressable
            onPress={closeDrawer}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            style={styles.closeBtn}>
            <Icon name="close" size={18} color={colors.ivory} />
          </Pressable>
        </View>

        <Pressable
          onPress={() =>
            onItemPress({
              id: 'profile-card',
              label: 'Profile',
              icon: 'user',
              target: {kind: 'tab', tab: 'Profile'},
            })
          }
          style={styles.profileCard}
          accessibilityRole="button"
          accessibilityLabel="Open profile">
          <Avatar uri={user.avatar} size={48} />
          <View style={styles.profileText}>
            <Text style={styles.profileName} numberOfLines={1}>
              {user.firstName} {user.lastName}
            </Text>
            <Text style={styles.profileMeta} numberOfLines={1}>
              {[user.membershipNumber, user.membership]
                .filter(Boolean)
                .join(' · ') || 'Member'}
            </Text>
          </View>
        </Pressable>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {sections.map((section, sectionIndex) => (
            <View key={section.id} style={styles.section}>
              {sectionIndex > 0 ? <View style={styles.divider} /> : null}
              <Text style={styles.sectionLabel}>{section.title}</Text>
              {section.items.map(item => (
                <Pressable
                  key={item.id}
                  onPress={() => onItemPress(item)}
                  style={({pressed}) => [
                    styles.item,
                    pressed && styles.itemPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}>
                  <View style={styles.itemIcon}>
                    <Icon name={item.icon} size={18} color={colors.orange} />
                  </View>
                  <Text style={styles.itemLabel}>{item.label}</Text>
                  <Icon
                    name="chevron-right"
                    size={14}
                    color="rgba(245,245,245,0.35)"
                  />
                </Pressable>
              ))}
            </View>
          ))}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000',
  },
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: 14,
    backgroundColor: 'rgba(255,107,0,0.1)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,107,0,0.28)',
    marginBottom: spacing.md,
  },
  profileText: {flex: 1, minWidth: 0},
  profileName: {
    ...typography.title,
    color: colors.ivory,
    fontSize: 16,
  },
  profileMeta: {
    ...typography.caption,
    color: 'rgba(245,245,245,0.65)',
    marginTop: 2,
  },
  scroll: {flex: 1},
  scrollContent: {paddingBottom: spacing.xl},
  section: {marginBottom: spacing.sm},
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginBottom: spacing.md,
    marginTop: spacing.xs,
  },
  sectionLabel: {
    ...typography.section,
    color: colors.orange,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: 12,
    gap: spacing.sm,
  },
  itemPressed: {
    backgroundColor: 'rgba(255,107,0,0.14)',
  },
  itemIcon: {
    width: 28,
    alignItems: 'center',
  },
  itemLabel: {
    ...typography.body,
    color: colors.ivory,
    flex: 1,
  },
});
