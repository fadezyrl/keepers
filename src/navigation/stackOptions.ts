import {NativeStackNavigationOptions} from '@react-navigation/native-stack';

/**
 * Platform default push: iOS edge swipe-back, Android hardware / gesture back.
 * Predictive back is disabled in AndroidManifest (React Navigation does not
 * support it yet). A fade/vertical transition disables the interactive pop.
 * Headers stay custom so tab roots are not given a back arrow.
 */
export const rootStackScreenOptions: NativeStackNavigationOptions = {
  headerShown: false,
  animation: 'default',
  gestureEnabled: true,
  gestureDirection: 'horizontal',
};

/** Full-screen media. Dismiss with the close control, Android back, or iOS swipe-down. */
export const modalScreenOptions: NativeStackNavigationOptions = {
  headerShown: false,
  presentation: 'fullScreenModal',
  animation: 'slide_from_bottom',
  gestureEnabled: true,
  gestureDirection: 'vertical',
};
