import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Button} from '../Button';
import {spacing, typography, useThemeColors} from '../../theme';

export type ChatMessageAction = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
};

type Props = {
  visible: boolean;
  title: string;
  subtitle?: string;
  actions: ChatMessageAction[];
  onClose: () => void;
};

export function ChatMessageActionsSheet({
  visible,
  title,
  subtitle,
  actions,
  onClose,
}: Props) {
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View
        style={[
          styles.sheet,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}>
        <Text style={[styles.title, {color: theme.text}]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, {color: theme.textMuted}]}>
            {subtitle}
          </Text>
        ) : null}
        <View style={styles.actions}>
          {actions.map(action => (
            <Button
              key={action.label}
              label={action.label}
              variant={action.variant || 'secondary'}
              onPress={() => {
                onClose();
                // Let the sheet close before opening confirm/report flows.
                setTimeout(() => action.onPress(), 40);
              }}
              style={styles.btn}
            />
          ))}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  title: {
    ...typography.title,
    fontSize: 18,
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  actions: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  btn: {
    alignSelf: 'stretch',
    width: '100%',
  },
});
