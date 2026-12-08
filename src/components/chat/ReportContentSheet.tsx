import React, {useEffect, useState} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  REPORT_REASON_OPTIONS,
  ReportReason,
} from '../../chat/moderationConstants';
import {Button} from '../Button';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';

type Props = {
  visible: boolean;
  title: string;
  subtitle?: string;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    reason: ReportReason;
    details: string | null;
  }) => void | Promise<void>;
};

export function ReportContentSheet({
  visible,
  title,
  subtitle,
  busy = false,
  onClose,
  onSubmit,
}: Props) {
  const theme = useThemeColors();
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');

  useEffect(() => {
    if (!visible) {
      setReason(null);
      setDetails('');
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={busy ? undefined : onClose}>
      <Pressable style={styles.backdrop} onPress={busy ? undefined : onClose} />
      <View
        style={[
          surfaces.sheet,
          styles.sheet,
          {paddingBottom: Math.max(insets.bottom, spacing.md)},
        ]}>
        <Text style={[styles.title, {color: theme.text}]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, {color: theme.textMuted}]}>
            {subtitle}
          </Text>
        ) : null}
        <ScrollView
          style={styles.reasons}
          contentContainerStyle={styles.reasonsContent}>
          {REPORT_REASON_OPTIONS.map(option => {
            const selected = reason === option.value;
            return (
              <Pressable
                key={option.value}
                disabled={busy}
                onPress={() => setReason(option.value)}
                style={[
                  surfaces.glass,
                  styles.reasonRow,
                  selected && styles.reasonSelected,
                ]}>
                <Text style={[styles.reasonLabel, {color: theme.text}]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Text style={[styles.detailsLabel, {color: theme.textMuted}]}>
          Additional details (optional)
        </Text>
        <TextInput
          value={details}
          onChangeText={setDetails}
          editable={!busy}
          multiline
          maxLength={1000}
          placeholder="Add context for reviewers"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.detailsInput,
            {
              color: theme.text,
              borderColor: theme.border,
              backgroundColor: theme.bg,
            },
          ]}
        />
        <View style={styles.actions}>
          <Button
            label="Cancel"
            variant="ghost"
            onPress={onClose}
            disabled={busy}
          />
          <Button
            label={busy ? 'Submitting…' : 'Submit report'}
            onPress={() => {
              if (!reason) return;
              void onSubmit({
                reason,
                details: details.trim() || null,
              });
            }}
            disabled={!reason || busy}
          />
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
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    maxHeight: '78%',
  },
  title: {
    ...typography.title,
    fontSize: 18,
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.xs,
  },
  reasons: {
    marginTop: spacing.md,
  },
  reasonsContent: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  reasonRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  reasonSelected: {
    borderColor: colors.orange,
    backgroundColor: 'rgba(255,107,0,0.12)',
  },
  reasonLabel: {
    ...typography.label,
  },
  detailsLabel: {
    ...typography.label,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  detailsInput: {
    minHeight: 88,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    textAlignVertical: 'top',
  },
  actions: {
    marginTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
});
