/**
 * P1.1 — platform secure storage for auth tokens (Keychain / Keystore).
 * One-time migration from legacy AsyncStorage plaintext keys.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import {STORAGE_KEYS} from '../config/api';

const SERVICE = 'com.keepers.adventures.auth';
const ACCESS_USERNAME = 'access_token';
const REFRESH_USERNAME = 'refresh_token';

const MIGRATION_FLAG = '@keepers/secure_token_migrated_v1';

type TokenKind = 'access' | 'refresh';

const usernameFor = (kind: TokenKind): string =>
  kind === 'access' ? ACCESS_USERNAME : REFRESH_USERNAME;

export async function secureGetToken(kind: TokenKind): Promise<string | null> {
  try {
    const result = await Keychain.getGenericPassword({
      service: `${SERVICE}.${kind}`,
    });
    if (!result) return null;
    if (result.username !== usernameFor(kind)) return null;
    return result.password || null;
  } catch {
    return null;
  }
}

export async function secureSetToken(
  kind: TokenKind,
  value: string | null,
): Promise<void> {
  const service = `${SERVICE}.${kind}`;
  if (!value) {
    try {
      await Keychain.resetGenericPassword({service});
    } catch {
      // best-effort clear
    }
    return;
  }
  await Keychain.setGenericPassword(usernameFor(kind), value, {
    service,
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function secureClearTokens(): Promise<void> {
  await Promise.all([
    secureSetToken('access', null),
    secureSetToken('refresh', null),
  ]);
}

/**
 * Move plaintext AsyncStorage tokens into Keychain once, then delete legacy keys.
 * Safe to call on every cold start.
 */
export async function migrateLegacyTokensIfNeeded(): Promise<void> {
  try {
    const done = await AsyncStorage.getItem(MIGRATION_FLAG);
    if (done === '1') {
      // Still scrub any residual plaintext if present.
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.accessToken,
        STORAGE_KEYS.refreshToken,
      ]);
      return;
    }

    const [legacyAccess, legacyRefresh] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.accessToken),
      AsyncStorage.getItem(STORAGE_KEYS.refreshToken),
    ]);

    const existingAccess = await secureGetToken('access');
    const existingRefresh = await secureGetToken('refresh');

    if (legacyAccess && !existingAccess) {
      await secureSetToken('access', legacyAccess);
    }
    if (legacyRefresh && !existingRefresh) {
      await secureSetToken('refresh', legacyRefresh);
    }

    await AsyncStorage.multiRemove([
      STORAGE_KEYS.accessToken,
      STORAGE_KEYS.refreshToken,
    ]);
    await AsyncStorage.setItem(MIGRATION_FLAG, '1');
  } catch {
    // Migration failure must not block login — setTokens will write secure storage going forward.
  }
}
