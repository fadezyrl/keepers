jest.mock('react-native-keychain', () => {
  const store = new Map<string, {username: string; password: string}>();
  return {
    ACCESSIBLE: {WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'AccessibleWhenUnlockedThisDeviceOnly'},
    setGenericPassword: jest.fn(async (username: string, password: string, opts: {service: string}) => {
      store.set(opts.service, {username, password});
      return true;
    }),
    getGenericPassword: jest.fn(async (opts: {service: string}) => {
      const hit = store.get(opts.service);
      return hit || false;
    }),
    resetGenericPassword: jest.fn(async (opts: {service: string}) => {
      store.delete(opts.service);
      return true;
    }),
    __store: store,
  };
});

jest.mock('@react-native-async-storage/async-storage', () => {
  const mem = new Map<string, string>();
  return {
    getItem: jest.fn(async (key: string) => mem.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      mem.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      mem.delete(key);
    }),
    multiRemove: jest.fn(async (keys: string[]) => {
      keys.forEach(k => mem.delete(k));
    }),
    __mem: mem,
  };
});

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  migrateLegacyTokensIfNeeded,
  secureClearTokens,
  secureGetToken,
  secureSetToken,
} from '../src/api/secureTokenStore';
import {STORAGE_KEYS} from '../src/config/api';

describe('secureTokenStore (P1.1)', () => {
  beforeEach(() => {
    (AsyncStorage as unknown as {__mem: Map<string, string>}).__mem.clear();
    const Keychain = require('react-native-keychain');
    Keychain.__store.clear();
    jest.clearAllMocks();
  });

  it('stores and reads tokens from Keychain', async () => {
    await secureSetToken('access', 'access-abc');
    await secureSetToken('refresh', 'refresh-xyz');
    expect(await secureGetToken('access')).toBe('access-abc');
    expect(await secureGetToken('refresh')).toBe('refresh-xyz');
  });

  it('clears tokens from Keychain', async () => {
    await secureSetToken('access', 'access-abc');
    await secureClearTokens();
    expect(await secureGetToken('access')).toBeNull();
    expect(await secureGetToken('refresh')).toBeNull();
  });

  it('migrates legacy AsyncStorage tokens once and removes plaintext', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.accessToken, 'legacy-access');
    await AsyncStorage.setItem(STORAGE_KEYS.refreshToken, 'legacy-refresh');

    await migrateLegacyTokensIfNeeded();

    expect(await secureGetToken('access')).toBe('legacy-access');
    expect(await secureGetToken('refresh')).toBe('legacy-refresh');
    expect(await AsyncStorage.getItem(STORAGE_KEYS.accessToken)).toBeNull();
    expect(await AsyncStorage.getItem(STORAGE_KEYS.refreshToken)).toBeNull();
    expect(await AsyncStorage.getItem('@keepers/secure_token_migrated_v1')).toBe(
      '1',
    );
  });

  it('is idempotent across repeated migration calls', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.accessToken, 'legacy-access');
    await migrateLegacyTokensIfNeeded();
    await secureSetToken('access', 'secure-access');
    await migrateLegacyTokensIfNeeded();
    expect(await secureGetToken('access')).toBe('secure-access');
  });

  it('scrubs residual plaintext when migration flag is already set', async () => {
    await AsyncStorage.setItem('@keepers/secure_token_migrated_v1', '1');
    await AsyncStorage.setItem(STORAGE_KEYS.accessToken, 'leftover-access');
    await AsyncStorage.setItem(STORAGE_KEYS.refreshToken, 'leftover-refresh');
    await secureSetToken('access', 'secure-access');

    await migrateLegacyTokensIfNeeded();

    expect(await AsyncStorage.getItem(STORAGE_KEYS.accessToken)).toBeNull();
    expect(await AsyncStorage.getItem(STORAGE_KEYS.refreshToken)).toBeNull();
    expect(await secureGetToken('access')).toBe('secure-access');
  });

  it('does not write tokens back to AsyncStorage on clear', async () => {
    await secureSetToken('access', 'access-abc');
    await secureClearTokens();
    expect(await AsyncStorage.getItem(STORAGE_KEYS.accessToken)).toBeNull();
    expect(await AsyncStorage.getItem(STORAGE_KEYS.refreshToken)).toBeNull();
  });
});
