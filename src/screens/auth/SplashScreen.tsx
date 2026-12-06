import React, {useEffect} from 'react';
import {Animated, StyleSheet, Text, View} from 'react-native';
import {BrandLogo, RemoteImage} from '../../components';
import {images} from '../../data/images';
import {colors, spacing, typography} from '../../theme';

/** Presentational splash — bootstrap is owned solely by AppContext. */
export function SplashScreen() {
  const opacity = React.useRef(new Animated.Value(0)).current;
  const translateY = React.useRef(new Animated.Value(18)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 900,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);

  return (
    <View style={styles.root}>
      <RemoteImage uri={images.hero.splash} style={StyleSheet.absoluteFill} />
      <View style={styles.overlay} />
      <Animated.View style={{opacity, transform: [{translateY}]}}>
        <BrandLogo variant="complete" size="lg" tone="dark" />
        <Text style={styles.line}>THE ADVENTURE NEVER ENDS</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlayHeavy,
  },
  line: {
    ...typography.label,
    textAlign: 'center',
    marginTop: spacing.xl,
    color: colors.ivory,
  },
});
