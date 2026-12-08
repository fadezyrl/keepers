import React from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {colors, spacing, surfaces, typography, useThemeColors} from '../theme';

/**
 * Blocks interaction and shows a clear in-progress state for uploads
 * and other slow actions.
 */
export function BusyOverlay({
  visible,
  message = 'Please wait…',
  progress,
}: {
  visible: boolean;
  message?: string;
  /** 0–100 upload progress when known */
  progress?: number | null;
}) {
  const theme = useThemeColors();
  const showPct = progress != null && progress >= 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => undefined}>
      <View style={[styles.backdrop, {backgroundColor: 'rgba(17, 17, 16, 0.55)'}]}>
        <View
          style={[surfaces.glassPanel, styles.card]}
          accessibilityRole="progressbar"
          accessibilityLabel={message}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text style={[styles.message, {color: theme.text}]}>{message}</Text>
          {showPct ? (
            <>
              <View
                style={[styles.track, {backgroundColor: 'rgba(255,255,255,0.08)'}]}>
                <View
                  style={[
                    styles.fill,
                    {
                      backgroundColor: colors.orange,
                      width: `${Math.min(100, Math.max(0, progress))}%`,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.hint, {color: theme.textMuted}]}>
                {Math.round(progress)}%
              </Text>
            </>
          ) : (
            <Text style={[styles.hint, {color: theme.textMuted}]}>
              This may take a moment
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  card: {
    minWidth: 220,
    maxWidth: 320,
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  message: {
    ...typography.title,
    fontSize: 17,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  hint: {
    ...typography.caption,
    textAlign: 'center',
  },
  track: {
    alignSelf: 'stretch',
    height: 4,
    marginTop: spacing.xs,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
  },
});
