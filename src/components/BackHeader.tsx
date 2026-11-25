import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useNavigation, useRoute} from '@react-navigation/native';
import {spacing, typography, useThemeColors} from '../theme';
import {
  goBackSafely,
  parentsFor,
  useNestedHardwareBack,
} from '../navigation/backNavigation';
import {Icon} from './Icon';

interface BackHeaderProps {
  /** Label beside the arrow. Describes where Back returns. */
  title?: string;
  /** Override the default pop-or-parent behavior. */
  onBack?: () => void;
  /**
   * When false, skip hardware-back wiring (screen already owns
   * `useNestedHardwareBack` — e.g. TripDetails loading/error).
   */
  hardwareBack?: boolean;
}

export function BackHeader({
  title = 'Back',
  onBack,
  hardwareBack = true,
}: BackHeaderProps) {
  const theme = useThemeColors();
  const navigation = useNavigation();
  const route = useRoute();
  const fallback = parentsFor(route.name, route.params);
  useNestedHardwareBack(
    navigation,
    hardwareBack ? fallback : undefined,
  );

  const handlePress = () => {
    if (onBack) {
      onBack();
      return;
    }
    goBackSafely(navigation, fallback);
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title === 'Back' ? 'Go back' : `Back to ${title}`}
        onPress={handlePress}
        hitSlop={10}
        style={({pressed}) => [styles.btn, pressed && {opacity: 0.7}]}>
        <Icon name="chevron-left" size={20} color={theme.text} />
        <Text style={[styles.label, {color: theme.text}]}>{title}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingRight: spacing.sm,
  },
  label: {
    ...typography.label,
    letterSpacing: 1.8,
  },
});
