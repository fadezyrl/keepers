import React, {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {Button} from '../components';
import {spacing, typography, useThemeColors} from '../theme';
import type {PromotionCelebration} from './types';

type Props = {
  celebration: PromotionCelebration;
  onOpened: () => void;
  onContinue: () => void;
};

export function CelebrationOverlay({
  celebration,
  onOpened,
  onContinue,
}: Props) {
  const theme = useThemeColors();
  const [phase, setPhase] = useState<'package' | 'reveal'>('package');
  const [reduceMotion, setReduceMotion] = useState(false);
  const pulse = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0.35)).current;
  const reveal = useRef(new Animated.Value(0)).current;
  const opening = useRef(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (mounted) setReduceMotion(Boolean(enabled));
    });
    const sub = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      enabled => setReduceMotion(Boolean(enabled)),
    );
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion || phase !== 'package') return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(pulse, {
            toValue: 1.06,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(glow, {
            toValue: 0.75,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(pulse, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(glow, {
            toValue: 0.35,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow, phase, pulse, reduceMotion]);

  const openPackage = () => {
    if (opening.current || phase !== 'package') return;
    opening.current = true;
    onOpened();
    if (reduceMotion) {
      setPhase('reveal');
      return;
    }
    Animated.sequence([
      Animated.timing(pulse, {
        toValue: 1.18,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(pulse, {
        toValue: 0.92,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setPhase('reveal');
      Animated.timing(reveal, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });
  };

  return (
    <Modal
      visible
      transparent
      animationType={reduceMotion ? 'fade' : 'fade'}
      statusBarTranslucent
      onRequestClose={() => {
        // Prevent accidental back-dismiss during reveal package phase.
        if (phase === 'reveal') onContinue();
      }}>
      <View style={[styles.backdrop, {backgroundColor: 'rgba(12,12,11,0.72)'}]}>
        {phase === 'package' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open promotion reward"
            onPress={openPackage}
            style={styles.center}>
            <Animated.View
              style={[
                styles.glow,
                {
                  backgroundColor: theme.surface,
                  opacity: glow,
                  transform: [{scale: pulse}],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.package,
                {
                  backgroundColor: theme.bg,
                  borderColor: theme.border,
                  transform: [{scale: pulse}],
                },
              ]}>
              <Text style={[styles.packageKicker, {color: theme.textMuted}]}>
                Reward waiting
              </Text>
              <Text style={[styles.packageTitle, {color: theme.text}]}>
                Tap to open
              </Text>
              <Text style={[styles.packageHint, {color: theme.textMuted}]}>
                A Keepers promotion is ready to reveal.
              </Text>
            </Animated.View>
          </Pressable>
        ) : (
          <Animated.View
            style={[
              styles.revealCard,
              {
                backgroundColor: theme.bg,
                borderColor: theme.border,
                opacity: reduceMotion ? 1 : reveal,
                transform: [
                  {
                    translateY: reduceMotion
                      ? 0
                      : reveal.interpolate({
                          inputRange: [0, 1],
                          outputRange: [24, 0],
                        }),
                  },
                ],
              },
            ]}>
            <Text style={[styles.headline, {color: theme.text}]}>
              {celebration.headline}
            </Text>
            <Text style={[styles.message, {color: theme.textMuted}]}>
              {celebration.message}
            </Text>
            <View style={[styles.rankBlock, {borderColor: theme.border}]}>
              {celebration.previousLabel ? (
                <Text style={[styles.fromLabel, {color: theme.textMuted}]}>
                  {celebration.previousLabel}
                </Text>
              ) : null}
              <Text style={[styles.toLabel, {color: theme.text}]}>
                {celebration.newLabel}
              </Text>
              <Text style={[styles.rankMeta, {color: theme.textMuted}]}>
                {celebration.promotionType === 'role_promotion'
                  ? 'Club role'
                  : 'Driving level'}
              </Text>
            </View>
            {celebration.achievement ? (
              <View style={[styles.badge, {borderColor: theme.border}]}>
                <Text style={[styles.badgeMark, {color: theme.text}]}>★</Text>
                <View style={{flex: 1}}>
                  <Text style={[styles.badgeTitle, {color: theme.text}]}>
                    {celebration.achievement.title}
                  </Text>
                  {celebration.achievement.description ? (
                    <Text style={[styles.badgeDesc, {color: theme.textMuted}]}>
                      {celebration.achievement.description}
                    </Text>
                  ) : null}
                </View>
              </View>
            ) : null}
            <Button
              label="Continue"
              onPress={onContinue}
              style={{marginTop: spacing.lg}}
            />
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  package: {
    width: '100%',
    maxWidth: 340,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  packageKicker: {
    ...typography.label,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    fontSize: 11,
  },
  packageTitle: {
    ...typography.hero,
    fontSize: 28,
    marginTop: spacing.sm,
  },
  packageHint: {
    ...typography.body,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  revealCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: spacing.lg,
  },
  headline: {
    ...typography.hero,
    fontSize: 26,
  },
  message: {
    ...typography.body,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  rankBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
  },
  fromLabel: {
    ...typography.caption,
    textDecorationLine: 'line-through',
  },
  toLabel: {
    ...typography.hero,
    fontSize: 30,
    marginTop: 4,
  },
  rankMeta: {
    ...typography.label,
    marginTop: spacing.xs,
  },
  badge: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: spacing.md,
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  badgeMark: {
    fontSize: 28,
  },
  badgeTitle: {
    ...typography.title,
    fontSize: 17,
  },
  badgeDesc: {
    ...typography.caption,
    marginTop: 4,
  },
});
