import {
  isPackExpired,
  StoredOfflinePack,
} from '../src/adventure/offlinePackStore';
import {getMapProviderConfig, isMapSdkAvailable} from '../src/adventure/mapProvider';
import {isBackgroundLocationClaimed} from '../src/adventure/locationPermissions';

describe('offlinePackStore helpers', () => {
  test('detects expired packs', () => {
    const pack: StoredOfflinePack = {
      id: '1',
      slug: 'a',
      title: 'A',
      version: 1,
      downloadedAt: new Date().toISOString(),
      expiresAt: '2000-01-01T00:00:00.000Z',
      complete: true,
      payload: {},
      containsMapTiles: false,
    };
    expect(isPackExpired(pack)).toBe(true);
  });

  test('non-expiring packs', () => {
    const pack: StoredOfflinePack = {
      id: '1',
      slug: 'a',
      title: 'A',
      version: 1,
      downloadedAt: new Date().toISOString(),
      complete: true,
      payload: {},
      containsMapTiles: false,
    };
    expect(isPackExpired(pack)).toBe(false);
  });
});

describe('mapProvider config', () => {
  test('documents offline tile restriction', () => {
    const cfg = getMapProviderConfig();
    expect(cfg.offlineTilesSupported).toBe(false);
    expect(typeof isMapSdkAvailable()).toBe('boolean');
  });
});

describe('locationPermissions', () => {
  test('does not claim background recording', () => {
    expect(isBackgroundLocationClaimed()).toBe(false);
  });
});
