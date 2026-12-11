import {PermissionsAndroid, Platform} from 'react-native';

export type LocationPermissionState =
  | 'granted'
  | 'denied'
  | 'blocked'
  | 'unavailable';

export async function requestForegroundLocationPermission(): Promise<LocationPermissionState> {
  if (Platform.OS === 'android') {
    try {
      const fine = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location access',
          message:
            'Keepers uses your location for route recording, Radar conditions, live convoy (opt-in), and recovery assist — only when you start those features.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        },
      );
      if (fine === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
      if (fine === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'blocked';
      return 'denied';
    } catch {
      return 'unavailable';
    }
  }

  // iOS: Geolocation.requestAuthorization handles the system prompt when the
  // usage description is set. We treat "attempt" as granted until a watch fails.
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Geolocation = require('@react-native-community/geolocation').default;
    if (typeof Geolocation.requestAuthorization === 'function') {
      Geolocation.requestAuthorization();
    }
    return 'granted';
  } catch {
    return 'unavailable';
  }
}

/**
 * Background location is NOT claimed as working unless OS permissions and
 * platform config are complete. This helper only documents the gate.
 */
export function isBackgroundLocationClaimed(): boolean {
  return false;
}
