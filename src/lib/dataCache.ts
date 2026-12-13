import { NEIGHBORHOODS } from '../data/neighborhoods';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  Language,
  LegendKnowledgeSnapshot,
  LiveStockholmWeather,
  PoiCategory,
  PoiItem,
  RoadRoutingSnapshot,
  SafetyRefreshSnapshot,
} from '../types';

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

export const CACHE_TTL_DAYS = 60;
export const CACHE_TTL_MS = CACHE_TTL_DAYS * 24 * 60 * 60 * 1000;

export function isCacheFresh(cachedAt?: string, ttlMs = CACHE_TTL_MS): boolean {
  if (!cachedAt) return false;
  const ts = Date.parse(cachedAt);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts < ttlMs;
}

export interface DataCacheMeta {
  cachedAt: string;
  categoriesCached: number;
  totalCategories: number;
  totalPois: number;
  suburbsCount: number;
  stationsCount: number;
  stationDetailsCount: number;
  sourcesCached?: string[];
  ttlDays?: number;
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

export async function loadCachedCategoryPois(
  category: PoiCategory,
  ignoreExpiry = false
): Promise<PoiItem[] | null> {
  const record = await kvGet<{ items: PoiItem[]; cachedAt: string }>(`pois:${category}`);
  if (!Array.isArray(record?.items)) return null;
  if (!ignoreExpiry && !isCacheFresh(record.cachedAt)) return null;
  return record.items;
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

export type ExternalPoiSourceKey = 'wikipedia' | 'wikipedia_sv' | 'sl';

export async function loadCachedSourcePois(
  source: ExternalPoiSourceKey,
  ignoreExpiry = false
): Promise<PoiItem[] | null> {
  const record = await kvGet<{ items: PoiItem[]; cachedAt: string }>(`source:${source}`);
  if (!Array.isArray(record?.items)) return null;
  if (!ignoreExpiry && !isCacheFresh(record.cachedAt)) return null;
  return record.items;
}

export async function saveCachedSourcePois(
  source: ExternalPoiSourceKey,
  items: PoiItem[]
): Promise<void> {
  await kvSet(`source:${source}`, {
    items,
    cachedAt: new Date().toISOString(),
  });
}

export async function loadAllCachedPois(lang: Language = 'en'): Promise<PoiItem[]> {
  const [catLists, wikiEnList, wikiSvList, slList] = await Promise.all([
    Promise.all(ALL_POI_CATEGORIES.map((c) => loadCachedCategoryPois(c))),
    loadCachedSourcePois('wikipedia'),
    lang === 'sv' ? loadCachedSourcePois('wikipedia_sv') : Promise.resolve(null),
    loadCachedSourcePois('sl'),
  ]);
  const wikiList =
    lang === 'sv' && wikiSvList && wikiSvList.length > 0 ? wikiSvList : wikiEnList;
  const byId = new Map<string, PoiItem>();
  for (const list of [...catLists, wikiList, slList]) {
    if (list && list.length > 0) {
      for (const item of list) {
        byId.set(item.id, item);
      }
    }
  }
  return Array.from(byId.values());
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

export async function loadCachedSafetyData(
  ignoreExpiry = false
): Promise<SafetyRefreshSnapshot | null> {
  const record = await kvGet<{ data: SafetyRefreshSnapshot; cachedAt: string }>('safety');
  if (!record?.data) return null;
  if (!ignoreExpiry && !isCacheFresh(record.cachedAt)) return null;
  return record.data;
}

export async function saveCachedSafetyData(snapshot: SafetyRefreshSnapshot): Promise<void> {
  await kvSet('safety', {
    data: snapshot,
    cachedAt: new Date().toISOString(),
  });
}

export async function loadCachedRoadRouting(
  ignoreExpiry = false
): Promise<RoadRoutingSnapshot | null> {
  const record = await kvGet<{ data: RoadRoutingSnapshot; cachedAt: string }>('roads');
  if (!record?.data) return null;
  if (!ignoreExpiry && !isCacheFresh(record.cachedAt)) return null;
  return record.data;
}

export async function saveCachedRoadRouting(snapshot: RoadRoutingSnapshot): Promise<void> {
  await kvSet('roads', {
    data: snapshot,
    cachedAt: new Date().toISOString(),
  });
}

export function buildLegendKnowledgeSnapshot(): LegendKnowledgeSnapshot {
  const en = TRANSLATIONS.en;
  const sv = TRANSLATIONS.sv;
  return {
    cachedAt: new Date().toISOString(),
    transitSymbols: [
      {
        symbol: 'T',
        nameEn: 'Tunnelbana',
        nameSv: 'Tunnelbana',
        descEn: en['explore.symbol.T.desc'],
        descSv: sv['explore.symbol.T.desc'],
      },
      {
        symbol: 'J',
        nameEn: en['explore.symbol.J.name'],
        nameSv: sv['explore.symbol.J.name'],
        descEn: en['explore.symbol.J.desc'],
        descSv: sv['explore.symbol.J.desc'],
      },
      {
        symbol: 'L',
        nameEn: en['explore.symbol.L.name'],
        nameSv: sv['explore.symbol.L.name'],
        descEn: en['explore.symbol.L.desc'],
        descSv: sv['explore.symbol.L.desc'],
      },
      {
        symbol: 'B',
        nameEn: en['explore.symbol.B.name'],
        nameSv: sv['explore.symbol.B.name'],
        descEn: en['explore.symbol.B.desc'],
        descSv: sv['explore.symbol.B.desc'],
      },
      {
        symbol: 'F',
        nameEn: en['explore.symbol.F.name'],
        nameSv: sv['explore.symbol.F.name'],
        descEn: en['explore.symbol.F.desc'],
        descSv: sv['explore.symbol.F.desc'],
      },
    ],
    safetyLineageEn: en['explore.safetyLineage'],
    safetyLineageSv: sv['explore.safetyLineage'],
    safetyTiers: [
      {
        tier: 'high',
        labelEn: en['explore.safetyHighName'],
        labelSv: sv['explore.safetyHighName'],
        descEn: en['explore.safetyHighDesc'],
        descSv: sv['explore.safetyHighDesc'],
        suburbIds: NEIGHBORHOODS.filter((h) => h.safetyTier === 'high').map((h) => h.id),
      },
      {
        tier: 'above-average',
        labelEn: en['explore.safetyAboveAvgName'],
        labelSv: sv['explore.safetyAboveAvgName'],
        descEn: en['explore.safetyAboveAvgDesc'],
        descSv: sv['explore.safetyAboveAvgDesc'],
        suburbIds: NEIGHBORHOODS.filter((h) => h.safetyTier === 'above-average').map((h) => h.id),
      },
      {
        tier: 'mixed',
        labelEn: en['explore.safetyMixedName'],
        labelSv: sv['explore.safetyMixedName'],
        descEn: en['explore.safetyMixedDesc'],
        descSv: sv['explore.safetyMixedDesc'],
        suburbIds: NEIGHBORHOODS.filter((h) => h.safetyTier === 'mixed').map((h) => h.id),
      },
    ],
  };
}

export async function loadCachedLegendData(
  ignoreExpiry = false
): Promise<LegendKnowledgeSnapshot | null> {
  const record = await kvGet<{ data: LegendKnowledgeSnapshot; cachedAt: string }>('legend');
  if (!record?.data) return null;
  if (!ignoreExpiry && !isCacheFresh(record.cachedAt)) return null;
  return record.data;
}

export async function saveCachedLegendData(snapshot: LegendKnowledgeSnapshot): Promise<void> {
  await kvSet('legend', {
    data: snapshot,
    cachedAt: new Date().toISOString(),
  });
}

export async function clearAllDataCache(): Promise<void> {
  await kvClear();
}
