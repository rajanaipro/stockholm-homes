import { haversineKm } from './commute';
import type { Language, PoiCategory, PoiItem } from '../types';

const WIKIPEDIA_GRID_CENTERS: Array<{ lat: number; lng: number }> = [
  { lat: 59.332, lng: 18.065 }, // Central & Inner City
  { lat: 59.425, lng: 17.945 }, // North & Northwest
  { lat: 59.255, lng: 17.965 }, // South & Southwest
  { lat: 59.315, lng: 18.185 }, // East, Nacka & Lidingö
];

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function classifyWikipediaTitle(title: string): PoiCategory {
  const t = title.toLowerCase();
  if (
    t.includes('park') ||
    t.includes('reservat') ||
    t.includes('reserve') ||
    t.includes('garden') ||
    t.includes('trädgård') ||
    t.includes('sjö') ||
    t.includes('badet')
  ) {
    return 'park';
  }
  return 'museum_historic';
}

interface WikipediaGeoEntry {
  pageid: number;
  title: string;
  lat: number;
  lon: number;
}

export async function fetchWikipediaStockholmPois(
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
  politeDelayMs = 0,
  lang: Language = 'en'
): Promise<PoiItem[]> {
  const byPageId = new Map<number, PoiItem>();
  const wikiHost = lang === 'sv' ? 'sv.wikipedia.org' : 'en.wikipedia.org';
  const idPrefix = lang === 'sv' ? 'wiki-sv-' : 'wiki-';
  const defaultHighlight =
    lang === 'sv' ? 'Wikipedia — Stockholms sevärdhet' : 'Wikipedia Stockholm landmark';

  for (let i = 0; i < WIKIPEDIA_GRID_CENTERS.length; i++) {
    if (signal?.aborted) break;
    const center = WIKIPEDIA_GRID_CENTERS[i];
    const url =
      `https://${wikiHost}/w/api.php?action=query&list=geosearch` +
      `&gscoord=${center.lat}%7C${center.lng}&gsradius=10000&gslimit=250` +
      `&format=json&origin=*&maxlag=5`;

    try {
      const res = await fetcher(url, { signal });
      if (res.ok) {
        const data = (await res.json()) as {
          query?: { geosearch?: WikipediaGeoEntry[] };
        };
        const entries = data.query?.geosearch ?? [];
        for (const entry of entries) {
          if (
            typeof entry.pageid !== 'number' ||
            typeof entry.lat !== 'number' ||
            typeof entry.lon !== 'number' ||
            !entry.title
          ) {
            continue;
          }
          if (!byPageId.has(entry.pageid)) {
            const category = classifyWikipediaTitle(entry.title);
            byPageId.set(entry.pageid, {
              id: `${idPrefix}${entry.pageid}`,
              name: entry.title,
              category,
              lat: entry.lat,
              lng: entry.lon,
              website: `https://${wikiHost}/?curid=${entry.pageid}`,
              highlights: defaultHighlight,
              source: 'wikipedia',
            });
          }
        }
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') break;
    }

    if (politeDelayMs > 0 && i + 1 < WIKIPEDIA_GRID_CENTERS.length) {
      await sleepWithAbort(politeDelayMs, signal).catch(() => undefined);
    }
  }

  return Array.from(byPageId.values());
}

interface SlSiteRecord {
  id?: number;
  name?: string;
  lat?: number;
  lon?: number;
}

function classifySlSiteName(name: string): PoiCategory {
  const n = name.toLowerCase();
  if (n.includes('brygga') || n.includes('ferry') || n.includes('kajen')) return 'ferry';
  if (n.includes('spårv') || n.includes('tvärban') || n.includes('lidingöban')) return 'tram_stop';
  if (n.includes('pendel') || n.includes('central') || n.includes('station')) return 'train_station';
  return 'bus_stop';
}

export async function fetchSlStockholmSites(
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal
): Promise<PoiItem[]> {
  try {
    const res = await fetcher('https://transport.integration.sl.se/v1/sites', { signal });
    if (!res.ok) return [];
    const raw = (await res.json()) as SlSiteRecord[];
    if (!Array.isArray(raw)) return [];

    const items: PoiItem[] = [];
    for (const site of raw) {
      if (
        typeof site.id !== 'number' ||
        typeof site.lat !== 'number' ||
        typeof site.lon !== 'number' ||
        !site.name
      ) {
        continue;
      }
      if (site.lat < 59.12 || site.lat > 59.56 || site.lon < 17.58 || site.lon > 18.42) {
        continue;
      }
      items.push({
        id: `sl-site-${site.id}`,
        name: site.name,
        category: classifySlSiteName(site.name),
        lat: site.lat,
        lng: site.lon,
        website: 'https://sl.se/en',
        highlights: 'Official SL transit stop',
        source: 'sl',
      });
      if (items.length >= 1200) break;
    }
    return items;
  } catch {
    return [];
  }
}

export function mergeAndDeduplicatePois(base: PoiItem[], extras: PoiItem[]): PoiItem[] {
  const merged = [...base];
  for (const extra of extras) {
    const extraName = extra.name.trim().toLowerCase();
    const duplicate = merged.find(
      (m) =>
        haversineKm(m, extra) < 0.06 &&
        (m.name.trim().toLowerCase() === extraName ||
          m.name.trim().toLowerCase().includes(extraName) ||
          extraName.includes(m.name.trim().toLowerCase()))
    );
    if (duplicate) {
      if (!duplicate.website && extra.website) {
        duplicate.website = extra.website;
      }
      if (!duplicate.highlights && extra.highlights) {
        duplicate.highlights = extra.highlights;
      }
    } else {
      merged.push(extra);
    }
  }
  return merged;
}
