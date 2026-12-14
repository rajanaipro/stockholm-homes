import { ALL_POI_CATEGORIES } from '../lib/dataCache';
import { getPoiCategoryLabel } from '../lib/overpass';
import type { Language, LiveStockholmWeather, PoiCategory, PoiItem } from '../types';
import { getFacadePatternId } from './facadeTextures';
import type {
  FeaturedFlybyPoi,
  FeaturedPoiSlot,
  SeasonMode,
  Suburb3DBuilding,
  Suburb3DBundle,
  Suburb3DStop,
} from './flybyTypes';

// Warm Stockholm inner-city facade palette (ochre, terracotta, cream, brick, stone)
const STOCKHOLM_FACADE_PALETTE = [
  '#D8A86E',
  '#C97F5E',
  '#E5DAC5',
  '#BA6D54',
  '#DFC37E',
  '#C8C1B6',
  '#D39B68',
  '#DCD3C2',
];

const STOCKHOLM_ROOF_PALETTE = [
  '#5B3C32',
  '#454C52',
  '#7D4436',
  '#3E5E55',
  '#6A5F57',
];

export interface Season3DPalette {
  skyColor: string;
  horizonColor: string;
  fogColor: string;
  fogBlend: number;
  sunColor: string;
  sunIntensity: number;
  treeCrownColors: [string, string, string];
  treeTrunkColor: string;
  waterTint: string;
}

const SEASON_PALETTES: Record<SeasonMode, Season3DPalette> = {
  spring: {
    skyColor: '#6EB1E3',
    horizonColor: '#DDEEF9',
    fogColor: '#DCEBF5',
    fogBlend: 0.45,
    sunColor: '#FFF5E0',
    sunIntensity: 1.05,
    treeCrownColors: ['#5E9E47', '#74B254', '#86C166'],
    treeTrunkColor: '#5B4333',
    waterTint: '#255F85',
  },
  summer: {
    skyColor: '#4A96D8',
    horizonColor: '#CFE8F7',
    fogColor: '#D6E8F4',
    fogBlend: 0.4,
    sunColor: '#FFF9E8',
    sunIntensity: 1.2,
    treeCrownColors: ['#367438', '#468844', '#589C52'],
    treeTrunkColor: '#4E3829',
    waterTint: '#1E577C',
  },
  autumn: {
    skyColor: '#759BBF',
    horizonColor: '#E3D5C2',
    fogColor: '#DDD2C5',
    fogBlend: 0.5,
    sunColor: '#FFE1B0',
    sunIntensity: 0.95,
    treeCrownColors: ['#C57B2E', '#B34D2E', '#D4A13B'],
    treeTrunkColor: '#4A3629',
    waterTint: '#2A4E66',
  },
  winter: {
    skyColor: '#8CA4BD',
    horizonColor: '#E3E9F0',
    fogColor: '#DFE6EE',
    fogBlend: 0.65,
    sunColor: '#F3F6FF',
    sunIntensity: 0.8,
    treeCrownColors: ['#4E6659', '#677B72', '#9DB0AE'],
    treeTrunkColor: '#423630',
    waterTint: '#233F56',
  },
};

export function getSeason3DPalette(season: SeasonMode): Season3DPalette {
  return SEASON_PALETTES[season];
}

export function inferSeasonFromWeather(weather: LiveStockholmWeather | null): SeasonMode {
  if (!weather) return 'summer';
  if (weather.temperatureC <= 2) return 'winter';
  if (weather.temperatureC <= 11) return 'spring';
  if (weather.temperatureC <= 17) return 'autumn';
  return 'summer';
}

export function getStockholmFacadeColor(building: Suburb3DBuilding, index: number): string {
  if (building.fc && /^#[0-9A-F]{6}$/i.test(building.fc)) {
    return building.fc;
  }
  if (building.b === 'church' || building.b === 'cathedral') {
    return '#D9CEBA';
  }
  const hash = Math.abs(
    building.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), index + 7)
  );
  return STOCKHOLM_FACADE_PALETTE[hash % STOCKHOLM_FACADE_PALETTE.length];
}

export function getStockholmRoofColor(building: Suburb3DBuilding, season: SeasonMode): string {
  let base: string;
  if (building.rc && /^#[0-9A-F]{6}$/i.test(building.rc)) {
    base = building.rc;
  } else if (building.b === 'church' || building.b === 'cathedral') {
    base = '#3B6F63'; // Historic Stockholm copper patina
  } else {
    const hash = Math.abs(
      building.id.split('').reduce((acc, ch) => acc * 17 + ch.charCodeAt(0), 13)
    );
    base = STOCKHOLM_ROOF_PALETTE[hash % STOCKHOLM_ROOF_PALETTE.length];
  }

  if (season === 'winter') {
    return blendHexColors(base, '#E9EFF5', 0.42);
  }
  return base;
}

export function blendHexColors(hexA: string, hexB: string, ratio: number): string {
  const clamp = Math.max(0, Math.min(1, ratio));
  const parse = (hex: string) => {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const r = Math.round(r1 + (r2 - r1) * clamp)
    .toString(16)
    .padStart(2, '0');
  const g = Math.round(g1 + (g2 - g1) * clamp)
    .toString(16)
    .padStart(2, '0');
  const b = Math.round(b1 + (b2 - b1) * clamp)
    .toString(16)
    .padStart(2, '0');
  return `#${r}${g}${b}`.toUpperCase();
}

export function parsePoiCategoriesParam(raw: string | null): PoiCategory[] {
  if (!raw) return [];
  const validSet = new Set<string>(ALL_POI_CATEGORIES);
  const out: PoiCategory[] = [];
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (trimmed && validSet.has(trimmed) && !out.includes(trimmed as PoiCategory)) {
      out.push(trimmed as PoiCategory);
    }
  }
  return out;
}

export function filterPoisForBounds(
  pois: PoiItem[],
  bbox: [number, number, number, number],
  activeCategories: PoiCategory[],
  paddingDeg = 0.004
): PoiItem[] {
  if (activeCategories.length === 0) return [];
  const activeSet = new Set<PoiCategory>(activeCategories);
  const [west, south, east, north] = bbox;
  return pois.filter(
    (p) =>
      activeSet.has(p.category) &&
      p.lng >= west - paddingDeg &&
      p.lng <= east + paddingDeg &&
      p.lat >= south - paddingDeg &&
      p.lat <= north + paddingDeg
  );
}

export function buildGoogleEarth3dUrl(lat: number, lng: number): string {
  return `https://earth.google.com/web/@${lat.toFixed(5)},${lng.toFixed(5)},110a,1350d,35y,25h,60t,0r`;
}

export function getBuildingEaveHeight(building: Suburb3DBuilding): number {
  const hasPitchedRoof =
    building.rs &&
    building.rs !== 'flat' &&
    building.rs !== 'skillion' &&
    building.h >= 6;
  if (!hasPitchedRoof) return building.h;
  const roofH = building.rh ?? Math.min(5.5, Math.max(2.2, building.h * 0.18));
  return Math.max(3, Number((building.h - roofH).toFixed(2)));
}

export function buildBuildingsGeoJson(
  bundle: Suburb3DBundle,
  season: SeasonMode
): GeoJSON.FeatureCollection<GeoJSON.Polygon> {
  return {
    type: 'FeatureCollection',
    features: bundle.buildings.map((b, idx) => ({
      type: 'Feature',
      id: idx + 1,
      properties: {
        id: b.id,
        eaveHeight: getBuildingEaveHeight(b),
        baseHeight: b.mh ?? 0,
        facadeColor: getStockholmFacadeColor(b, idx),
        facadePattern: getFacadePatternId(b, idx),
        roofColor: getStockholmRoofColor(b, season),
        name: b.name ?? '',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [b.c],
      },
    })),
  };
}

export function haversineMeters(
  a: [number, number],
  b: [number, number]
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function computeZoomScaledMoveSpeed(
  zoom: number,
  speedMultiplier = 1
): number {
  const baseMps = 55 * Math.pow(2, 17 - zoom);
  return Math.max(12, Math.min(320, baseMps)) * speedMultiplier;
}

export function computeBearingMoveDelta(
  center: [number, number],
  bearingDeg: number,
  forwardInput: number,
  rightInput: number,
  distanceMeters: number
): [number, number] {
  const inputLen = Math.hypot(forwardInput, rightInput);
  if (inputLen === 0 || distanceMeters === 0) return center;
  const f = inputLen > 1 ? forwardInput / inputLen : forwardInput;
  const r = inputLen > 1 ? rightInput / inputLen : rightInput;

  const bearingRad = (bearingDeg * Math.PI) / 180;
  const eastMeters =
    (f * Math.sin(bearingRad) + r * Math.cos(bearingRad)) * distanceMeters;
  const northMeters =
    (f * Math.cos(bearingRad) - r * Math.sin(bearingRad)) * distanceMeters;

  const latRad = (center[1] * Math.PI) / 180;
  const dLat = northMeters / 111320;
  const dLng = eastMeters / (111320 * Math.max(0.2, Math.cos(latRad)));
  return [center[0] + dLng, center[1] + dLat];
}

export function computePoiProximityStyle(distanceMeters: number): {
  scale: number;
  opacity: number;
  labelOpacity: number;
} {
  if (distanceMeters <= 240) {
    return { scale: 1.05, opacity: 1, labelOpacity: 1 };
  }
  if (distanceMeters >= 720) {
    return { scale: 0.65, opacity: 0, labelOpacity: 0 };
  }
  const t = (distanceMeters - 240) / (720 - 240);
  const scale = Number((1.05 - t * (1.05 - 0.72)).toFixed(3));
  const opacity = Number((1 - t * 0.75).toFixed(3));
  const labelOpacity = distanceMeters >= 580 ? 0 : Number((1 - (distanceMeters - 240) / (580 - 240)).toFixed(3));
  return {
    scale,
    opacity,
    labelOpacity,
  };
}

const FEATURED_SLOT_LABELS: Record<FeaturedPoiSlot, { en: string; sv: string }> = {
  grocery: { en: 'Grocery Store', sv: 'Matbutik' },
  gym: { en: 'Gym & Fitness', sv: 'Gym & träning' },
  salon: { en: 'Hair & Beauty Salon', sv: 'Frisör & salong' },
  train_station: { en: 'Train & Metro Station', sv: 'Tåg- & tunnelbanestation' },
  park: { en: 'Park & Green Space', sv: 'Park & grönområde' },
  museum: { en: 'Museum & Heritage', sv: 'Museum & kulturarv' },
  culture: { en: 'Culture & Arts', sv: 'Kultur & bibliotek' },
};

export function getFeaturedSlotLabel(slot: FeaturedPoiSlot, lang: Language): string {
  return FEATURED_SLOT_LABELS[slot][lang] ?? FEATURED_SLOT_LABELS[slot].en;
}

export function buildFlybyStopsWithPois(
  baseStops: Suburb3DStop[],
  visiblePois: PoiItem[],
  lang: Language = 'en',
  featuredPois: FeaturedFlybyPoi[] = []
): Suburb3DStop[] {
  if (baseStops.length === 0) return baseStops;
  if (featuredPois.length === 0 && visiblePois.length === 0) return baseStops;

  // Always include all featured tour highlights (up to 7 slots)
  const chosenFeatured = [...featuredPois];

  // Pick up to 4 additional spatially distributed POIs from Layers (>= 220m apart, non-duplicate)
  const chosenVisible: PoiItem[] = [];
  for (const poi of visiblePois) {
    if (chosenVisible.length >= 4) break;
    const dupFeatured = chosenFeatured.some(
      (f) => f.id === poi.id || haversineMeters([f.lng, f.lat], [poi.lng, poi.lat]) < 35
    );
    if (dupFeatured) continue;
    const tooClose = chosenVisible.some(
      (c) => haversineMeters([c.lng, c.lat], [poi.lng, poi.lat]) < 220
    );
    if (!tooClose) chosenVisible.push(poi);
  }

  if (chosenFeatured.length === 0 && chosenVisible.length === 0) return baseStops;

  // Map each chosen item to its nearest base stop so we interleave geographically
  const buckets: Array<Array<{ stop: Suburb3DStop; distFromBase: number }>> = baseStops.map(
    () => []
  );

  const assignToBucket = (item: PoiItem, isFeatured: boolean, idx: number) => {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let sIdx = 0; sIdx < baseStops.length; sIdx++) {
      const d = haversineMeters(baseStops[sIdx].center, [item.lng, item.lat]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = sIdx;
      }
    }
    const catEn = getPoiCategoryLabel(item.category, 'en');
    const catSv = getPoiCategoryLabel(item.category, 'sv');
    const hoursPart = item.openingHours ? ` · ${item.openingHours}` : '';
    const refBearing = baseStops[bestIdx].bearing;

    if (isFeatured) {
      const feat = item as FeaturedFlybyPoi;
      const nearbyEn = feat.insideSuburb === false ? ' · Nearby area' : '';
      const nearbySv = feat.insideSuburb === false ? ' · Närliggande område' : '';
      buckets[bestIdx].push({
        distFromBase: bestDist,
        stop: {
          id: `poi-${feat.slot}-${feat.id}`,
          titleEn: feat.name,
          titleSv: feat.name,
          captionEn: `${getFeaturedSlotLabel(feat.slot, 'en')} · ${catEn}${nearbyEn}${hoursPart}`,
          captionSv: `${getFeaturedSlotLabel(feat.slot, 'sv')} · ${catSv}${nearbySv}${hoursPart}`,
          center: [feat.lng, feat.lat],
          zoom: 17.35,
          pitch: 73,
          bearing: (refBearing + 18 * (idx + 1)) % 360,
          durationMs: 8500,
          orbitDeltaBearing: 18,
        },
      });
    } else {
      buckets[bestIdx].push({
        distFromBase: bestDist,
        stop: {
          id: `poi-${item.id}`,
          titleEn: item.name,
          titleSv: item.name,
          captionEn: `${catEn}${hoursPart}`,
          captionSv: `${catSv}${hoursPart}`,
          center: [item.lng, item.lat],
          zoom: 17.4,
          pitch: 73,
          bearing: (refBearing + 30 * (idx + 1)) % 360,
          durationMs: 12000,
          orbitDeltaBearing: 22,
        },
      });
    }
  };

  chosenFeatured.forEach((f, i) => assignToBucket(f, true, i));
  chosenVisible.forEach((p, i) => assignToBucket(p, false, i));

  const merged: Suburb3DStop[] = [];
  for (let sIdx = 0; sIdx < baseStops.length; sIdx++) {
    merged.push(baseStops[sIdx]);
    buckets[sIdx].sort((a, b) => a.distFromBase - b.distFromBase);
    for (const entry of buckets[sIdx]) {
      merged.push(entry.stop);
    }
  }
  void lang;
  return merged;
}

export function isWebGlAvailable(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
