import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useNavigation, useRoute} from '@react-navigation/native';
import {surfaces, spacing, typography, useThemeColors} from '../theme';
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
        hitSlop={8}
        style={({pressed}) => [
          surfaces.iconBtn,
          styles.btn,
          !theme.dark && styles.btnLight,
          pressed && {opacity: 0.75},
        ]}>
        <Icon name="chevron-left" size={18} color={theme.text} />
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
    width: undefined,
    height: 40,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
  },
  btnLight: {
    backgroundColor: 'rgba(18,18,18,0.06)',
    borderColor: 'rgba(18,18,18,0.12)',
  },
  label: {
    ...typography.label,
    letterSpacing: 0.8,
    textTransform: 'none',
    fontSize: 13,
  },
});
