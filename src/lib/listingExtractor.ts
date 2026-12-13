import { METRO_STATIONS } from '../data/metro';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import { createChromeNanoSession, probeChromeGeminiNano } from './chromeAi';
import { haversineKm } from './commute';
import { findNeighborhoodForPoint } from './geo';
import { llmClient } from './llmClient';
import { foldDiacritics, SUBURB_ALIASES } from './searchNormalize';
import {
  detectListingSource,
  geocodeStockholmAddress,
  sanitizeHttpUrl,
} from './shortlist';
import type {
  ContractType,
  ExtractionMethod,
  FurnishingStatus,
  Language,
  LatLng,
  ListingMode,
  LocationSource,
  MetroStation,
  PropertyType,
  SafetyTier,
} from '../types';

export interface ExtractedListingData {
  title: string;
  address: string;
  url: string;
  sourceSite: string;
  listingMode: ListingMode;
  suburbId?: string;
  municipality?: string;
  safetyTier?: SafetyTier;
  closestTransitId?: string;
  closestTransitName?: string;
  closestTransitLat?: number;
  closestTransitLng?: number;
  lat?: number;
  lng?: number;
  rentSek?: number;
  askingPriceSek?: number;
  operatingCostSek?: number;
  sizeSqm?: number;
  rooms?: number;
  floor?: string;
  hasElevator?: boolean;
  hasBalcony?: boolean;
  hasParking?: boolean;
  parkingDetails?: string;
  furnished?: FurnishingStatus;
  energyClass?: string;
  petsAllowed?: boolean;
  propertyType: PropertyType;
  contractType: ContractType;
  moveInDate?: string;
  leaseDuration?: string;
  extractionSource: ExtractionMethod;
  locationSource: LocationSource;
  pageFetchBlocked?: boolean;
  pageNotFound?: boolean;
}

function isInStockholmBounds(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 58.9 &&
    lat <= 59.7 &&
    lng >= 17.3 &&
    lng <= 18.7
  );
}

function matchSuburbInText(text: string): string | undefined {
  const norm = foldDiacritics(text);
  if (!norm) return undefined;

  for (const hood of NEIGHBORHOODS) {
    const hoodNorm = foldDiacritics(hood.name);
    if (hoodNorm && norm.includes(hoodNorm)) {
      return hood.id;
    }
  }
  for (const { keyword, hoodId } of SUBURB_ALIASES) {
    if (norm.includes(foldDiacritics(keyword))) {
      return hoodId;
    }
  }
  return undefined;
}

function parseNumber(raw?: string): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .trim()
    .replace(/[\s\u00A0\u202F]+/g, '')
    .replace(/[.,](?=\d{3}(?:\D|$))/g, '')
    .replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : undefined;
}

const SORTED_STATIONS = [...METRO_STATIONS].sort((a, b) => b.name.length - a.name.length);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchStationInText(text: string): MetroStation | undefined {
  const norm = foldDiacritics(text);
  if (!norm) return undefined;
  for (const station of SORTED_STATIONS) {
    const stationNorm = foldDiacritics(station.name);
    if (stationNorm.length < 4) continue;
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(stationNorm)}(?:[^a-z0-9]|$)`);
    if (re.test(norm)) {
      return station;
    }
    const idNorm = foldDiacritics(station.id.replace(/-/g, ' '));
    if (idNorm !== stationNorm && idNorm.length >= 4) {
      const idRe = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(idNorm)}(?:[^a-z0-9]|$)`);
      if (idRe.test(norm)) {
        return station;
      }
    }
  }
  return undefined;
}

function findNearestMetroStation(point: LatLng): MetroStation | undefined {
  let best: MetroStation | undefined;
  let bestDist = Infinity;
  for (const station of METRO_STATIONS) {
    const d = haversineKm(point, station);
    if (d < bestDist) {
      bestDist = d;
      best = station;
    }
  }
  return best;
}

function extractUrlHints(rawUrl: string): {
  lat?: number;
  lng?: number;
  addressHint?: string;
  suburbId?: string;
  station?: MetroStation;
  rooms?: number;
  sizeSqm?: number;
  rentSek?: number;
  propertyType?: PropertyType;
} {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return {};
  try {
    const parsed = new URL(safe);
    const latParam = Number(parsed.searchParams.get('lat'));
    const lngParam = Number(parsed.searchParams.get('lng'));
    const hasCoords = isInStockholmBounds(latParam, lngParam);

    const placeParam =
      parsed.searchParams.get('place') ??
      parsed.searchParams.get('searchAreas') ??
      parsed.searchParams.get('address') ??
      '';
    const stationParam =
      parsed.searchParams.get('station') ??
      parsed.searchParams.get('transit') ??
      parsed.searchParams.get('nearestStation') ??
      '';
    const pathText = decodeURIComponent(parsed.pathname).replace(/[-_/]+/g, ' ');
    const combined = `${placeParam} ${stationParam} ${pathText}`.trim();
    const suburbId = matchSuburbInText(combined);
    const station = matchStationInText(combined);

    let addressHint = placeParam.trim();
    if (!addressHint) {
      const streetMatch = pathText.match(
        /\b([A-Za-zÅÄÖåäöéÉ-]{3,}(?:gatan|vägen|vagen|plan|torg|torget|allén|allen|gränd|grand|backen|stigen|kajen|strand)\s*\d*[a-z]?)\b/i
      );
      if (streetMatch?.[1]) {
        addressHint = streetMatch[1].trim();
      }
    }

    // Parse rooms, sizeSqm, rentSek, propertyType from URL slug/query
    const normPath = foldDiacritics(pathText);
    const roomsParam = Number(parsed.searchParams.get('rooms') ?? parsed.searchParams.get('minRooms'));
    const roomsSlug = normPath.match(/\b(\d+(?:[.,]\d+)?)\s*(?:rum|rok|rooms?|r)\b/);
    const rooms =
      Number.isFinite(roomsParam) && roomsParam > 0 && roomsParam <= 20
        ? roomsParam
        : roomsSlug?.[1]
          ? Number(roomsSlug[1].replace(',', '.'))
          : undefined;

    const sizeParam = Number(parsed.searchParams.get('size') ?? parsed.searchParams.get('sqm'));
    const sizeSlug = normPath.match(/\b(\d{1,4})\s*(?:kvm|m2|sqm)\b/);
    const sizeSqm =
      Number.isFinite(sizeParam) && sizeParam >= 8 && sizeParam <= 1000
        ? sizeParam
        : sizeSlug?.[1]
          ? Number(sizeSlug[1])
          : undefined;

    const rentParam = Number(
      parsed.searchParams.get('monthlyCost') ??
        parsed.searchParams.get('rent') ??
        parsed.searchParams.get('maxMonthlyCost') ??
        parsed.searchParams.get('minMonthlyCost')
    );
    const rentSek =
      Number.isFinite(rentParam) && rentParam >= 1000 && rentParam <= 150000
        ? Math.round(rentParam)
        : undefined;

    let propertyType: PropertyType | undefined;
    if (/\b(radhus|parhus|kedjehus|townhouse)\b/.test(normPath)) propertyType = 'Townhouse';
    else if (/\b(villa|hus|house)\b/.test(normPath)) propertyType = 'House';
    else if (/\b(inneboende|room)\b/.test(normPath)) propertyType = 'Room';
    else if (/\b(lagenhet|apartment|flat)\b/.test(normPath)) propertyType = 'Apartment';

    return {
      lat: hasCoords ? latParam : undefined,
      lng: hasCoords ? lngParam : undefined,
      addressHint: addressHint || undefined,
      suburbId,
      station,
      rooms: rooms && Number.isFinite(rooms) ? rooms : undefined,
      sizeSqm: sizeSqm && Number.isFinite(sizeSqm) ? sizeSqm : undefined,
      rentSek,
      propertyType,
    };
  } catch {
    return {};
  }
}

export function parseListingWithRegex(url: string, rawText = ''): ExtractedListingData {
  const safeUrl = sanitizeHttpUrl(url);
  const sourceSite = detectListingSource(safeUrl);
  const urlHints = extractUrlHints(safeUrl);
  const combined = `${rawText}\n${urlHints.addressHint ?? ''}`.trim();
  const norm = foldDiacritics(combined);

  const rentalSites = new Set([
    'Qasa',
    'Samtrygg',
    'Blocket Bostad',
    'Bostadsförmedlingen',
    'HomeQ',
    'Wåhlin Fastigheter',
    'Residensportalen',
    'Renthia',
  ]);
  const isRentalSite = rentalSites.has(sourceSite);
  const isBuy =
    !isRentalSite &&
    (sourceSite === 'Hemnet' ||
      /\b(utgangspris|bostadsratt|aganderatt|asking price|for sale|saljes)\b/.test(norm));
  const listingMode: ListingMode = isBuy ? 'buy' : 'rent';

  // Monthly rent / BRF avgift
  let rentSek: number | undefined;
  const amountPattern = '(\\d{1,3}(?:[\\s\\u00A0\\u202F,.]\\d{3})+|\\d{4,6})';
  const periodPattern = '(?:månad|mån|man|month|mo)\\b';

  // Priority 1: explicit monthly amount with currency ("18 745 kr/mån", "18,745 kr/mo", "SEK 24,951 / month")
  const explicitMonthlyMatch =
    combined.match(new RegExp(`${amountPattern}\\s*(?:kr|sek)\\s*\\/\\s*${periodPattern}`, 'i')) ??
    combined.match(
      new RegExp(
        `(?:kr|sek)\\s*${amountPattern}\\s*(?:\\/\\s*${periodPattern}|per\\s+month|monthly)`,
        'i'
      )
    );
  if (explicitMonthlyMatch?.[1]) {
    const val = parseNumber(explicitMonthlyMatch[1]);
    if (val && val >= 2500 && val <= 150000) rentSek = Math.round(val);
  }

  // Priority 2: explicit rent label (excluding serviceavgift / service fee)
  if (rentSek === undefined) {
    const labelMatch = combined.match(
      new RegExp(
        `(?<!service\\s?)(?:månadskostnad|månadshyra|kallhyra|varmhyra|hyra|monthly cost|monthly rent|rent)\\s*[:\\s]\\s*(?:sek|kr)?\\s*${amountPattern}\\s*(?:kr|sek)?`,
        'i'
      )
    );
    if (labelMatch?.[1]) {
      const val = parseNumber(labelMatch[1]);
      if (val && val >= 2500 && val <= 150000) rentSek = Math.round(val);
    }
  }

  // Priority 3: BRF avgift when buying
  if (rentSek === undefined && isBuy) {
    const feeMatch = combined.match(
      new RegExp(`(?<!service\\s?)(?:månadsavgift|avgift)\\s*[:\\s]\\s*${amountPattern}\\s*(?:kr|sek)?`, 'i')
    );
    if (feeMatch?.[1]) {
      const val = parseNumber(feeMatch[1]);
      if (val && val >= 1000 && val <= 50000) rentSek = Math.round(val);
    }
  }

  // Asking price (Hemnet / Buy)
  let askingPriceSek: number | undefined;
  const milMatch = combined.match(/(\d+(?:[.,]\d+)?)\s*(?:mkr|m\s*kr|miljoner|million)/i);
  if (milMatch?.[1]) {
    const val = Number(milMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0) askingPriceSek = Math.round(val * 1_000_000);
  } else {
    const priceMatch = combined.match(
      /(?:utgångspris|utgangspris|pris|asking price|price)[:\s]*(\d[\d\s\u00A0]{5,9})\s*(?:kr|sek)?/i
    );
    if (priceMatch?.[1]) {
      const val = parseNumber(priceMatch[1]);
      if (val && val >= 200_000) askingPriceSek = Math.round(val);
    }
  }

  // Operating cost
  let operatingCostSek: number | undefined;
  const opMatch = combined.match(
    /(?:driftskostnad|driftkostnad|operating cost)[:\s]*(\d[\d\s\u00A0]{2,6})\s*(?:kr|sek)?/i
  );
  if (opMatch?.[1]) {
    const val = parseNumber(opMatch[1]);
    if (val && val >= 100 && val <= 50000) operatingCostSek = Math.round(val);
  }

  // Size (m² / kvm / Living area)
  let sizeSqm: number | undefined;
  const sizeMatch =
    combined.match(/(?:storlek|boarea|size|area)[:\s]*(\d+(?:[.,]\d+)?)\s*(?:m²|m2\b|kvm\b|sqm\b)/i) ??
    combined.match(/(\d+(?:[.,]\d+)?)\s*(?:m²|m2\b|kvm\b|sqm\b)/i) ??
    combined.match(/(?:living area)[:\s]*(\d+(?:[.,]\d+)?)\b/i);
  if (sizeMatch?.[1]) {
    const val = Number(sizeMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val >= 8 && val <= 600) sizeSqm = val;
  }

  // Rooms (rok / rum / Rum 2 / Number of rooms 2)
  let rooms: number | undefined;
  const roomsMatch =
    combined.match(/(?:^|\n)\s*(?:rum|number of rooms)[:\s]+(\d+(?:[.,]5)?)\b/im) ??
    combined.match(/(\d+(?:[.,]5)?)\s*(?:rok|rum\b|rooms?\b)/i) ??
    combined.match(/\b([1-9]):a\b/i);
  if (roomsMatch?.[1]) {
    const val = Number(roomsMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val >= 1 && val <= 15) rooms = val;
  }

  // Floor
  let floor: string | undefined;
  const floorMatch =
    combined.match(/(?:våning|vaning|floor)[:\s]*(\d+(?:\s*\/\s*\d+)?|bv|nb|bottenvåning|ground)/i) ??
    combined.match(/\b(\d+)\s*tr\b/i);
  if (floorMatch?.[1]) {
    floor = floorMatch[1].trim();
  }

  // Boolean / Spec attributes
  const hasElevator = /\b(hiss|elevator|lift)\b/.test(norm)
    ? !/\b(ej hiss|utan hiss|no elevator|no lift)\b/.test(norm)
    : undefined;
  const hasBalcony = /\b(balkong|uteplats|terrass|balcony|terrace|patio)\b/.test(norm)
    ? !/\b(ej balkong|utan balkong|no balcony)\b/.test(norm)
    : undefined;

  let hasParking: boolean | undefined;
  let parkingDetails: string | undefined;
  const parkMatch = combined.match(
    /\b(parkeringsplats|parkering|p-plats|garageplats|garage|carport|boendeparkering|laddbox|parking(?:\s+(?:space|spot|slot|garage))?|ev\s+charger)\b[^\n.;]*/i
  );
  if (parkMatch) {
    const snippet = parkMatch[0].trim();
    const negated = /\b(ej parkering|ingen parkering|no parking)\b/i.test(foldDiacritics(snippet));
    hasParking = !negated;
    if (!negated) {
      parkingDetails = snippet.slice(0, 64);
    }
  }

  let furnished: FurnishingStatus | undefined;
  if (/\b(omoblerad|omoblerat|unfurnished)\b/.test(norm)) {
    furnished = 'unfurnished';
  } else if (/\b(delvis moblerad|partly furnished|partially furnished)\b/.test(norm)) {
    furnished = 'partly';
  } else if (/\b(moblerad|moblerat|furnished)\b/.test(norm)) {
    furnished = 'furnished';
  }

  let energyClass: string | undefined;
  const energyMatch = combined.match(/(?:energiklass|energy class)[:\s]*([A-G])\b/i);
  if (energyMatch?.[1]) {
    energyClass = energyMatch[1].toUpperCase();
  }

  const petsAllowed = /\b(husdjur|djur tillatet|pets allowed|pet friendly)\b/.test(norm)
    ? !/\b(ej husdjur|inga husdjur|no pets)\b/.test(norm)
    : undefined;

  // Property & Contract types
  let propertyType: PropertyType = 'Apartment';
  if (/\b(radhus|parhus|kedjehus|townhouse|row house)\b/.test(norm)) {
    propertyType = 'Townhouse';
  } else if (/\b(villa|friliggande hus|house|detached)\b/.test(norm)) {
    propertyType = 'House';
  } else if (/\b(inneboende|rum i|shared room|room for rent)\b/.test(norm)) {
    propertyType = 'Room';
  }

  let contractType: ContractType = isBuy ? 'Owned' : 'Unknown';
  if (/\b(forstahand|first-hand|first hand)\b/.test(norm)) {
    contractType = 'First-hand';
  } else if (/\b(andrahand|second-hand|second hand|sublet)\b/.test(norm)) {
    contractType = 'Second-hand';
  } else if (/\b(bostadsratt|aganderatt|owned)\b/.test(norm)) {
    contractType = 'Owned';
  }

  // Move-in date & duration
  let moveInDate: string | undefined;
  const isoDateMatch = combined.match(
    /(?:inflyttning|inflytt|tillträde|move-in|available between|rental period|available)[:\s]*(\d{4}-\d{2}-\d{2})/i
  );
  const svMonthMatch = combined.match(
    /(?:från|inflyttning|inflytt|tillträde)[:\s]*(\d{1,2}\s+[a-zåäö]{3,10}\.?\s+\d{4})/i
  );
  if (isoDateMatch?.[1]) {
    moveInDate = isoDateMatch[1];
  } else if (svMonthMatch?.[1]) {
    moveInDate = svMonthMatch[1].trim();
  } else if (/\b(omgaende|snarast|immediate|immediately|asap)\b/.test(norm)) {
    moveInDate = 'Immediate';
  }

  let leaseDuration: string | undefined;
  const durMatch = combined.match(
    /(?:tillsvidare|until further notice|\d+\s*(?:månader|manader|months|år|year|years))/i
  );
  if (durMatch?.[0]) {
    leaseDuration = durMatch[0].trim();
  }

  // Embedded coordinates from page text (e.g. Google Maps links in Samtrygg)
  let embeddedLat = urlHints.lat;
  let embeddedLng = urlHints.lng;
  if ((embeddedLat === undefined || embeddedLng === undefined) && rawText) {
    const mapCoordMatch =
      rawText.match(/maps\?q=(-?\d{2}\.\d{3,}),\s*(-?\d{2}\.\d{3,})/i) ??
      rawText.match(/@(-?\d{2}\.\d{3,}),\s*(-?\d{2}\.\d{3,})/);
    if (mapCoordMatch?.[1] && mapCoordMatch?.[2]) {
      const candLat = Number(mapCoordMatch[1]);
      const candLng = Number(mapCoordMatch[2]);
      if (isInStockholmBounds(candLat, candLng)) {
        embeddedLat = candLat;
        embeddedLng = candLng;
      }
    }
  }

  // Address & Suburb
  let address = '';
  if (rawText) {
    const fullStreetLine = rawText.match(
      /\b([A-ZÅÄÖ][a-zåäöé-]+(?:gatan|vägen|vagen|plan|torg|torget|allén|allen|gränd|grand|backen|stigen|kajen|strand)\s+\d{1,3}[A-Za-z]?(?:,\s*\d{3}\s?\d{2}\s+[A-ZÅÄÖ][a-zåäö]+)?)/
    );
    if (fullStreetLine?.[1]) {
      address = fullStreetLine[1].trim();
    } else {
      const labeledAddress = rawText.match(/(?:^|\n)\s*(?:address|adress)[:\s]+([A-ZÅÄÖ][^\n,]{2,60})/im);
      if (labeledAddress?.[1]) {
        address = labeledAddress[1].trim();
      }
    }
  }
  if (!address) {
    address = urlHints.addressHint ?? '';
  }
  const suburbId = matchSuburbInText(`${rawText} ${address}`) ?? urlHints.suburbId;
  const matchedHood = suburbId ? NEIGHBORHOODS.find((h) => h.id === suburbId) : undefined;
  if (!address && matchedHood) {
    address = matchedHood.name;
  }

  // Title (skip Jina wrapper metadata lines and strip markdown heading '# ')
  const firstLine = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/^#+\s*/, '').trim())
    .find(
      (l) =>
        l.length >= 4 &&
        l.length <= 90 &&
        !l.startsWith('http') &&
        !/^(Title|URL Source|Markdown Content|Warning|Published Time):/i.test(l)
    );
  const matchedStation =
    urlHints.station ?? matchStationInText(`${rawText} ${address}`);
  const title =
    firstLine ??
    (address && sourceSite !== 'Manual'
      ? `${address} (${sourceSite})`
      : matchedHood
        ? `${matchedHood.name} listing`
        : matchedStation && sourceSite !== 'Manual'
          ? `${matchedStation.name} (${sourceSite})`
          : matchedStation
            ? `${matchedStation.name} listing`
            : '');

  return {
    title,
    address,
    url: safeUrl,
    sourceSite,
    listingMode,
    suburbId: matchedHood?.id,
    municipality: matchedHood?.municipality,
    safetyTier: matchedHood?.safetyTier,
    closestTransitId: matchedStation?.id,
    closestTransitName: matchedStation?.name,
    closestTransitLat: matchedStation?.lat,
    closestTransitLng: matchedStation?.lng,
    lat: embeddedLat,
    lng: embeddedLng,
    rentSek: rentSek ?? urlHints.rentSek,
    askingPriceSek,
    operatingCostSek,
    sizeSqm: sizeSqm ?? urlHints.sizeSqm,
    rooms: rooms ?? urlHints.rooms,
    floor,
    hasElevator,
    hasBalcony,
    hasParking,
    parkingDetails,
    furnished,
    energyClass,
    petsAllowed,
    propertyType: urlHints.propertyType ?? propertyType,
    contractType,
    moveInDate,
    leaseDuration,
    extractionSource: 'regex',
    locationSource: embeddedLat !== undefined ? 'url-coords' : 'none',
  };
}

function buildAiExtractionPrompt(url: string, rawText: string): string {
  return `Extract Stockholm property listing details into JSON ONLY (no markdown, no explanation).
Use these exact keys when present (omit unknown keys):
{"title":string,"address":string,"suburb":string,"listingMode":"rent"|"buy","rentSek":number,"askingPriceSek":number,"operatingCostSek":number,"sizeSqm":number,"rooms":number,"floor":string,"hasElevator":boolean,"hasBalcony":boolean,"hasParking":boolean,"parkingDetails":string,"furnished":"furnished"|"partly"|"unfurnished","energyClass":string,"petsAllowed":boolean,"propertyType":"Apartment"|"House"|"Townhouse"|"Room","contractType":"First-hand"|"Second-hand"|"Owned"|"Unknown","moveInDate":string,"leaseDuration":string}

URL: ${url || 'none'}
Text:
${rawText.slice(0, 1800)}`;
}

function parseAiJsonSnippet(raw: string): Record<string, unknown> | null {
  try {
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    const parsed = JSON.parse(raw.slice(start, end + 1));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function mergeAiFields(
  base: ExtractedListingData,
  ai: Record<string, unknown>,
  method: ExtractionMethod
): ExtractedListingData {
  const next: ExtractedListingData = { ...base, extractionSource: method };
  if (typeof ai.title === 'string' && ai.title.trim().length >= 3) next.title = ai.title.trim();
  if (typeof ai.address === 'string' && ai.address.trim().length >= 3) {
    next.address = ai.address.trim();
  }
  if (typeof ai.suburb === 'string') {
    const matched = matchSuburbInText(ai.suburb);
    if (matched) next.suburbId = matched;
  }
  if (ai.listingMode === 'rent' || ai.listingMode === 'buy') next.listingMode = ai.listingMode;
  if (
    next.rentSek === undefined &&
    typeof ai.rentSek === 'number' &&
    ai.rentSek >= 2500 &&
    ai.rentSek <= 150000
  ) {
    next.rentSek = Math.round(ai.rentSek);
  }
  if (typeof ai.askingPriceSek === 'number' && ai.askingPriceSek > 0) {
    next.askingPriceSek = Math.round(ai.askingPriceSek);
  }
  if (typeof ai.operatingCostSek === 'number' && ai.operatingCostSek > 0) {
    next.operatingCostSek = Math.round(ai.operatingCostSek);
  }
  if (typeof ai.sizeSqm === 'number' && ai.sizeSqm > 0) next.sizeSqm = ai.sizeSqm;
  if (typeof ai.rooms === 'number' && ai.rooms > 0) next.rooms = ai.rooms;
  if (typeof ai.floor === 'string' && ai.floor.trim()) next.floor = ai.floor.trim();
  if (typeof ai.hasElevator === 'boolean') next.hasElevator = ai.hasElevator;
  if (typeof ai.hasBalcony === 'boolean') next.hasBalcony = ai.hasBalcony;
  if (typeof ai.hasParking === 'boolean') next.hasParking = ai.hasParking;
  if (typeof ai.parkingDetails === 'string' && ai.parkingDetails.trim()) {
    next.parkingDetails = ai.parkingDetails.trim();
  }
  if (
    ai.furnished === 'furnished' ||
    ai.furnished === 'partly' ||
    ai.furnished === 'unfurnished'
  ) {
    next.furnished = ai.furnished;
  }
  if (typeof ai.energyClass === 'string' && /^[A-G]$/i.test(ai.energyClass.trim())) {
    next.energyClass = ai.energyClass.trim().toUpperCase();
  }
  if (typeof ai.petsAllowed === 'boolean') next.petsAllowed = ai.petsAllowed;
  if (
    ai.propertyType === 'Apartment' ||
    ai.propertyType === 'House' ||
    ai.propertyType === 'Townhouse' ||
    ai.propertyType === 'Room'
  ) {
    next.propertyType = ai.propertyType;
  }
  if (
    ai.contractType === 'First-hand' ||
    ai.contractType === 'Second-hand' ||
    ai.contractType === 'Owned' ||
    ai.contractType === 'Unknown'
  ) {
    next.contractType = ai.contractType;
  }
  if (typeof ai.moveInDate === 'string' && ai.moveInDate.trim()) {
    next.moveInDate = ai.moveInDate.trim();
  }
  if (typeof ai.leaseDuration === 'string' && ai.leaseDuration.trim()) {
    next.leaseDuration = ai.leaseDuration.trim();
  }
  return next;
}

/**
 * Returns true if at least one core property detail or coordinate was extracted.
 */
export function hasExtractedFeatures(data: ExtractedListingData): boolean {
  return Boolean(
    data.title.trim() ||
      data.address.trim() ||
      data.suburbId ||
      data.closestTransitName ||
      data.rentSek !== undefined ||
      data.askingPriceSek !== undefined ||
      data.sizeSqm !== undefined ||
      data.rooms !== undefined ||
      (data.lat !== undefined && data.lng !== undefined)
  );
}

const ANTI_BOT_PATTERNS = [
  'vercel security checkpoint',
  '429: too many requests',
  'just a moment...',
  'attention required',
  'access denied',
  'verify you are human',
  'enable javascript and cookies to continue',
];

const NOT_FOUND_PATTERNS = [
  'error 404',
  'error 410',
  '404: not found',
  '410: gone',
  '404 not found',
  'no longer available',
  'listing not found',
  'page not found',
  'annonsen finns inte',
  'bostaden är uthyrd',
  'bostaden ar uthyrd',
  'hittades inte',
  'annonsen är borttagen',
  'annonsen har tagits bort',
];

/**
 * Fetches public listing text via r.jina.ai. Never throws; flags anti-bot checkpoints and 404/removed pages honestly.
 */
export async function fetchListingPageText(
  url: string,
  fetchFn: typeof fetch = fetch
): Promise<{ text: string; blocked: boolean; notFound: boolean }> {
  const safe = sanitizeHttpUrl(url);
  if (!safe) return { text: '', blocked: false, notFound: false };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetchFn(`https://r.jina.ai/${safe}`, {
      headers: { Accept: 'text/plain' },
      signal: controller.signal,
    });
    if (!res || !res.ok) {
      const notFound = res?.status === 404 || res?.status === 410;
      return {
        text: '',
        blocked: res?.status === 403 || res?.status === 429,
        notFound,
      };
    }
    const text = await res.text();
    const lower = text.toLowerCase();
    if (NOT_FOUND_PATTERNS.some((pat) => lower.includes(pat))) {
      return { text: '', blocked: false, notFound: true };
    }
    const isBlocked =
      ANTI_BOT_PATTERNS.some((pat) => lower.includes(pat)) || text.trim().length < 120;
    if (isBlocked) {
      return { text: '', blocked: true, notFound: false };
    }
    return { text, blocked: false, notFound: false };
  } catch {
    return { text: '', blocked: false, notFound: false };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 3-tier bilingual property extractor (Gemini Nano -> cached HF local model -> Regex)
 * with 4-step Stockholm map location cascade. Never throws; degrades gracefully on failure.
 */
export async function extractPropertyListing(input: {
  url: string;
  rawText?: string;
  lang?: Language;
  fetchFn?: typeof fetch;
}): Promise<ExtractedListingData> {
  const safeUrl = sanitizeHttpUrl(input.url);
  const fallbackSource = safeUrl ? detectListingSource(safeUrl) : 'Manual';

  try {
    let effectiveText = typeof input.rawText === 'string' ? input.rawText : '';
    let pageFetchBlocked = false;
    let pageNotFound = false;

    if (!effectiveText.trim() && safeUrl) {
      const fetched = await fetchListingPageText(safeUrl, input.fetchFn);
      effectiveText = fetched.text;
      pageFetchBlocked = fetched.blocked;
      pageNotFound = fetched.notFound;
    }

    let data = parseListingWithRegex(input.url ?? '', effectiveText);
    if (pageFetchBlocked) {
      data.pageFetchBlocked = true;
    }
    if (pageNotFound) {
      data.pageNotFound = true;
    }

    // Only invoke local AI (Gemini Nano / cached HF) when we have real page text to read
    if (effectiveText.trim().length >= 80) {
      const prompt = buildAiExtractionPrompt(data.url, effectiveText);

      // Tier 1: Chrome Built-in Gemini Nano (load silently if available)
      let aiParsed: Record<string, unknown> | null = null;
      let aiMethod: ExtractionMethod | null = null;

      try {
        const nanoAvail = await probeChromeGeminiNano();
        if (nanoAvail === 'available' || nanoAvail === 'downloadable') {
          const session = await createChromeNanoSession({ lang: input.lang ?? 'en' });
          if (session) {
            try {
              const reply = await Promise.race([
                session.prompt(prompt),
                new Promise<string>((_, reject) =>
                  setTimeout(() => reject(new Error('Gemini Nano timeout')), 7000)
                ),
              ]);
              aiParsed = parseAiJsonSnippet(reply);
              if (aiParsed) aiMethod = 'gemini-nano';
            } finally {
              session.destroy?.();
            }
          }
        }
      } catch {
        // Fall through to Tier 2 / Tier 3
      }

      // Tier 2: Cached local HuggingFace model (only if already cached on device)
      if (!aiParsed && llmClient.getState().isDownloaded) {
        try {
          if (!llmClient.getState().isEnabled) {
            await llmClient.enableAndLoad();
          }
          if (llmClient.getState().isEnabled) {
            const reply = await Promise.race([
              llmClient.generate(prompt, '', () => {}),
              new Promise<string>((_, reject) =>
                setTimeout(() => reject(new Error('HF local timeout')), 10000)
              ),
            ]);
            aiParsed = parseAiJsonSnippet(reply);
            if (aiParsed) aiMethod = 'hf-local';
          }
        } catch {
          // Fall through to Tier 3 regex
        }
      }

      if (aiParsed && aiMethod) {
        data = mergeAiFields(data, aiParsed, aiMethod);
      }
    }

    // 4-step Stockholm location cascade (1st pref: exact pin; 2nd pref: closest transit from URL; 3rd: suburb center)
    if (data.lat !== undefined && data.lng !== undefined) {
      data.locationSource = 'url-coords';
    } else if (data.address.trim().length >= 3) {
      const matchedSuburb = data.suburbId
        ? NEIGHBORHOODS.find((h) => h.id === data.suburbId)?.name
        : undefined;
      const query =
        matchedSuburb && !foldDiacritics(data.address).includes(foldDiacritics(matchedSuburb))
          ? `${data.address}, ${matchedSuburb}`
          : data.address;
      try {
        const geo = await geocodeStockholmAddress(query, input.fetchFn);
        if (geo && isInStockholmBounds(geo.lat, geo.lng)) {
          data.lat = geo.lat;
          data.lng = geo.lng;
          data.locationSource = 'geocoded';
        }
      } catch {
        // Degrade cleanly to transit-station, suburb-center, or 'none'
      }
    }

    if (
      (data.lat === undefined || data.lng === undefined) &&
      data.closestTransitLat !== undefined &&
      data.closestTransitLng !== undefined
    ) {
      data.lat = data.closestTransitLat;
      data.lng = data.closestTransitLng;
      data.locationSource = 'transit-station';
    }

    if ((data.lat === undefined || data.lng === undefined) && data.suburbId) {
      const hood = NEIGHBORHOODS.find((h) => h.id === data.suburbId);
      if (hood) {
        data.lat = hood.center.lat;
        data.lng = hood.center.lng;
        data.locationSource = 'suburb-center';
      }
    }

    if (data.lat !== undefined && data.lng !== undefined) {
      const locatedHood = findNeighborhoodForPoint({ lat: data.lat, lng: data.lng });
      if (locatedHood) {
        data.suburbId = locatedHood.id;
        data.municipality = locatedHood.municipality;
        data.safetyTier = locatedHood.safetyTier;
      }
      if (!data.closestTransitName) {
        const nearestStation = findNearestMetroStation({ lat: data.lat, lng: data.lng });
        if (nearestStation) {
          data.closestTransitId = nearestStation.id;
          data.closestTransitName = nearestStation.name;
          data.closestTransitLat = nearestStation.lat;
          data.closestTransitLng = nearestStation.lng;
        }
      }
    }

    if (!hasExtractedFeatures(data)) {
      data.extractionSource = 'manual';
    }

    return data;
  } catch {
    return {
      title: '',
      address: '',
      url: safeUrl,
      sourceSite: fallbackSource,
      listingMode: 'rent',
      propertyType: 'Apartment',
      contractType: 'Unknown',
      extractionSource: 'manual',
      locationSource: 'none',
    };
  }
}
