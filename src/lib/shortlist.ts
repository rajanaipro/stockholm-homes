import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from 'lz-string';
import { SAMPLE_HOMES } from '../data/sampleHomes';
import { haversineKm } from './commute';
import type { SavedHome, SharePayload } from '../types';

const STORAGE_KEY = 'stockholm_homes_shortlist_v1';

export function sanitizeHttpUrl(url: string): string {
  const trimmed = typeof url === 'string' ? url.trim() : '';
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function detectListingSource(url: string): string {
  const safe = sanitizeHttpUrl(url);
  if (!safe) return 'Manual';
  try {
    const host = new URL(safe).hostname.toLowerCase();
    const matchesDomain = (domain: string) =>
      host === domain || host.endsWith(`.${domain}`);
    if (matchesDomain('qasa.se')) return 'Qasa';
    if (matchesDomain('blocket.se')) return 'Blocket Bostad';
    if (matchesDomain('samtrygg.se')) return 'Samtrygg';
    if (matchesDomain('bostad.stockholm.se')) return 'Bostadsförmedlingen';
    if (matchesDomain('homeq.se')) return 'HomeQ';
    if (matchesDomain('wahlinfastigheter.se')) return 'Wåhlin Fastigheter';
    if (matchesDomain('residensportalen.com')) return 'Residensportalen';
    if (matchesDomain('renthia.com')) return 'Renthia';
    if (matchesDomain('hemnet.se')) return 'Hemnet';
    return 'Other';
  } catch {
    return 'Other';
  }
}

function normalizeHome(item: unknown): SavedHome | null {
  if (!item || typeof item !== 'object') return null;
  const h = item as Record<string, unknown>;
  if (
    typeof h.id !== 'string' ||
    typeof h.title !== 'string' ||
    typeof h.lat !== 'number' ||
    typeof h.lng !== 'number' ||
    !Number.isFinite(h.lat) ||
    !Number.isFinite(h.lng)
  ) {
    return null;
  }
  const safeUrl = typeof h.url === 'string' ? sanitizeHttpUrl(h.url) : '';
  return {
    id: h.id,
    title: h.title,
    address: typeof h.address === 'string' ? h.address : '',
    lat: h.lat,
    lng: h.lng,
    url: safeUrl,
    sourceSite:
      typeof h.sourceSite === 'string' && h.sourceSite
        ? h.sourceSite
        : detectListingSource(safeUrl),
    rentSek: typeof h.rentSek === 'number' && Number.isFinite(h.rentSek) ? h.rentSek : undefined,
    sizeSqm: typeof h.sizeSqm === 'number' && Number.isFinite(h.sizeSqm) ? h.sizeSqm : undefined,
    rooms: typeof h.rooms === 'number' && Number.isFinite(h.rooms) ? h.rooms : undefined,
    propertyType:
      h.propertyType === 'House' || h.propertyType === 'Townhouse'
        ? h.propertyType
        : 'Apartment',
    contractType:
      h.contractType === 'First-hand' || h.contractType === 'Unknown'
        ? h.contractType
        : 'Second-hand',
    status:
      h.status === 'Applied' ||
      h.status === 'Viewing' ||
      h.status === 'Favorite' ||
      h.status === 'Passed'
        ? h.status
        : 'New',
    notes: typeof h.notes === 'string' ? h.notes : '',
    isSample: Boolean(h.isSample),
    createdAt: typeof h.createdAt === 'string' ? h.createdAt : new Date().toISOString(),
  };
}

export function loadShortlist(): SavedHome[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SAMPLE_HOMES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const normalized = parsed
        .map(normalizeHome)
        .filter((x): x is SavedHome => x !== null);
      if (normalized.length > 0 || parsed.length === 0) return normalized;
    }
    return SAMPLE_HOMES;
  } catch {
    return SAMPLE_HOMES;
  }
}

export function saveShortlist(homes: SavedHome[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(homes));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function encodeSharePayload(payload: SharePayload): string {
  const json = JSON.stringify(payload);
  return compressToEncodedURIComponent(json);
}

export function decodeSharePayload(hash: string): SharePayload | null {
  try {
    const match = hash.match(/share=([^&]+)/);
    if (!match || !match[1]) return null;
    const json = decompressFromEncodedURIComponent(match[1]);
    if (!json) return null;
    const parsed = JSON.parse(json) as Partial<SharePayload>;
    if (!parsed || !Array.isArray(parsed.homes)) return null;
    const validHomes = parsed.homes
      .map(normalizeHome)
      .filter((x): x is SavedHome => x !== null);
    if (validHomes.length === 0 && parsed.homes.length > 0) return null;
    return {
      homes: validHomes,
      maxCommuteMinutes:
        typeof parsed.maxCommuteMinutes === 'number'
          ? parsed.maxCommuteMinutes
          : undefined,
      office:
        parsed.office &&
        typeof parsed.office.lat === 'number' &&
        typeof parsed.office.lng === 'number' &&
        typeof parsed.office.name === 'string'
          ? parsed.office
          : undefined,
    };
  } catch {
    return null;
  }
}

function normalizeUrl(url: string): string {
  return typeof url === 'string' ? url.trim().toLowerCase().replace(/\/+$/, '') : '';
}

export function mergeShortlists(
  existing: SavedHome[],
  incoming: SavedHome[]
): { merged: SavedHome[]; addedCount: number } {
  const merged = [...existing];
  const usedIds = new Set(merged.map((m) => m.id));
  let addedCount = 0;

  for (const item of incoming) {
    const normalized = normalizeUrl(item.url);
    const duplicate = merged.some((e) => {
      if (normalized && normalizeUrl(e.url) === normalized) return true;
      return haversineKm(e, item) < 0.03; // within 30m
    });
    if (!duplicate) {
      let nextId = item.id;
      if (usedIds.has(nextId)) {
        nextId = `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      }
      usedIds.add(nextId);
      merged.push({ ...item, id: nextId, url: sanitizeHttpUrl(item.url), isSample: false });
      addedCount++;
    }
  }

  return { merged, addedCount };
}

export function exportShortlistJson(homes: SavedHome[]): string {
  return JSON.stringify(homes, null, 2);
}

export function parseShortlistJson(raw: string): SavedHome[] | null {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed
      .map(normalizeHome)
      .filter((x): x is SavedHome => x !== null);
    if (valid.length === 0 && parsed.length > 0) return null;
    return valid;
  } catch {
    return null;
  }
}

export async function geocodeStockholmAddress(
  query: string,
  fetcher: typeof fetch = fetch
): Promise<{ lat: number; lng: number; displayName: string } | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  try {
    const q = trimmed.toLowerCase().includes('stockholm')
      ? trimmed
      : `${trimmed}, Stockholm, Sweden`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&viewbox=17.75,59.48,18.30,59.20&bounded=1&q=${encodeURIComponent(q)}`;
    const res = await fetcher(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
    }>;
    if (!Array.isArray(data) || data.length === 0) return null;
    const lat = Number(data[0].lat);
    const lng = Number(data[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng, displayName: data[0].display_name };
  } catch {
    return null;
  }
}
