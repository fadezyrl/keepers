import AsyncStorage from '@react-native-async-storage/async-storage';

const INDEX_KEY = 'keepers.p3.offlinePacks.index';
const packKey = (id: string) => `keepers.p3.offlinePacks.${id}`;

export type StoredOfflinePack = {
  id: string;
  slug: string;
  title: string;
  version: number;
  checksumSha256?: string | null;
  byteSize?: number | null;
  downloadedAt: string;
  expiresAt?: string | null;
  complete: boolean;
  payload: Record<string, unknown>;
  containsMapTiles: false;
};

export type PackDownloadProgress = {
  packId: string;
  status: 'idle' | 'downloading' | 'complete' | 'failed' | 'cancelled';
  percent: number;
  error?: string;
};

async function readIndex(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(INDEX_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

async function writeIndex(ids: string[]): Promise<void> {
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify([...new Set(ids)]));
}

export async function listStoredOfflinePacks(): Promise<StoredOfflinePack[]> {
  const ids = await readIndex();
  const packs: StoredOfflinePack[] = [];
  for (const id of ids) {
    const raw = await AsyncStorage.getItem(packKey(id));
    if (!raw) continue;
    try {
      const pack = JSON.parse(raw) as StoredOfflinePack;
      if (pack.complete) packs.push(pack);
    } catch {
      // skip corrupt
    }
  }
  return packs;
}

export async function getStoredOfflinePack(
  id: string,
): Promise<StoredOfflinePack | null> {
  const raw = await AsyncStorage.getItem(packKey(id));
  if (!raw) return null;
  try {
    const pack = JSON.parse(raw) as StoredOfflinePack;
    return pack.complete ? pack : null;
  } catch {
    return null;
  }
}

export async function saveOfflinePack(
  pack: Omit<StoredOfflinePack, 'downloadedAt' | 'complete' | 'containsMapTiles'> & {
    payload: Record<string, unknown>;
  },
): Promise<StoredOfflinePack> {
  if ((pack as any).mapTiles || (pack.payload as any)?.mapTiles) {
    throw new Error('Map tiles are not allowed in offline packs');
  }
  const stored: StoredOfflinePack = {
    ...pack,
    downloadedAt: new Date().toISOString(),
    complete: true,
    containsMapTiles: false,
  };
  await AsyncStorage.setItem(packKey(pack.id), JSON.stringify(stored));
  const ids = await readIndex();
  if (!ids.includes(pack.id)) {
    ids.push(pack.id);
    await writeIndex(ids);
  }
  return stored;
}

export async function deleteStoredOfflinePack(id: string): Promise<void> {
  await AsyncStorage.removeItem(packKey(id));
  const ids = (await readIndex()).filter(x => x !== id);
  await writeIndex(ids);
}

export function isPackExpired(pack: StoredOfflinePack): boolean {
  if (!pack.expiresAt) return false;
  return new Date(pack.expiresAt).getTime() < Date.now();
}
