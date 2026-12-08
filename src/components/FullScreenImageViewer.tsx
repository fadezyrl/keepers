import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {colors, radii, spacing, typography} from '../theme';
import {Icon} from './Icon';

type FullScreenImageViewerProps = {
  uri: string | null;
  visible: boolean;
  onClose: () => void;
};

const {width: SCREEN_W, height: SCREEN_H} = Dimensions.get('window');
const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

/**
 * Full-screen chat image viewer with pinch / double-tap zoom and pan.
 * Modal only — does not push navigation, so the chat scroll position is preserved.
 */
export const FullScreenImageViewer = ({
  uri,
  visible,
  onClose,
}: FullScreenImageViewerProps): React.JSX.Element | null => {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const resetTransform = useCallback(() => {
    scale.value = 1;
    savedScale.value = 1;
    translateX.value = 0;
    translateY.value = 0;
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
  }, [
    scale,
    savedScale,
    translateX,
    translateY,
    savedTranslateX,
    savedTranslateY,
  ]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setLoading(true);
    setFailed(false);
    resetTransform();
  }, [visible, uri, resetTransform]);

  const pinch = Gesture.Pinch()
    .onUpdate(event => {
      const next = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, savedScale.value * event.scale),
      );
      scale.value = next;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value <= MIN_SCALE + 0.01) {
        scale.value = withTiming(MIN_SCALE);
        savedScale.value = MIN_SCALE;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
      }
    });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onUpdate(event => {
      if (savedScale.value <= MIN_SCALE) {
        return;
      }
      translateX.value = savedTranslateX.value + event.translationX;
      translateY.value = savedTranslateY.value + event.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (savedScale.value > MIN_SCALE + 0.01) {
        scale.value = withTiming(MIN_SCALE);
        savedScale.value = MIN_SCALE;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
        return;
      }
      scale.value = withTiming(DOUBLE_TAP_SCALE);
      savedScale.value = DOUBLE_TAP_SCALE;
    });

  const composed = Gesture.Simultaneous(pinch, pan, doubleTap);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      {translateX: translateX.value},
      {translateY: translateY.value},
      {scale: scale.value},
    ],
  }));

  if (!uri) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
      supportedOrientations={[
        'portrait',
        'landscape-left',
        'landscape-right',
      ]}>
      <GestureHandlerRootView style={styles.root}>
        <StatusBar barStyle="light-content" />
        <View style={styles.backdrop}>
          <View
            style={[
              styles.topBar,
              {paddingTop: Math.max(insets.top, spacing.md)},
            ]}>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close image"
              style={({pressed}) => [
                styles.closeBtn,
                pressed && styles.closeBtnPressed,
              ]}>
              <Icon name="close" size={22} color={colors.ivory} />
            </Pressable>
          </View>

          <GestureDetector gesture={composed}>
            <Animated.View style={styles.stage}>
              {failed ? (
                <View style={styles.errorBox} accessibilityRole="alert">
                  <Icon name="alert" size={28} color={colors.greige} />
                  <Text style={styles.errorTitle}>Image unavailable</Text>
                  <Text style={styles.errorBody}>
                    This photo could not be loaded. Try again later.
                  </Text>
                  <Pressable
                    onPress={onClose}
                    style={styles.errorClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close">
                    <Text style={styles.errorCloseLabel}>Close</Text>
                  </Pressable>
                </View>
              ) : (
                <Animated.Image
                  key={uri}
                  source={{uri, cache: 'force-cache'}}
                  style={[styles.image, imageStyle]}
                  resizeMode="contain"
                  onLoadStart={() => {
                    setLoading(true);
                    setFailed(false);
                  }}
                  onLoad={() => setLoading(false)}
                  onError={() => {
                    setFailed(true);
                    setLoading(false);
                  }}
                  accessibilityLabel="Full screen chat image"
                />
              )}
              {loading && !failed ? (
                <View style={styles.loader} pointerEvents="none">
                  <ActivityIndicator color={colors.ivory} size="large" />
                </View>
              ) : null}
            </Animated.View>
          </GestureDetector>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.black,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    alignItems: 'flex-end',
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(243,240,234,0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.glassBorder,
  },
  closeBtnPressed: {
    opacity: 0.75,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: SCREEN_W,
    height: SCREEN_H,
  },
  loader: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    maxWidth: 280,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  errorTitle: {
    ...typography.title,
    color: colors.ivory,
    textAlign: 'center',
  },
  errorBody: {
    ...typography.body,
    color: colors.greige,
    textAlign: 'center',
  },
  errorClose: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.pill,
    borderColor: colors.glassBorder,
  },
  errorCloseLabel: {
    ...typography.label,
    color: colors.ivory,
  },
});
