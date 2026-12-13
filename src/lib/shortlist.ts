import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from 'lz-string';
import { SAMPLE_HOMES } from '../data/sampleHomes';
import { getSafetyTierLabel } from './areaFilters';
import { computeCommute, haversineKm } from './commute';
import { estimateStockholmDriving } from './driving';
import { findNeighborhoodForPoint } from './geo';
import { computeCommuteWeatherDelay, computeDrivingWeatherDelay } from './weather';
import type {
  Language,
  LatLng,
  LiveStockholmWeather,
  OfficeLocation,
  SavedHome,
  SharePayload,
} from '../types';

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

export function buildGoogleStreetViewUrl(point: LatLng): string {
  const viewpoint = `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`;
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${encodeURIComponent(viewpoint)}`;
}

export function detectListingSource(url: string): string {
  const safe = sanitizeHttpUrl(url);
  if (!safe) return 'Manual';
  try {
    const host = new URL(safe).hostname.toLowerCase();
    const matchesDomain = (domain: string) =>
      host === domain || host.endsWith(`.${domain}`);
    if (matchesDomain('qasa.se') || matchesDomain('qasa.com')) return 'Qasa';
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
    customName: typeof h.customName === 'string' && h.customName.trim() ? h.customName.trim() : undefined,
    address: typeof h.address === 'string' ? h.address : '',
    lat: h.lat,
    lng: h.lng,
    url: safeUrl,
    sourceSite:
      typeof h.sourceSite === 'string' && h.sourceSite
        ? h.sourceSite
        : detectListingSource(safeUrl),
    rentSek: typeof h.rentSek === 'number' && Number.isFinite(h.rentSek) ? h.rentSek : undefined,
    askingPriceSek:
      typeof h.askingPriceSek === 'number' && Number.isFinite(h.askingPriceSek)
        ? h.askingPriceSek
        : undefined,
    operatingCostSek:
      typeof h.operatingCostSek === 'number' && Number.isFinite(h.operatingCostSek)
        ? h.operatingCostSek
        : undefined,
    includedUtilities: Array.isArray(h.includedUtilities)
      ? h.includedUtilities.filter((u): u is string => typeof u === 'string')
      : undefined,
    sizeSqm: typeof h.sizeSqm === 'number' && Number.isFinite(h.sizeSqm) ? h.sizeSqm : undefined,
    rooms: typeof h.rooms === 'number' && Number.isFinite(h.rooms) ? h.rooms : undefined,
    listingMode: h.listingMode === 'buy' || h.listingMode === 'rent' ? h.listingMode : undefined,
    suburbId: typeof h.suburbId === 'string' ? h.suburbId : undefined,
    municipality: typeof h.municipality === 'string' ? h.municipality : undefined,
    safetyTier:
      h.safetyTier === 'high' || h.safetyTier === 'above-average' || h.safetyTier === 'mixed'
        ? h.safetyTier
        : undefined,
    locationSource:
      h.locationSource === 'pin' ||
      h.locationSource === 'url-coords' ||
      h.locationSource === 'geocoded' ||
      h.locationSource === 'transit-station' ||
      h.locationSource === 'suburb-center' ||
      h.locationSource === 'none'
        ? h.locationSource
        : undefined,
    closestTransitName: typeof h.closestTransitName === 'string' ? h.closestTransitName : undefined,
    closestTransitLat:
      typeof h.closestTransitLat === 'number' && Number.isFinite(h.closestTransitLat)
        ? h.closestTransitLat
        : undefined,
    closestTransitLng:
      typeof h.closestTransitLng === 'number' && Number.isFinite(h.closestTransitLng)
        ? h.closestTransitLng
        : undefined,
    floor: typeof h.floor === 'string' ? h.floor : undefined,
    hasElevator: typeof h.hasElevator === 'boolean' ? h.hasElevator : undefined,
    hasBalcony: typeof h.hasBalcony === 'boolean' ? h.hasBalcony : undefined,
    hasParking: typeof h.hasParking === 'boolean' ? h.hasParking : undefined,
    parkingDetails: typeof h.parkingDetails === 'string' ? h.parkingDetails : undefined,
    furnished:
      h.furnished === 'furnished' || h.furnished === 'partly' || h.furnished === 'unfurnished'
        ? h.furnished
        : undefined,
    energyClass: typeof h.energyClass === 'string' ? h.energyClass : undefined,
    petsAllowed: typeof h.petsAllowed === 'boolean' ? h.petsAllowed : undefined,
    propertyType:
      h.propertyType === 'House' ||
      h.propertyType === 'Townhouse' ||
      h.propertyType === 'Room'
        ? h.propertyType
        : 'Apartment',
    contractType:
      h.contractType === 'First-hand' ||
      h.contractType === 'Owned' ||
      h.contractType === 'Unknown'
        ? h.contractType
        : 'Second-hand',
    moveInDate: typeof h.moveInDate === 'string' ? h.moveInDate : undefined,
    leaseDuration: typeof h.leaseDuration === 'string' ? h.leaseDuration : undefined,
    status:
      h.status === 'Applied' ||
      h.status === 'Viewing' ||
      h.status === 'Favorite' ||
      h.status === 'Passed' ||
      h.status === 'Not available'
        ? h.status
        : 'New',
    notes: typeof h.notes === 'string' ? h.notes : '',
    extractionSource:
      h.extractionSource === 'gemini-nano' ||
      h.extractionSource === 'hf-local' ||
      h.extractionSource === 'regex' ||
      h.extractionSource === 'manual'
        ? h.extractionSource
        : undefined,
    isSample: Boolean(h.isSample),
    createdAt: typeof h.createdAt === 'string' ? h.createdAt : new Date().toISOString(),
    updatedAt: typeof h.updatedAt === 'string' ? h.updatedAt : undefined,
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
      if (normalized.length > 0 || parsed.length === 0) {
        const currentSampleIds = new Set(SAMPLE_HOMES.map((s) => s.id));
        const hasStaleSample = normalized.some(
          (h) => h.isSample && !currentSampleIds.has(h.id)
        );
        if (hasStaleSample) {
          const userHomes = normalized.filter((h) => !h.isSample);
          const upgraded = [...userHomes, ...SAMPLE_HOMES];
          saveShortlist(upgraded);
          return upgraded;
        }
        return normalized;
      }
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

export function getHomeDisplayName(home: Pick<SavedHome, 'title' | 'customName'>): string {
  const custom = home.customName?.trim();
  return custom || home.title;
}

export function exportShortlistJson(homes: SavedHome[]): string {
  return JSON.stringify(homes, null, 2);
}

/**
 * Resolves the Google Maps transit origin:
 * 1st preference: exact pin / geocoded property coordinates
 * 2nd preference: closest transit station coordinates
 */
export function resolveTransitLinkOrigin(
  home: Pick<
    SavedHome,
    'lat' | 'lng' | 'locationSource' | 'closestTransitLat' | 'closestTransitLng'
  >,
  fallbackStation?: LatLng | null
): LatLng | null {
  const hasHomeCoords = Number.isFinite(home.lat) && Number.isFinite(home.lng);
  const isExactPin =
    home.locationSource === undefined ||
    home.locationSource === 'pin' ||
    home.locationSource === 'url-coords' ||
    home.locationSource === 'geocoded';

  if (isExactPin && hasHomeCoords) {
    return { lat: home.lat, lng: home.lng };
  }
  if (
    typeof home.closestTransitLat === 'number' &&
    typeof home.closestTransitLng === 'number' &&
    Number.isFinite(home.closestTransitLat) &&
    Number.isFinite(home.closestTransitLng)
  ) {
    return { lat: home.closestTransitLat, lng: home.closestTransitLng };
  }
  if (fallbackStation && Number.isFinite(fallbackStation.lat) && Number.isFinite(fallbackStation.lng)) {
    return { lat: fallbackStation.lat, lng: fallbackStation.lng };
  }
  return hasHomeCoords ? { lat: home.lat, lng: home.lng } : null;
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

export interface ShortlistExportContext {
  office: OfficeLocation;
  liveWeather?: LiveStockholmWeather | null;
  lang?: Language;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildShortlistRows(
  homes: SavedHome[],
  ctx: ShortlistExportContext
): { headers: string[]; rows: string[][] } {
  const lang = ctx.lang ?? 'en';
  const isSv = lang === 'sv';
  const yes = isSv ? 'Ja' : 'Yes';
  const no = isSv ? 'Nej' : 'No';

  const headers = isSv
    ? [
        'Titel',
        'Adress',
        'Stadsdel',
        'Kommun',
        'Upplevd trygghet',
        'Läge',
        'Hyra / Avgift (SEK/mån)',
        'Utgångspris (SEK)',
        'Boarea (m²)',
        'Rum',
        'Våning',
        'Hiss',
        'Balkong',
        'Parkering',
        'Möblerad',
        'Energiklass',
        'Kontrakt',
        'Inflyttning',
        'Närmaste station',
        'Kollektivtrafik (min)',
        'Vädermarginal (min)',
        'Bil (km / min)',
        'Status',
        'Anteckningar',
        'Länk',
      ]
    : [
        'Title',
        'Address',
        'Suburb',
        'Municipality',
        'Perceived Safety',
        'Mode',
        'Rent / Fee (SEK/mo)',
        'Asking Price (SEK)',
        'Size (m²)',
        'Rooms',
        'Floor',
        'Elevator',
        'Balcony',
        'Parking',
        'Furnished',
        'Energy Class',
        'Contract',
        'Move-in',
        'Closest Station',
        'Transit (min)',
        'Weather Buffer (min)',
        'Drive (km / min)',
        'Status',
        'Notes',
        'URL',
      ];

  const rows = homes.map((home) => {
    const hood = findNeighborhoodForPoint(home);
    const safetyTier = home.safetyTier ?? hood?.safetyTier;
    const safetyLabel = safetyTier ? getSafetyTierLabel(safetyTier, lang) : '';
    const commute = computeCommute(home, ctx.office, 60);
    const weatherDelay = computeCommuteWeatherDelay(
      commute.legs ?? [],
      ctx.liveWeather ?? null,
      hood?.weatherCommute.stationShelter
    );
    const driving = estimateStockholmDriving(home, ctx.office);
    const carWeather = computeDrivingWeatherDelay(
      driving.driveMinutes,
      ctx.liveWeather ?? null
    );
    const totalTransit = commute.totalMinutes + weatherDelay.totalExtra;
    const totalDrive = driving.driveMinutes + carWeather.extraMinutes;
    const parkingText =
      home.parkingDetails ||
      (home.hasParking === true ? yes : home.hasParking === false ? no : '');
    const furnishedText =
      home.furnished === 'furnished'
        ? isSv
          ? 'Möblerad'
          : 'Furnished'
        : home.furnished === 'partly'
          ? isSv
            ? 'Delvis möblerad'
            : 'Partly furnished'
          : home.furnished === 'unfurnished'
            ? isSv
              ? 'Omöblerad'
              : 'Unfurnished'
            : '';

    return [
      getHomeDisplayName(home),
      home.address,
      hood?.name ?? home.suburbId ?? '',
      hood?.municipality ?? home.municipality ?? '',
      safetyLabel,
      home.listingMode === 'buy' ? (isSv ? 'Köp' : 'Buy') : isSv ? 'Hyra' : 'Rent',
      home.rentSek !== undefined ? String(home.rentSek) : '',
      home.askingPriceSek !== undefined ? String(home.askingPriceSek) : '',
      home.sizeSqm !== undefined ? String(home.sizeSqm) : '',
      home.rooms !== undefined ? String(home.rooms) : '',
      home.floor ?? '',
      home.hasElevator === true ? yes : home.hasElevator === false ? no : '',
      home.hasBalcony === true ? yes : home.hasBalcony === false ? no : '',
      parkingText,
      furnishedText,
      home.energyClass ?? '',
      home.contractType,
      home.moveInDate ?? '',
      commute.originStation?.name ?? '',
      String(totalTransit),
      String(weatherDelay.totalExtra),
      `${driving.distanceKm} km / ${totalDrive} min`,
      home.status,
      home.notes,
      home.url,
    ];
  });

  return { headers, rows };
}

export function exportShortlistCsv(homes: SavedHome[], ctx: ShortlistExportContext): string {
  const { headers, rows } = buildShortlistRows(homes, ctx);
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function exportShortlistTsv(homes: SavedHome[], ctx: ShortlistExportContext): string {
  const { headers, rows } = buildShortlistRows(homes, ctx);
  const clean = (v: string) => v.replace(/[\t\r\n]+/g, ' ');
  return [
    headers.map(clean).join('\t'),
    ...rows.map((r) => r.map(clean).join('\t')),
  ].join('\n');
}

export function buildShortlistPrintHtml(homes: SavedHome[], ctx: ShortlistExportContext): string {
  const lang = ctx.lang ?? 'en';
  const isSv = lang === 'sv';
  const { headers, rows } = buildShortlistRows(homes, ctx);
  const title = isSv ? 'Stockholm Explorer — Sparade bostäder' : 'Stockholm Explorer — Saved Homes';
  const generated = new Date().toLocaleString(isSv ? 'sv-SE' : 'en-GB');

  const cardsHtml = rows
    .map((row) => {
      const pairs = headers
        .map((h, i) => (row[i] ? `<div><strong>${escapeHtml(h)}:</strong> ${escapeHtml(row[i])}</div>` : ''))
        .filter(Boolean)
        .join('');
      return `<article class="card"><h2>${escapeHtml(row[0] || title)}</h2><div class="grid">${pairs}</div></article>`;
    })
    .join('');

  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; margin: 24px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .meta { color: #6b7280; font-size: 12px; margin-bottom: 18px; }
  .card { border: 1px solid #d1d5db; border-radius: 10px; padding: 14px; margin-bottom: 14px; page-break-inside: avoid; }
  .card h2 { font-size: 15px; margin: 0 0 8px; color: #0065bd; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 16px; font-size: 11.5px; line-height: 1.45; }
  @media print { body { margin: 12px; } }
</style></head><body>
<h1>${escapeHtml(title)}</h1>
<div class="meta">${escapeHtml(isSv ? 'Skapad' : 'Generated')}: ${escapeHtml(generated)} · ${homes.length} ${escapeHtml(isSv ? 'bostäder' : 'homes')}</div>
${cardsHtml}
<script>window.onload = function(){ window.print(); };</script>
</body></html>`;
}
