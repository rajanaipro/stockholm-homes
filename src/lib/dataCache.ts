import type { LiveStockholmWeather, PoiCategory, PoiItem } from '../types';

const DB_NAME = 'stockholm_explorer_data_v1';
const STORE_NAME = 'kv';

export const ALL_POI_CATEGORIES: PoiCategory[] = [
  'ica',
  'hemkop',
  'coop',
  'gym',
  'salon',
  'train_station',
  'tram_stop',
  'bus_stop',
  'airport',
  'ferry',
  'park',
  'school',
  'university',
  'office_complex',
  'pharmacy',
  'clinic',
  'other_grocer',
  'pub_restaurant',
  'cinema',
  'library',
  'mall',
  'museum_historic',
];

export interface DataCacheMeta {
  cachedAt: string;
  categoriesCached: number;
  totalCategories: number;
  totalPois: number;
  suburbsCount: number;
  stationsCount: number;
  stationDetailsCount: number;
}

const memoryFallback = new Map<string, unknown>();

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function kvGet<T>(key: string): Promise<T | null> {
  const db = await openCacheDb();
  if (!db) {
    return (memoryFallback.get(key) as T | undefined) ?? null;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function kvSet<T>(key: string, value: T): Promise<void> {
  const db = await openCacheDb();
  if (!db) {
    memoryFallback.set(key, value);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function kvClear(): Promise<void> {
  memoryFallback.clear();
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadCachedCategoryPois(category: PoiCategory): Promise<PoiItem[] | null> {
  const record = await kvGet<{ items: PoiItem[]; cachedAt: string }>(`pois:${category}`);
  return Array.isArray(record?.items) ? record.items : null;
}

export async function saveCachedCategoryPois(
  category: PoiCategory,
  items: PoiItem[]
): Promise<void> {
  await kvSet(`pois:${category}`, {
    items,
    cachedAt: new Date().toISOString(),
  });
}

export async function loadAllCachedPois(): Promise<PoiItem[]> {
  const lists = await Promise.all(ALL_POI_CATEGORIES.map((c) => loadCachedCategoryPois(c)));
  const all: PoiItem[] = [];
  for (const list of lists) {
    if (list && list.length > 0) {
      all.push(...list);
    }
  }
  return all;
}

export async function loadCacheMeta(): Promise<DataCacheMeta | null> {
  return kvGet<DataCacheMeta>('meta');
}

export async function saveCacheMeta(meta: DataCacheMeta): Promise<void> {
  await kvSet('meta', meta);
}

export async function loadCachedWeather(): Promise<LiveStockholmWeather | null> {
  const record = await kvGet<{ data: LiveStockholmWeather; cachedAt: string }>('weather');
  return record?.data ?? null;
}

export async function saveCachedWeather(weather: LiveStockholmWeather): Promise<void> {
  await kvSet('weather', {
    data: weather,
    cachedAt: new Date().toISOString(),
  });
}

export async function clearAllDataCache(): Promise<void> {
  await kvClear();
}
