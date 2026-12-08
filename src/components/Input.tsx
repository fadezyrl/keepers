import React, {useState} from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import {useEnsureInputVisible} from '../context/ScreenKeyboardContext';
import {colors, radii, spacing, typography, useThemeColors} from '../theme';
import {Icon, IconName} from './Icon';

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
  icon?: IconName;
  isPassword?: boolean;
  /** Shows a * next to the label when true */
  required?: boolean;
}

export function Input({
  label,
  error,
  icon,
  isPassword,
  required,
  style,
  ...rest
}: InputProps) {
  const theme = useThemeColors();
  const [secure, setSecure] = useState(!!isPassword || !!rest.secureTextEntry);
  const [focused, setFocused] = useState(false);
  const {fieldRef, ensureVisible, onBlurEnsure} = useEnsureInputVisible();
  const errorColor = theme.dark ? '#F97066' : '#B42318';

  return (
    <View ref={fieldRef} style={styles.wrap} collapsable={false}>
      <Text style={[styles.label, {color: theme.textMuted}]}>
        {label}
        {required ? (
          <Text style={{color: errorColor}}> *</Text>
        ) : null}
      </Text>
      <View
        style={[
          styles.field,
          {
            borderColor: error
              ? errorColor
              : focused
                ? theme.accent
                : theme.border,
            backgroundColor: theme.dark
              ? 'rgba(255,255,255,0.04)'
              : theme.surface,
          },
        ]}>
        {icon ? (
          <Icon
            name={icon}
            size={16}
            color={error ? errorColor : theme.textMuted}
          />
        ) : null}
        <TextInput
          {...rest}
          secureTextEntry={isPassword ? secure : rest.secureTextEntry}
          placeholderTextColor={theme.textMuted}
          onFocus={e => {
            setFocused(true);
            ensureVisible();
            rest.onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlurEnsure();
            rest.onBlur?.(e);
          }}
          style={[styles.input, {color: theme.text}, style]}
          accessibilityState={{invalid: Boolean(error)}}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setSecure(s => !s)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={secure ? 'Show password' : 'Hide password'}>
            <Icon
              name={secure ? 'eye' : 'eye-off'}
              size={16}
              color={theme.textMuted}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text
          style={[styles.error, {color: errorColor}]}
          accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.xs,
  },
  field: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.transparent,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: spacing.sm,
    letterSpacing: 0.1,
  },
  error: {
    ...typography.caption,
    marginTop: spacing.xxs,
    fontWeight: '600',
  },
});
