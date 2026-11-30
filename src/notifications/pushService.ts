import {PermissionsAndroid, Platform} from 'react-native';
import {
  AuthorizationStatus,
  getInitialNotification as firebaseGetInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh as firebaseOnTokenRefresh,
  registerDeviceForRemoteMessages,
  requestPermission,
} from '@react-native-firebase/messaging';
import DeviceInfo from './deviceInfo';

let messagingUnavailable = false;
let messagingLoadError: string | null = null;

function messagingOrNull() {
  if (messagingUnavailable) return null;
  try {
    return getMessaging();
  } catch (err) {
    messagingUnavailable = true;
    messagingLoadError = err instanceof Error ? err.message : String(err);
    console.warn('[push] messaging unavailable', messagingLoadError);
    return null;
  }
}

export async function requestPushPermission(): Promise<boolean> {
  try {
    // Android 13+: system POST_NOTIFICATIONS is the real gate.
    // Firebase requestPermission() is iOS-oriented and can return DENIED
    // on Android even when the OS permission is already granted.
    if (Platform.OS === 'android') {
      if (Number(Platform.Version) >= 33) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
        if (result !== PermissionsAndroid.RESULTS.GRANTED) {
          console.warn('[push] POST_NOTIFICATIONS denied', result);
          return false;
        }
      }
      if (!messagingOrNull()) {
        console.warn(
          '[push] messaging unavailable after permission grant',
          messagingLoadError,
        );
        return false;
      }
      return true;
    }

    const messaging = messagingOrNull();
    if (!messaging) {
      console.warn('[push] messaging unavailable', messagingLoadError);
      return false;
    }

    const authStatus = await requestPermission(messaging);
    return (
      authStatus === AuthorizationStatus.AUTHORIZED ||
      authStatus === AuthorizationStatus.PROVISIONAL
    );
  } catch (err) {
    console.warn(
      '[push] requestPushPermission failed',
      err instanceof Error ? err.message : err,
    );
    return false;
  }
}

export async function getFcmToken(): Promise<string | null> {
  try {
    const messaging = messagingOrNull();
    if (!messaging) return null;
    if (Platform.OS === 'ios') {
      await registerDeviceForRemoteMessages(messaging);
    }
    const token = await getToken(messaging);
    return token || null;
  } catch (err) {
    console.warn(
      '[push] getFcmToken failed',
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}

export function getDeviceMeta() {
  return {
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    deviceId: DeviceInfo.getInstallationId(),
    appVersion: DeviceInfo.getAppVersion(),
  };
}

export async function onTokenRefresh(
  handler: (token: string) => void,
): Promise<() => void> {
  const messaging = messagingOrNull();
  if (!messaging) return () => undefined;
  return firebaseOnTokenRefresh(messaging, handler);
}

export async function onForegroundMessage(
  handler: (remoteMessage: any) => void,
): Promise<() => void> {
  const messaging = messagingOrNull();
  if (!messaging) return () => undefined;
  return onMessage(messaging, handler);
}

export async function onNotificationOpened(
  handler: (remoteMessage: any) => void,
): Promise<() => void> {
  const messaging = messagingOrNull();
  if (!messaging) return () => undefined;
  return onNotificationOpenedApp(messaging, handler);
}

export async function getInitialNotification(): Promise<any | null> {
  try {
    const messaging = messagingOrNull();
    if (!messaging) return null;
    return firebaseGetInitialNotification(messaging);
  } catch {
    return null;
  }
}

export function isFirebaseMessagingAvailable(): boolean {
  return !messagingUnavailable && messagingOrNull() != null;
}
