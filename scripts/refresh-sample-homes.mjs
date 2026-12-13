import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/sampleHomes.ts');

const ANTI_BOT_PATTERNS = [
  'vercel security checkpoint',
  '429: too many requests',
  'just a moment...',
  'attention required',
  'access denied',
  'verify you are human',
];

const NOT_FOUND_PATTERNS = [
  'error 404',
  '404: not found',
  'no longer available',
  'annonsen finns inte',
  'bostaden är uthyrd',
];

/**
 * Verified canonical fallback snapshots from live Samtrygg, Qasa, and Residensportalen listings.
 * During `npm run build`, this script attempts a live refresh via r.jina.ai and updates any
 * newly parsed fields while keeping these verified records if offline or anti-bot blocked.
 */
const SEED_SAMPLES = [
  {
    id: 'sample-samtrygg',
    title: 'Södermalm - 2rok - 5mån - 18 745 kr/mån',
    customName: 'Södermalm 2:a (Samtrygg)',
    address: 'Tjärhovsgatan 35, 116 28 Stockholm',
    lat: 59.3162148,
    lng: 18.0842699,
    url: 'https://www.samtrygg.se/object/ujmrvj9q756statt6mbx/stockholm/stockholm/tjarhovsgatan-35/2-rok',
    sourceSite: 'Samtrygg',
    listingMode: 'rent',
    suburbId: 'sodermalm',
    municipality: 'Stockholm',
    safetyTier: 'high',
    locationSource: 'url-coords',
    closestTransitName: 'Medborgarplatsen',
    closestTransitLat: 59.3143,
    closestTransitLng: 18.0736,
    rentSek: 18745,
    sizeSqm: 66,
    rooms: 2,
    floor: '5',
    hasElevator: true,
    hasBalcony: true,
    hasParking: true,
    parkingDetails: 'Available at extra cost',
    furnished: 'furnished',
    moveInDate: '1 jan. 2027',
    propertyType: 'Apartment',
    contractType: 'Second-hand',
    status: 'Viewing',
    notes: 'Eastern Södermalm, south-facing balcony, electricity & broadband included.',
    extractionSource: 'regex',
    isSample: true,
    createdAt: '2026-12-13T08:00:00Z',
  },
  {
    id: 'sample-qasa',
    title: 'Stuckatörvägen, Stockholm (Qasa)',
    customName: 'Årstadal Duplex (Qasa)',
    address: 'Stuckatörvägen, Årstadal, Stockholm',
    lat: 59.3072,
    lng: 18.0274,
    url: 'https://qasa.com/se/en/home/1518483',
    sourceSite: 'Qasa',
    listingMode: 'rent',
    suburbId: 'liljeholmen',
    municipality: 'Stockholm',
    safetyTier: 'high',
    locationSource: 'geocoded',
    closestTransitName: 'Liljeholmen',
    closestTransitLat: 59.3108,
    closestTransitLng: 18.023,
    rentSek: 24951,
    sizeSqm: 109,
    rooms: 5,
    floor: 'Duplex (2 floors)',
    hasElevator: true,
    hasBalcony: true,
    hasParking: true,
    parkingDetails: 'Parking available, EV charger',
    furnished: 'partly',
    moveInDate: '2027-02-01',
    propertyType: 'Apartment',
    contractType: 'Second-hand',
    status: 'Favorite',
    notes: 'Two sunny terraces near Årstadal quay, walking distance to Liljeholmen & Södermalm.',
    extractionSource: 'regex',
    isSample: true,
    createdAt: '2026-12-13T08:05:00Z',
  },
  {
    id: 'sample-residensportalen',
    title: 'Norrmalm-Vasastan, 2 rooms (57 m²)',
    customName: 'Vasastan 2-Room (Residensportalen)',
    address: 'Sigtunagatan, Norrmalm-Vasastan',
    lat: 59.3419202,
    lng: 18.0420386,
    url: 'https://www.residensportalen.com/object/stockholm/stockholm/norrmalm-vasastan/30903/',
    sourceSite: 'Residensportalen',
    listingMode: 'rent',
    suburbId: 'vasastan',
    municipality: 'Stockholm',
    safetyTier: 'high',
    locationSource: 'url-coords',
    closestTransitName: 'S:t Eriksplan',
    closestTransitLat: 59.3397,
    closestTransitLng: 18.0372,
    rentSek: 22500,
    sizeSqm: 57,
    rooms: 2,
    floor: '2',
    hasBalcony: true,
    furnished: 'furnished',
    moveInDate: '2027-02-01',
    propertyType: 'Apartment',
    contractType: 'Second-hand',
    status: 'New',
    notes: 'Courtyard balcony in 1902 building, 2 min to Vasaparken, 4 min to T-bana.',
    extractionSource: 'regex',
    isSample: true,
    createdAt: '2026-12-13T08:10:00Z',
  },
];

function parseNumber(raw) {
  if (!raw) return undefined;
  const cleaned = raw
    .trim()
    .replace(/[\s\u00A0\u202F]+/g, '')
    .replace(/[.,](?=\d{3}(?:\D|$))/g, '')
    .replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : undefined;
}

function extractLiveOverlay(text) {
  const patch = {};
  const amountPattern = '(\\d{1,3}(?:[\\s\\u00A0\\u202F,.]\\d{3})+|\\d{4,6})';
  const periodPattern = '(?:månad|mån|man|month|mo)\\b';

  const rentMatch =
    text.match(new RegExp(`${amountPattern}\\s*(?:kr|sek)\\s*\\/\\s*${periodPattern}`, 'i')) ??
    text.match(
      new RegExp(
        `(?<!service\\s?)(?:månadskostnad|månadshyra|hyra|monthly cost|monthly rent|rent)\\s*[:\\s]\\s*(?:sek|kr)?\\s*${amountPattern}\\s*(?:kr|sek)?`,
        'i'
      )
    );
  if (rentMatch?.[1]) {
    const val = parseNumber(rentMatch[1]);
    if (val && val >= 2500 && val <= 150000) patch.rentSek = Math.round(val);
  }

  const sizeMatch =
    text.match(/(?:storlek|boarea|size|area)[:\s]*(\d+(?:[.,]\d+)?)\s*(?:m²|m2\b|kvm\b|sqm\b)/i) ??
    text.match(/(\d+(?:[.,]\d+)?)\s*(?:m²|m2\b|kvm\b|sqm\b)/i) ??
    text.match(/(?:living area)[:\s]*(\d+(?:[.,]\d+)?)\b/i);
  if (sizeMatch?.[1]) {
    const val = Number(sizeMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val >= 8 && val <= 600) patch.sizeSqm = val;
  }

  const roomsMatch =
    text.match(/(?:^|\n)\s*(?:rum|number of rooms)[:\s]+(\d+(?:[.,]5)?)\b/im) ??
    text.match(/(\d+(?:[.,]5)?)\s*(?:rok|rum\b|rooms?\b)/i);
  if (roomsMatch?.[1]) {
    const val = Number(roomsMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val >= 1 && val <= 15) patch.rooms = val;
  }

  const mapMatch = text.match(/maps\?q=(-?\d{2}\.\d{3,}),\s*(-?\d{2}\.\d{3,})/i);
  if (mapMatch?.[1] && mapMatch?.[2]) {
    const lat = Number(mapMatch[1]);
    const lng = Number(mapMatch[2]);
    if (lat >= 58.9 && lat <= 59.7 && lng >= 17.3 && lng <= 18.7) {
      patch.lat = lat;
      patch.lng = lng;
    }
  }

  return patch;
}

async function fetchLiveSample(sample) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`https://r.jina.ai/${sample.url}`, {
      headers: { Accept: 'text/plain' },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { sample, mode: `cached fallback (HTTP ${res.status})` };
    }
    const text = await res.text();
    const lower = text.toLowerCase();
    if (
      ANTI_BOT_PATTERNS.some((p) => lower.includes(p)) ||
      NOT_FOUND_PATTERNS.some((p) => lower.includes(p)) ||
      text.trim().length < 120
    ) {
      return { sample, mode: 'cached fallback (blocked or unavailable)' };
    }
    const overlay = extractLiveOverlay(text);
    return {
      sample: { ...sample, ...overlay, updatedAt: new Date().toISOString() },
      mode: 'live refreshed',
    };
  } catch {
    return { sample, mode: 'cached fallback (offline/sandbox)' };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const results = await Promise.all(SEED_SAMPLES.map(fetchLiveSample));
  for (const r of results) {
    console.log(`[refresh-samples] ${r.sample.sourceSite}: ${r.mode}`);
  }

  const homes = results.map((r) => r.sample);
  const content = `import type { SavedHome } from '../types';

export const SAMPLE_HOMES: SavedHome[] = ${JSON.stringify(homes, null, 2)};
`;

  await fs.writeFile(OUTPUT_PATH, content, 'utf8');
}

main().catch((err) => {
  console.error('[refresh-samples] Failed:', err);
  process.exit(1);
});
