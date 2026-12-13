import { METRO_STATIONS } from '../data/metro';
import { NEIGHBORHOOD_EXTRAS } from '../data/neighborhoodExtras';
import {
  buildQasaAreaUrl,
  buildSamtryggAreaUrl,
  getNeighborhoodCitations,
  NEIGHBORHOODS,
} from '../data/neighborhoods';
import { getStationDetail } from '../data/stationDetails';
import { FALLBACK_POIS } from '../data/fallbackPois';
import { getCorridorLabel, getDirectToCentralenInfo, getSafetyTierLabel } from './areaFilters';
import { computeCommute, haversineKm } from './commute';
import { buildLegendKnowledgeSnapshot } from './dataCache';
import { estimateStockholmDriving, getSuburbDrivingInfo } from './driving';
import { findNeighborhoodForPoint, pointInPolygon } from './geo';
import {
  buildGoogleMapsPlaceUrl,
  findNearestPoi,
  getPoiCategoryLabel,
  getPoiCategoryShortLabel,
  getTypicalHoursForPoi,
} from './overpass';
import { getHomeDisplayName } from './shortlist';
import {
  computeCommuteWeatherDelay,
  computeDrivingWeatherDelay,
  getSeasonalCommuteTip,
} from './weather';
import {
  expandQueryVariants,
  foldDiacritics,
  STATION_SYNONYMS,
  SUBURB_ALIASES,
} from './searchNormalize';
import type {
  AssistantAction,
  AssistantFactSection,
  CitationLink,
  Language,
  LegendKnowledgeSnapshot,
  LiveStockholmWeather,
  MetroStation,
  Neighborhood,
  OfficeLocation,
  PoiCategory,
  PoiItem,
  RoadRoutingSnapshot,
  SavedHome,
  SvContentPack,
} from '../types';

export function normalizeQuery(text: string): string {
  return foldDiacritics(text);
}

const POI_KEYWORD_MAP: Array<{ category: PoiCategory; keywords: string[] }> = [
  { category: 'ica', keywords: ['ica', 'ica maxi', 'ica kvantum', 'ica nara', 'ica supermarket'] },
  { category: 'hemkop', keywords: ['hemkop'] },
  { category: 'coop', keywords: ['coop'] },
  { category: 'other_grocer', keywords: ['willys', 'lidl', 'city gross', 'grocer', 'supermarket', 'grocery', 'mataffar', 'matbutik', 'livsmedel'] },
  { category: 'gym', keywords: ['gym', 'gyms', 'fitness', 'sats', 'friskis', 'fitness24seven', 'nordic wellness', 'workout', 'traning'] },
  { category: 'salon', keywords: ['salon', 'salons', 'haircut', 'hairdresser', 'barber', 'salong', 'frisor', 'klippning'] },
  { category: 'park', keywords: ['park', 'parks', 'nature', 'beach', 'trail', 'trails', 'forest', 'lake', 'parker', 'natur', 'strand', 'bad', 'skog', 'sjo'] },
  { category: 'museum_historic', keywords: ['museum', 'museums', 'historic', 'history', 'culture', 'cultural', 'slott', 'palace', 'museer', 'historia', 'kultur'] },
  { category: 'hotel', keywords: ['hotel', 'hotels', 'hostel', 'hostels', 'stay', 'stays', 'accommodation', 'lodging', 'hotell', 'vandrarhem'] },
  { category: 'police_station', keywords: ['police', 'police station', 'police stations', 'polis', 'polisstation', 'polisen'] },
  { category: 'fire_station', keywords: ['fire', 'fire station', 'fire stations', 'brandstation', 'brandkar', 'raddningstjanst'] },
  { category: 'hospital', keywords: ['hospital', 'hospitals', 'emergency', 'er', 'sjukhus', 'akut', 'akutmottagning', 'karolinska', 'sodersjukhuset'] },
  { category: 'pub_restaurant', keywords: ['restaurant', 'restaurants', 'pub', 'pubs', 'bar', 'bars', 'cafe', 'cafes', 'dining', 'food', 'eat', 'bakery', 'restaurang', 'restauranger', 'krog', 'fik', 'kafe', 'bageri', 'mat'] },
  { category: 'cinema', keywords: ['cinema', 'cinemas', 'movie', 'movies', 'film', 'biograf', 'bio'] },
  { category: 'library', keywords: ['library', 'libraries', 'bibliotek'] },
  { category: 'mall', keywords: ['mall', 'malls', 'shopping', 'galleria', 'centrum', 'kopcentrum'] },
  { category: 'school', keywords: ['school', 'schools', 'kindergarten', 'preschool', 'skola', 'skolor', 'forskola'] },
  { category: 'university', keywords: ['university', 'universities', 'college', 'kth', 'konstfack', 'campus', 'universitet', 'hogskola'] },
  { category: 'office_complex', keywords: ['office', 'offices', 'coworking', 'kontor'] },
  { category: 'pharmacy', keywords: ['pharmacy', 'pharmacies', 'apotek'] },
  { category: 'clinic', keywords: ['clinic', 'clinics', 'hospital', 'doctor', 'healthcare', 'vardcentral', 'sjukhus', 'lakare'] },
  { category: 'train_station', keywords: ['pendeltag', 'commuter rail', 'roslagsbanan', 'train station', 'tagstation'] },
  { category: 'tram_stop', keywords: ['tram', 'trams', 'tvarbanan', 'nockebybanan', 'lidingobanan', 'sparvagn'] },
  { category: 'bus_stop', keywords: ['bus', 'buses', 'bus stop', 'buss', 'bussar', 'busshallplats'] },
  { category: 'airport', keywords: ['airport', 'airports', 'arlanda', 'bromma airport', 'flygbussarna', 'flight', 'flygplats', 'flyg'] },
  { category: 'ferry', keywords: ['ferry', 'ferries', 'boat', 'boats', 'pier', 'piers', 'waxholm', 'farja', 'farjor', 'bat', 'brygga'] },
];

export interface RetrieverContext {
  office: OfficeLocation;
  maxCommuteMinutes: number;
  pois: PoiItem[];
  liveWeather: LiveStockholmWeather | null;
  selectedNeighborhoodIds: string[];
  filteredNeighborhoodIds?: string[];
  lastNeighborhoodId?: string | null;
  lastStationId?: string | null;
  lang?: Language;
  svContent?: SvContentPack | null;
  safetySnapshot?: import('../types').SafetyRefreshSnapshot | null;
  legendData?: LegendKnowledgeSnapshot | null;
  homes?: SavedHome[];
  selectedHomeIds?: string[];
  roadRouting?: RoadRoutingSnapshot | null;
}

export interface RetrievedAssistantResult {
  instantAnswer: string;
  facts: AssistantFactSection[];
  llmContext: string;
  actions: AssistantAction;
  matchedNeighborhoodId?: string;
  matchedStationId?: string;
}

const FUZZY_STOP_WORDS = new Set([
  'about',
  'stockholm',
  'suburb',
  'suburbs',
  'station',
  'stations',
  'where',
  'there',
  'which',
  'winter',
  'commute',
  'events',
  'parks',
  'things',
  'hours',
  'opening',
  'around',
  'nearby',
  'places',
  'compare',
  'areas',
  'green',
  'center',
  'central',
]);

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      dp[j] =
        a[i - 1] === b[j - 1]
          ? prev
          : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[n];
}

function matchNeighborhoods(variants: string[]): Neighborhood[] {
  const matches: Neighborhood[] = [];
  for (const hood of NEIGHBORHOODS) {
    const normName = normalizeQuery(hood.name);
    const normId = normalizeQuery(hood.id);
    const nameRe = new RegExp(`\\b${normName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
    const idRe = new RegExp(`\\b${normId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
    if (variants.some((v) => nameRe.test(v) || idRe.test(v))) {
      matches.push(hood);
    }
  }

  if (matches.length === 0) {
    for (const alias of SUBURB_ALIASES) {
      const re = new RegExp(`\\b${alias.keyword}\\b`);
      if (variants.some((v) => re.test(v))) {
        const hood = NEIGHBORHOODS.find((h) => h.id === alias.hoodId);
        if (hood && !matches.includes(hood)) matches.push(hood);
      }
    }
  }

  if (matches.length === 0) {
    for (const hood of NEIGHBORHOODS) {
      if (hood.municipality === 'Stockholms stad') continue;
      const normMuni = normalizeQuery(hood.municipality);
      if (normMuni.length >= 4) {
        const re = new RegExp(`\\b${normMuni}\\b`);
        if (variants.some((v) => re.test(v))) {
          matches.push(hood);
        }
      }
    }
  }

  if (matches.length === 0) {
    const norm = variants[0] ?? '';
    const words = norm.split(' ').filter((w) => w.length >= 5 && !FUZZY_STOP_WORDS.has(w));
    // Prefix match (e.g. "bromma" -> Brommaplan, "midsommar" -> Midsommarkransen)
    for (const w of words) {
      const prefixHood = NEIGHBORHOODS.find((h) => normalizeQuery(h.name).startsWith(w));
      if (prefixHood && !matches.includes(prefixHood)) {
        matches.push(prefixHood);
      }
    }
    if (matches.length === 0) {
      let bestHood: Neighborhood | null = null;
      let bestDist = Infinity;
      for (const w of words) {
        const maxDist = w.length >= 8 ? 2 : 1;
        for (const hood of NEIGHBORHOODS) {
          const normName = normalizeQuery(hood.name);
          if (Math.abs(w.length - normName.length) > maxDist) continue;
          const d = levenshtein(w, normName);
          if (d <= maxDist && d < bestDist) {
            bestDist = d;
            bestHood = hood;
          }
        }
      }
      if (bestHood) matches.push(bestHood);
    }
  }

  return matches;
}

function matchStations(variants: string[]): MetroStation[] {
  const matches: MetroStation[] = [];
  for (const st of METRO_STATIONS) {
    const normName = normalizeQuery(st.name);
    if (normName.length >= 4 && variants.some((v) => v.includes(normName))) {
      matches.push(st);
    }
  }
  if (matches.length === 0) {
    for (const syn of STATION_SYNONYMS) {
      const re = new RegExp(`\\b${syn.keyword}\\b`);
      if (variants.some((v) => re.test(v))) {
        const st = METRO_STATIONS.find((s) => s.id === syn.stationId);
        if (st && !matches.includes(st)) matches.push(st);
      }
    }
  }
  return matches;
}

function matchPoiCategories(norm: string): PoiCategory[] {
  const cats = new Set<PoiCategory>();
  for (const entry of POI_KEYWORD_MAP) {
    if (entry.keywords.some((kw) => new RegExp(`\\b${kw}\\b`).test(norm) || norm.includes(kw))) {
      cats.add(entry.category);
    }
  }
  // If user asked for groceries generically, also turn on ICA, Hemköp, Coop
  if (/\b(grocery|groceries|supermarket|supermarkets|mataffar|mataffarer|matbutik|matbutiker|livsmedel)\b/.test(norm)) {
    cats.add('ica');
    cats.add('hemkop');
    cats.add('coop');
  }
  return Array.from(cats);
}

interface IndexedPoiPool {
  pool: PoiItem[];
  byCategory: Map<PoiCategory, PoiItem[]>;
}

const POI_POOL_CACHE = new WeakMap<PoiItem[], Partial<Record<Language, IndexedPoiPool>>>();

function getIndexedPoiPool(pois: PoiItem[], lang: Language): IndexedPoiPool {
  const perLang = POI_POOL_CACHE.get(pois);
  const cached = perLang?.[lang];
  if (cached) return cached;

  const withHours = (p: PoiItem): PoiItem => {
    if (p.openingHours || p.typicalHours) return p;
    const typicalHours = getTypicalHoursForPoi(p, lang);
    return typicalHours ? { ...p, typicalHours } : p;
  };
  const merged = pois.map(withHours);
  const byCategory = new Map<PoiCategory, PoiItem[]>();
  for (const item of merged) {
    const bucket = byCategory.get(item.category);
    if (bucket) bucket.push(item);
    else byCategory.set(item.category, [item]);
  }
  for (const fb of FALLBACK_POIS) {
    const existing = byCategory.get(fb.category) ?? [];
    if (!existing.some((p) => haversineKm(p, fb) < 0.06)) {
      const hydrated = withHours(fb);
      merged.push(hydrated);
      existing.push(hydrated);
      byCategory.set(fb.category, existing);
    }
  }
  const entry: IndexedPoiPool = { pool: merged, byCategory };
  POI_POOL_CACHE.set(pois, { ...perLang, [lang]: entry });
  return entry;
}

function getPoisForCategories(
  byCategory: Map<PoiCategory, PoiItem[]>,
  categories: PoiCategory[]
): PoiItem[] {
  const result: PoiItem[] = [];
  for (const cat of categories) {
    const items = byCategory.get(cat);
    if (items) result.push(...items);
  }
  return result;
}

function formatPlatformType(
  t: 'underground' | 'open-air' | 'covered-surface' | 'mixed',
  lang: Language
): string {
  if (lang === 'sv') {
    if (t === 'underground') return 'Underjordisk (uppvärmd berg-/tunnelperrong)';
    if (t === 'covered-surface') return 'Ytperrong med tak (väderskyddad)';
    if (t === 'mixed') return 'Blandad (delvis under jord / delvis utomhus)';
    return 'Utomhusperrong i markplan';
  }
  if (t === 'underground') return 'Underground (heated rock/subsurface platform)';
  if (t === 'covered-surface') return 'Covered surface platform (sheltered roof)';
  if (t === 'mixed') return 'Mixed (partly underground / partly open-air)';
  return 'Open-air surface platform';
}

function localizeHoodForRetriever(
  hood: Neighborhood,
  lang: Language,
  svContent?: SvContentPack | null
): Neighborhood {
  if (lang !== 'sv') return hood;
  const patch = svContent?.neighborhoods[hood.id];
  const citations = getNeighborhoodCitations('sv');
  if (!patch) return { ...hood, citations };
  return {
    ...hood,
    safetyLabel: patch.safetyLabel,
    safetyNote: patch.safetyNote,
    weatherCommute: {
      ...hood.weatherCommute,
      ...patch.weatherCommute,
    } as unknown as Neighborhood['weatherCommute'],
    vibe: patch.vibe,
    entertainmentAndDining: patch.entertainmentAndDining,
    cultureAndHistory: patch.cultureAndHistory,
    shopping: patch.shopping,
    rentRangeSek: patch.rentRangeSek,
    citations,
  };
}

function matchSavedHomes(variants: string[], homes: SavedHome[]): SavedHome[] {
  if (homes.length === 0) return [];
  const matched: SavedHome[] = [];
  for (const home of homes) {
    const candidates = [home.customName, home.title, home.address]
      .filter((s): s is string => typeof s === 'string' && s.trim().length >= 4)
      .map((s) => normalizeQuery(s))
      .filter((s) => s.length >= 4);
    if (
      candidates.some((cand) => variants.some((v) => v.includes(cand)))
    ) {
      matched.push(home);
    }
  }
  return matched;
}

function buildShortlistAssistantResult(
  rawQuery: string,
  norm: string,
  matchedHomes: SavedHome[],
  allHomes: SavedHome[],
  matchedCategories: PoiCategory[],
  ctx: RetrieverContext,
  lang: Language
): RetrievedAssistantResult {
  const isSv = lang === 'sv';
  const basePool = matchedHomes.length > 0 ? matchedHomes : allHomes;

  // Attribute & status filters
  const wantsParking = /\b(parking|parkering|garage|laddbox|ev charger)\b/.test(norm);
  const wantsBalcony = /\b(balcony|balkong|terrace|terrass|uteplats)\b/.test(norm);
  const wantsElevator = /\b(elevator|lift|hiss)\b/.test(norm);
  const wantsFurnished = /\b(furnished|moblerad|moblerat)\b/.test(norm) && !/\b(unfurnished|omoblerad|omoblerat)\b/.test(norm);
  const wantsUnfurnished = /\b(unfurnished|omoblerad|omoblerat)\b/.test(norm);
  const wantsFavorite = /\b(favorite|favorites|favourite|favourites|favorit|favoriter)\b/.test(norm);
  const wantsViewing = /\b(viewing|visning)\b/.test(norm);
  const wantsApplied = /\b(applied|sokt)\b/.test(norm);
  const wantsPassed = /\b(passed|bortvald)\b/.test(norm);
  const wantsUnavailable = /\b(not available|unavailable|ej tillganglig|borttagen|uthyrd)\b/.test(norm);

  const hasAttributeFilter =
    wantsParking ||
    wantsBalcony ||
    wantsElevator ||
    wantsFurnished ||
    wantsUnfurnished ||
    wantsFavorite ||
    wantsViewing ||
    wantsApplied ||
    wantsPassed ||
    wantsUnavailable;

  let filtered = basePool.filter((h) => {
    if (wantsParking && h.hasParking !== true && !h.parkingDetails) return false;
    if (wantsBalcony && h.hasBalcony !== true) return false;
    if (wantsElevator && h.hasElevator !== true) return false;
    if (wantsFurnished && h.furnished !== 'furnished' && h.furnished !== 'partly') return false;
    if (wantsUnfurnished && h.furnished !== 'unfurnished') return false;
    if (wantsFavorite && h.status !== 'Favorite') return false;
    if (wantsViewing && h.status !== 'Viewing') return false;
    if (wantsApplied && h.status !== 'Applied') return false;
    if (wantsPassed && h.status !== 'Passed') return false;
    if (wantsUnavailable && h.status !== 'Not available') return false;
    return true;
  });

  let emptyFilterNote = '';
  if (filtered.length === 0 && hasAttributeFilter) {
    emptyFilterNote = isSv
      ? 'Inga av dina sparade bostäder matchade exakt det filtret — visar hela din bostadslista nedan.'
      : 'None of your shortlisted homes matched that exact filter — showing all your saved homes below.';
    filtered = basePool;
  }

  const { pool: poiPool } = getIndexedPoiPool(ctx.pois, lang);
  const queryPoiCats: PoiCategory[] =
    matchedCategories.length > 0 ? matchedCategories : ['ica', 'gym', 'park'];

  const enriched = filtered.map((home) => {
    const displayName = getHomeDisplayName(home);
    const hasCoords = Number.isFinite(home.lat) && Number.isFinite(home.lng);
    const hood = hasCoords ? findNeighborhoodForPoint(home) : null;
    const commute = hasCoords
      ? computeCommute(home, ctx.office, ctx.maxCommuteMinutes)
      : null;
    const shelter =
      hood?.weatherCommute.stationShelter === 'Underground' ||
      hood?.weatherCommute.stationShelter === 'Open-Air' ||
      hood?.weatherCommute.stationShelter === 'Mixed'
        ? hood.weatherCommute.stationShelter
        : undefined;
    const commuteDelay = commute
      ? computeCommuteWeatherDelay(commute.legs ?? [], ctx.liveWeather, shelter)
      : null;
    const transitMin = commute
      ? commute.totalMinutes + (commuteDelay?.totalExtra ?? 0)
      : Infinity;
    const driveInfo = hasCoords ? estimateStockholmDriving(home, ctx.office) : null;
    const driveDelay = driveInfo
      ? computeDrivingWeatherDelay(driveInfo.driveMinutes, ctx.liveWeather)
      : null;
    const driveMin = driveInfo
      ? driveInfo.driveMinutes + (driveDelay?.extraMinutes ?? 0)
      : Infinity;
    const safetyTier = hood?.safetyTier ?? home.safetyTier;
    const safetyLabel = safetyTier ? getSafetyTierLabel(safetyTier, lang) : '';

    const nearestRequestedPoi =
      hasCoords && matchedCategories.length > 0
        ? findNearestPoi(home, poiPool, matchedCategories[0])
        : null;
    const nearestAmenities = hasCoords
      ? queryPoiCats
          .map((cat) => {
            const hit = findNearestPoi(home, poiPool, cat);
            return hit
              ? `${getPoiCategoryShortLabel(cat, lang)}: ${hit.poi.name} (${Math.round(hit.distanceKm * 1000)}m)`
              : null;
          })
          .filter((x): x is string => Boolean(x))
      : [];

    return {
      home,
      displayName,
      hood,
      commute,
      transitMin,
      driveInfo,
      driveMin,
      safetyLabel,
      nearestRequestedPoi,
      nearestAmenities,
    };
  });

  // Sort by user intent
  const wantsCheapest = /\b(cheapest|lowest rent|affordable|budget|billigast|lagst hyra)\b/.test(norm);
  const wantsBiggest = /\b(biggest|largest|spacious|most rooms|storst|flest rum)\b/.test(norm);
  const wantsFastest = /\b(fastest|quickest|closest|shortest commute|snabbast|narmast)\b/.test(norm);

  const sorted = [...enriched].sort((a, b) => {
    if (wantsCheapest) {
      return (a.home.rentSek ?? Infinity) - (b.home.rentSek ?? Infinity);
    }
    if (wantsBiggest) {
      return (b.home.sizeSqm ?? 0) - (a.home.sizeSqm ?? 0);
    }
    if (wantsFastest) {
      return a.transitMin - b.transitMin;
    }
    if (matchedCategories.length > 0) {
      const da = a.nearestRequestedPoi?.distanceKm ?? Infinity;
      const db = b.nearestRequestedPoi?.distanceKm ?? Infinity;
      if (da !== db) return da - db;
    }
    return a.transitMin - b.transitMin;
  });

  const top = sorted[0];
  const wantsNotes = /\b(note|notes|anteckning|anteckningar|comment)\b/.test(norm);

  const summaryItems = sorted.map((item) => {
    const h = item.home;
    const specs: string[] = [];
    if (h.rentSek !== undefined) specs.push(`${h.rentSek.toLocaleString()} SEK/mo`);
    if (h.sizeSqm !== undefined) specs.push(`${h.sizeSqm} m²`);
    if (h.rooms !== undefined) specs.push(`${h.rooms} rm`);
    if (h.floor) specs.push(`${isSv ? 'Vån' : 'Fl'} ${h.floor}`);
    if (h.hasParking || h.parkingDetails) {
      specs.push(h.parkingDetails ? `${isSv ? 'Parkering' : 'Parking'}: ${h.parkingDetails}` : isSv ? 'Parkering' : 'Parking');
    }
    if (h.hasBalcony) specs.push(isSv ? 'Balkong' : 'Balcony');
    if (h.hasElevator) specs.push(isSv ? 'Hiss' : 'Elevator');
    if (Number.isFinite(item.transitMin)) {
      specs.push(`${item.transitMin} min ${isSv ? 'kollektiv' : 'transit'}`);
    }
    if (item.driveInfo && Number.isFinite(item.driveMin)) {
      specs.push(`${item.driveMin} min ${isSv ? 'bil' : 'drive'} (${item.driveInfo.distanceKm} km)`);
    }
    if (item.safetyLabel) specs.push(item.safetyLabel);
    specs.push(`${isSv ? 'Status' : 'Status'}: ${h.status}`);
    return `${item.displayName}${h.address ? ` (${h.address})` : ''} — ${specs.join(' · ')}`;
  });

  const facts: AssistantFactSection[] = [
    {
      title: isSv
        ? `Sparade bostäder (${sorted.length})`
        : `Shortlisted Homes (${sorted.length})`,
      items: summaryItems,
    },
  ];

  const amenityItems = sorted
    .filter((item) => item.nearestAmenities.length > 0)
    .map((item) => `${item.displayName}: ${item.nearestAmenities.join(' · ')}`);
  if (amenityItems.length > 0) {
    facts.push({
      title: isSv
        ? 'Närmaste cachade platser från varje bostad'
        : 'Nearest Cached Amenities from Each Home',
      items: amenityItems,
    });
  }

  const noteItems = sorted
    .filter((item) => item.home.notes.trim().length > 0)
    .map((item) => `${item.displayName}: "${item.home.notes.trim()}"`);
  if (noteItems.length > 0) {
    facts.push({
      title: isSv ? 'Dina anteckningar' : 'Your Saved Notes',
      items: noteItems,
    });
  }

  let instantAnswer: string;
  if (emptyFilterNote) {
    instantAnswer = emptyFilterNote;
  } else if (wantsNotes && noteItems.length > 0) {
    instantAnswer = noteItems.join(' | ');
  } else if (wantsCheapest && top.home.rentSek !== undefined) {
    instantAnswer = isSv
      ? `Billigast i din lista är ${top.displayName} (${top.home.rentSek.toLocaleString()} kr/mån${top.home.sizeSqm ? `, ${top.home.sizeSqm} m²` : ''}).`
      : `The cheapest home on your shortlist is ${top.displayName} (${top.home.rentSek.toLocaleString()} SEK/mo${top.home.sizeSqm ? `, ${top.home.sizeSqm} m²` : ''}).`;
  } else if (wantsBiggest && top.home.sizeSqm !== undefined) {
    instantAnswer = isSv
      ? `Störst i din lista är ${top.displayName} (${top.home.sizeSqm} m²${top.home.rooms ? `, ${top.home.rooms} rum` : ''}).`
      : `The largest home on your shortlist is ${top.displayName} (${top.home.sizeSqm} m²${top.home.rooms ? `, ${top.home.rooms} rooms` : ''}).`;
  } else if (matchedCategories.length > 0 && top.nearestRequestedPoi) {
    const catLabel = getPoiCategoryShortLabel(matchedCategories[0], lang);
    const distM = Math.round(top.nearestRequestedPoi.distanceKm * 1000);
    instantAnswer = isSv
      ? `Närmast ${catLabel} är ${top.displayName}: ${top.nearestRequestedPoi.poi.name} ligger ${distM} m bort.`
      : `${top.displayName} is closest to a ${catLabel}: ${top.nearestRequestedPoi.poi.name} is ${distM} m away.`;
  } else if (sorted.length === 1) {
    instantAnswer = summaryItems[0];
  } else {
    instantAnswer = isSv
      ? `Hittade ${sorted.length} sparade bostäder. Snabbast pendling har ${top.displayName}${Number.isFinite(top.transitMin) ? ` (~${top.transitMin} min till ${ctx.office.name})` : ''}. Jag har markerat dem på kartan.`
      : `Found ${sorted.length} shortlisted homes. Fastest commute is ${top.displayName}${Number.isFinite(top.transitMin) ? ` (~${top.transitMin} min to ${ctx.office.name})` : ''}. I highlighted them on the map.`;
  }

  // Silence unused rawQuery warning while keeping signature clean
  void rawQuery;

  const focusHomeIds = sorted.slice(0, 4).map((item) => item.home.id);
  const llmContext = facts.map((f) => `${f.title}:\n- ${f.items.join('\n- ')}`).join('\n\n');

  return {
    instantAnswer,
    facts,
    llmContext,
    actions: {
      focusHomeIds,
      ...(matchedCategories.length > 0 ? { enablePoiCategories: matchedCategories } : {}),
      summaryLabels: [
        isSv
          ? `Karta: ${focusHomeIds.length} sparade bostäder`
          : `Map: ${focusHomeIds.length} shortlisted homes`,
      ],
    },
  };
}

export function retrieveAssistantResponse(
  rawQuery: string,
  ctx: RetrieverContext
): RetrievedAssistantResult {
  const lang: Language = ctx.lang ?? 'en';
  const isSv = lang === 'sv';
  const slUrl = isSv ? 'https://sl.se/' : 'https://sl.se/en';
  const slLabel = isSv ? 'SL Reseplanerare' : 'SL Travel Planner (EN)';

  const variants = expandQueryVariants(rawQuery);
  const norm = variants[0] ?? '';
  let matchedHoods = matchNeighborhoods(variants);
  let matchedStations = matchStations(variants);
  const matchedCategories = matchPoiCategories(norm);
  const savedHomes = ctx.homes ?? [];
  const matchedHomes = matchSavedHomes(variants, savedHomes);
  const wantsShortlist =
    /\b(shortlist|shortlisted|saved home|saved homes|saved flat|saved flats|saved apartment|saved apartments|saved listing|saved listings|my home|my homes|my flat|my flats|my apartment|my apartments|my listing|my listings|my note|my notes|sparade|mina bostader|min bostad|bostadslista|kortlista|mina anteckningar|not available|ej tillganglig)\b/.test(
      norm
    );

  const wantsStation =
    /\b(station|stations|stationer|transit|stop|stops|hallplats|hallplatser|exit|exits|utgang|utgangar|uppgang|uppgangar|entrance|entrances|platform|perrong|plattform|elevator|hiss|escalator|rulltrappa|accessible|accessibility|tillganglighet|amenity|amenities|transfer|transfers|byten|art|konst|covered|tak|underground|underjordisk|open air)\b/.test(
      norm
    );
  const wantsOtherStations = /\b(other stations|nearby stations|andra stationer|narliggande stationer|stations|stationer|transit|stops|hallplatser)\b/.test(norm);
  const wantsHours = /\b(hour|hours|open|opening|close|closing|early|late|24 7|oppettider|oppet|stanger|oppnar)\b/.test(norm);
  const wantsEvents = /\b(event|events|evenemang|festival|market|markets|marknad|concert|concerts|konsert|annual|arliga|midsummer|midsommar|christmas|jul)\b/.test(norm);
  const wantsParks = /\b(park|parks|parker|nature|natur|trail|trails|stig|stigar|beach|beaches|strand|lake|sjo|swim|swimming|bad|forest|skog)\b/.test(norm);
  const wantsCulture = /\b(culture|cultural|kultur|museum|museums|museer|history|historic|historia|historisk)\b/.test(norm);
  const wantsThingsToDo =
    /\b(things to do|what to do|to do in|activities|visit|see|attractions|fun|weekend|highlights|explore|recommend|att gora|vad kan man gora|gora i|aktiviteter|sevardheter|tips)\b/.test(
      norm
    );
  const wantsCommute = /\b(commute|pendling|pendla|time|restid|minutes|minuter|weather|vader|winter|vinter|snow|sno|wind|vind|centralen|t-centralen|train|tag)\b/.test(norm);
  const wantsSafety = /\b(safe|safety|trygg|trygghet|saker|sakerhet|crime|police|polis|rent|hyra|price|cost|sek|kr)\b/.test(norm);
  const wantsSafetyLegend =
    /\b(lineage|methodology|calculated|calculate|how are safety|safety score|safety scores|safety tier|safety tiers|perceived safety|consistently calm|active urban|varies by block|priority focus|above average|above-average|mixed|high safety|trygghetsbetyg|upplevd trygghet|datakallor|beraknas|over medel|blandad|hog trygghet|jamn och hog|livligt stadsliv|varierar efter kvarter|prioriterade fokusomraden|trygghetsmatningen|kolada|n07403|utsatta)\b/.test(
      norm
    ) ||
    (wantsSafety && matchedHoods.length === 0 && matchedStations.length === 0);
  const wantsTransitLegend =
    /\b(legend|symbol|symbols|trafiksymboler|jarnvag|lokalbanor|farja)\b/.test(norm) ||
    (/\b(mean|stand for|betyder)\b/.test(norm) && /\b(t|j|l|b|f)\b/.test(norm));

  if (wantsSafetyLegend || wantsTransitLegend) {
    const legend = ctx.legendData ?? buildLegendKnowledgeSnapshot();
    const hoodNameById = new Map(NEIGHBORHOODS.map((h) => [h.id, h.name]));
    const formatSuburbSamples = (ids: string[], limit = 6) => {
      const names = ids.map((id) => hoodNameById.get(id) ?? id).slice(0, limit);
      const extra = ids.length > limit ? (isSv ? ` (+${ids.length - limit} till)` : ` (+${ids.length - limit} more)`) : '';
      return `${names.join(', ')}${extra}`;
    };

    const facts: AssistantFactSection[] = [];
    const answerParts: string[] = [];
    let focusIds: string[] | undefined;

    if (wantsSafetyLegend) {
      const lineage = isSv ? legend.safetyLineageSv : legend.safetyLineageEn;
      answerParts.push(lineage);

      const requestedTier = /\b(mixed|blandad|varies by block|varierar efter kvarter)\b/.test(norm)
        ? 'mixed'
        : /\b(above average|above-average|over medel|active urban|livligt stadsliv)\b/.test(norm)
          ? 'above-average'
          : /\b(high safety|hog trygghet|consistently calm|jamn och hog)\b/.test(norm)
            ? 'high'
            : null;

      if (matchedHoods.length === 1) {
        const rawHood = matchedHoods[0];
        const hood = localizeHoodForRetriever(rawHood, lang, ctx.svContent);
        const tierEntry = legend.safetyTiers.find((t) => t.tier === rawHood.safetyTier);
        if (tierEntry) {
          const tierLabel = isSv ? tierEntry.labelSv : tierEntry.labelEn;
          const tierDesc = isSv ? tierEntry.descSv : tierEntry.descEn;
          answerParts.push(
            isSv
              ? `${hood.name} har nivån ${tierLabel} (${tierEntry.suburbIds.length} av ${NEIGHBORHOODS.length} stadsdelar): ${tierDesc} ${hood.safetyNote}`
              : `${hood.name} is rated ${tierLabel} (${tierEntry.suburbIds.length} of ${NEIGHBORHOODS.length} suburbs): ${tierDesc} ${hood.safetyNote}`
          );
          focusIds = [rawHood.id];
        }
      } else if (requestedTier) {
        const tierEntry = legend.safetyTiers.find((t) => t.tier === requestedTier);
        if (tierEntry) {
          const tierLabel = isSv ? tierEntry.labelSv : tierEntry.labelEn;
          const tierDesc = isSv ? tierEntry.descSv : tierEntry.descEn;
          answerParts.push(
            isSv
              ? `${tierLabel} (${tierEntry.suburbIds.length} stadsdelar): ${tierDesc} Exempel: ${formatSuburbSamples(tierEntry.suburbIds)}.`
              : `${tierLabel} (${tierEntry.suburbIds.length} suburbs): ${tierDesc} Examples: ${formatSuburbSamples(tierEntry.suburbIds)}.`
          );
          focusIds = tierEntry.suburbIds.slice(0, 6);
        }
      }

      facts.push({
        title: isSv ? 'Trygghetsbetyg & områden (från lokal cache)' : 'Safety Scores & Cross-Referenced Suburbs',
        items: legend.safetyTiers.map((tierEntry) => {
          const label = isSv ? tierEntry.labelSv : tierEntry.labelEn;
          const desc = isSv ? tierEntry.descSv : tierEntry.descEn;
          return `${label} (${tierEntry.suburbIds.length}): ${desc} — ${formatSuburbSamples(tierEntry.suburbIds, 5)}`;
        }),
        links: getNeighborhoodCitations(lang),
      });
    }

    if (wantsTransitLegend) {
      const symbolCrossRef: Record<'T' | 'J' | 'L' | 'B' | 'F', string> = {
        T: 'Norrmalm, Vasastan, Östermalm, Södermalm, Alvik',
        J: 'Odenplan, Älvsjö, Solna centrum, Flemingsberg, Märsta',
        L: 'Alvik, Liljeholmen, Sickla, Solna centrum, Lidingö',
        B: 'Nacka, Tyresö, Danderyd, Täby, Bromma',
        F: 'Hjorthagen (Ropsten), Hammarby Sjöstad, Norrmalm (Strömkajen), Gröndal',
      };
      answerParts.push(
        isSv
          ? `Trafiksymbolerna på kartan står för: ${legend.transitSymbols.map((s) => `${s.symbol} (${s.nameSv}: ${s.descSv})`).join(' · ')}.`
          : `The map transit symbols stand for: ${legend.transitSymbols.map((s) => `${s.symbol} (${s.nameEn}: ${s.descEn})`).join(' · ')}.`
      );
      facts.push({
        title: isSv ? 'Trafiksymboler & exempelområden' : 'Transit Legend Symbols & Example Suburbs',
        items: legend.transitSymbols.map((s) =>
          isSv
            ? `${s.symbol} · ${s.nameSv} — ${s.descSv} (t.ex. ${symbolCrossRef[s.symbol]})`
            : `${s.symbol} · ${s.nameEn} — ${s.descEn} (e.g. ${symbolCrossRef[s.symbol]})`
        ),
      });
    }

    const instantAnswer = answerParts.join(' ');
    return {
      instantAnswer,
      facts,
      llmContext: `${instantAnswer}\n\n${facts.map((f) => `${f.title}:\n${f.items.join('\n')}`).join('\n\n')}`,
      actions: {
        ...(focusIds
          ? {
              focusNeighborhoodIds: focusIds,
              highlightNeighborhoodId: focusIds[0],
            }
          : {}),
        summaryLabels: focusIds ? focusIds.map((id) => hoodNameById.get(id) ?? id) : [],
      },
      matchedNeighborhoodId: focusIds?.length === 1 ? focusIds[0] : undefined,
    };
  }

  const wantsCompare =
    /\b(compare|comparison|versus|vs|difference|differences|better|rank|side by side|jamfor|jamfora|jamforelse|skillnad|skillnader|battre|basta)\b/.test(
      norm
    );

  if (
    savedHomes.length > 0 &&
    (wantsShortlist ||
      matchedHomes.length > 0 ||
      (wantsCompare &&
        matchedHoods.length < 2 &&
        ctx.selectedNeighborhoodIds.length < 2 &&
        savedHomes.length >= 2))
  ) {
    return buildShortlistAssistantResult(
      rawQuery,
      norm,
      matchedHomes,
      savedHomes,
      matchedCategories,
      ctx,
      lang
    );
  }

  if (wantsCompare) {
    const pickFromIds = (ids: string[]) =>
      ids
        .map((id) => NEIGHBORHOODS.find((h) => h.id === id))
        .filter((h): h is Neighborhood => Boolean(h));

    const comparePool =
      matchedHoods.length >= 2
        ? matchedHoods
        : ctx.selectedNeighborhoodIds.length >= 2
          ? pickFromIds(ctx.selectedNeighborhoodIds)
          : ctx.filteredNeighborhoodIds && ctx.filteredNeighborhoodIds.length >= 2
            ? pickFromIds(ctx.filteredNeighborhoodIds)
            : [];

    if (comparePool.length >= 2) {
      const totalAvailable = comparePool.length;
      const parseMinRent = (rent: string): number => {
        const m = rent.replace(/[, ]/g, '').match(/\d+/);
        return m ? Number(m[0]) : Infinity;
      };

      const ranked = comparePool
        .slice(0, 10)
        .map((rawHood) => {
          const hood = localizeHoodForRetriever(rawHood, lang, ctx.svContent);
          return {
            hood,
            direct: getDirectToCentralenInfo(rawHood),
            minRent: parseMinRent(hood.rentRangeSek),
          };
        })
        .sort((a, b) => a.direct.totalMinutes - b.direct.totalMinutes);

      const fastest = ranked[0];
      const cheapest = [...ranked].sort((a, b) => a.minRent - b.minRent)[0];
      const shelteredCount = ranked.filter((r) => r.hood.weatherCommute.tier === 'sheltered').length;
      const highSafetyNames = ranked
        .filter((r) => r.hood.safetyTier === 'high')
        .map((r) => r.hood.name);

      const capNote =
        totalAvailable > 10
          ? isSv
            ? ` (visar topp 10 av ${totalAvailable} områden)`
            : ` (showing top 10 of ${totalAvailable} areas)`
          : '';

      const instantAnswer = isSv
        ? [
            `Jämför ${ranked.length} områden${capNote}:`,
            `Snabbast till T-Centralen är ${fastest.hood.name} (~${fastest.direct.totalMinutes} min via ${fastest.direct.station.name}).`,
            `Lägst ingångshyra har ${cheapest.hood.name} (${cheapest.hood.rentRangeSek}).`,
            shelteredCount > 0
              ? `${shelteredCount} av ${ranked.length} har väderskyddad underjordisk eller inomhus-station.`
              : null,
            highSafetyNames.length > 0
              ? `Hög upplevd trygghet: ${highSafetyNames.slice(0, 4).join(', ')}${highSafetyNames.length > 4 ? ` +${highSafetyNames.length - 4} till` : ''}.`
              : null,
          ]
            .filter(Boolean)
            .join(' ')
        : [
            `Comparing ${ranked.length} suburbs${capNote}:`,
            `Fastest to T-Centralen is ${fastest.hood.name} (~${fastest.direct.totalMinutes} min via ${fastest.direct.station.name}).`,
            `Lowest starting rent is ${cheapest.hood.name} (${cheapest.hood.rentRangeSek}).`,
            shelteredCount > 0
              ? `${shelteredCount} of ${ranked.length} have sheltered underground/indoor station access.`
              : null,
            highSafetyNames.length > 0
              ? `High perceived safety: ${highSafetyNames.slice(0, 4).join(', ')}${highSafetyNames.length > 4 ? ` +${highSafetyNames.length - 4} more` : ''}.`
              : null,
          ]
            .filter(Boolean)
            .join(' ');

      const facts: AssistantFactSection[] = [
        {
          title: isSv
            ? `Snabbjämförelse (${ranked.length} områden${capNote})`
            : `Quick Comparison (${ranked.length} suburbs${capNote})`,
          items: ranked.map(({ hood, direct }) =>
            isSv
              ? `${hood.name} (${getCorridorLabel(hood.corridor, 'sv')}) · ~${direct.totalMinutes}m till T-Centralen (${direct.station.name}) · ${hood.rentRangeSek} · ${getSafetyTierLabel(hood.safetyTier, lang)} · ${hood.weatherCommute.label}`
              : `${hood.name} (${hood.corridor}) · ~${direct.totalMinutes}m to T-Centralen (${direct.station.name}) · ${hood.rentRangeSek} · ${getSafetyTierLabel(hood.safetyTier, lang)} · ${hood.weatherCommute.label}`
          ),
          links: ranked.slice(0, 4).map(({ hood }) => ({
            label: `Qasa: ${hood.name}`,
            url: buildQasaAreaUrl(hood.searchAreaQuery, undefined, undefined, lang),
          })),
        },
        {
          title: isSv ? 'Känsla & höjdpunkter' : 'Vibe & Highlights',
          items: ranked.map(({ hood }) => `${hood.name}: ${hood.vibe}`),
        },
      ];

      const llmContext = facts
        .map((f) => `${f.title}:\n- ${f.items.join('\n- ')}`)
        .join('\n\n')
        .slice(0, 3500);

      return {
        instantAnswer,
        facts,
        llmContext,
        actions: {
          focusNeighborhoodIds: ranked.map((r) => r.hood.id),
          highlightNeighborhoodId: fastest.hood.id,
          summaryLabels: [
            isSv ? `Jämför ${ranked.length} områden` : `Comparing ${ranked.length} suburbs`,
          ],
        },
      };
    }
  }

  const isCityWideQuery =
    /\b(best|top|which|all|cheapest|safest|sheltered|winter|basta|vilka|alla|billigast|tryggast|vinter)\b.*\b(suburbs?|areas?|neighborhoods?|neighbourhoods?|omraden|stadsdelar|fororter)\b/i.test(
      norm
    );

  // Follow-up context inheritance when no place is named (skip for city-wide questions)
  let usedImplicitFallback = false;
  if (matchedHoods.length === 0 && matchedStations.length === 0 && !isCityWideQuery) {
    if (ctx.lastStationId && wantsStation) {
      const st = METRO_STATIONS.find((s) => s.id === ctx.lastStationId);
      if (st) {
        matchedStations = [st];
        usedImplicitFallback = true;
      }
    }
    const fallbackHoodId = ctx.selectedNeighborhoodIds[0] || ctx.lastNeighborhoodId;
    if (fallbackHoodId && matchedStations.length === 0) {
      const hood = NEIGHBORHOODS.find((h) => h.id === fallbackHoodId);
      if (hood) {
        matchedHoods = [hood];
        usedImplicitFallback = true;
      }
    }
  }

  // If a station was matched but no suburb, find the closest/serving suburb
  if (matchedStations.length > 0 && matchedHoods.length === 0) {
    const primaryStation = matchedStations[0];
    const servingHood = NEIGHBORHOODS.find(
      (h) =>
        h.servingStations.some((s) => normalizeQuery(s) === normalizeQuery(primaryStation.name)) ||
        pointInPolygon(primaryStation, h.polygon)
    );
    if (servingHood) matchedHoods = [servingHood];
  }

  // If a suburb was matched and user asks about stations (or general overview), pull its serving stations
  if (matchedHoods.length > 0 && matchedStations.length === 0) {
    const primaryHood = matchedHoods[0];
    matchedStations = primaryHood.servingStations
      .map((name) => METRO_STATIONS.find((s) => normalizeQuery(s.name) === normalizeQuery(name)))
      .filter((s): s is MetroStation => Boolean(s));
  }

  // Special case: winter commute comparison across all suburbs when no specific place is asked
  if (matchedHoods.length === 0 && matchedStations.length === 0 && wantsCommute) {
    const sheltered = NEIGHBORHOODS.filter((h) => h.weatherCommute.tier === 'sheltered').slice(0, 6);
    const localizedSheltered = sheltered.map((h) => localizeHoodForRetriever(h, lang, ctx.svContent));
    const facts: AssistantFactSection[] = [
      {
        title: isSv
          ? 'Bästa vinterskyddade stadsdelarna (underjordiska / inomhus-stationer)'
          : 'Best Winter-Sheltered Suburbs (Underground / Indoor Stations)',
        items: localizedSheltered.map((h) => {
          const st = METRO_STATIONS.find((s) => s.name === h.servingStations[0]);
          const commute = st ? computeCommute(st, ctx.office, ctx.maxCommuteMinutes) : null;
          return `${h.name} (${h.weatherCommute.label})${
            commute
              ? isSv
                ? ` — ~${commute.totalMinutes} min till ${ctx.office.name}`
                : ` — ~${commute.totalMinutes} min to ${ctx.office.name}`
              : ''
          }. ${h.weatherCommute.tip}`;
        }),
        links: [{ label: slLabel, url: slUrl }],
      },
    ];
    if (ctx.liveWeather) {
      facts.unshift({
        title: isSv ? 'Aktuellt Stockholmsväder' : 'Live Stockholm Weather',
        items: [
          isSv
            ? `${ctx.liveWeather.temperatureC}°C (känns som ${ctx.liveWeather.feelsLikeC}°C), vind ${ctx.liveWeather.windKmh} km/h.`
            : `${ctx.liveWeather.temperatureC}°C (feels like ${ctx.liveWeather.feelsLikeC}°C), ${ctx.liveWeather.conditionLabel}, wind ${ctx.liveWeather.windKmh} km/h. ${ctx.liveWeather.advisory}`,
        ],
      });
    }
    const ids = sheltered.map((h) => h.id);
    return {
      instantAnswer: isSv
        ? `För bekväm vinterpendling, kolla in ${localizedSheltered.map((h) => h.name).join(', ')}. De har underjordiska stationer eller inomhusentré. Jag har fokuserat dessa områden på kartan.`
        : `For comfortable winter commutes, look at ${localizedSheltered.map((h) => h.name).join(', ')}. They have underground or indoor station access. I focused these suburbs on the map for you.`,
      facts,
      llmContext: facts.map((f) => `${f.title}:\n- ${f.items.join('\n- ')}`).join('\n\n'),
      actions: {
        focusNeighborhoodIds: ids,
        highlightNeighborhoodId: ids[0],
        summaryLabels: [
          isSv
            ? `Karta: ${sheltered.length} skyddade områden`
            : `Map: ${sheltered.length} sheltered suburbs`,
        ],
      },
    };
  }

  const rawPrimaryHood = matchedHoods[0];
  const primaryHood = rawPrimaryHood
    ? localizeHoodForRetriever(rawPrimaryHood, lang, ctx.svContent)
    : undefined;
  const primaryStation = matchedStations[0];
  const facts: AssistantFactSection[] = [];
  const answerParts: string[] = [];

  // 1. Station Details
  if (primaryStation && (wantsStation || !primaryHood || matchedStations.length > 0)) {
    const rawDetail = getStationDetail(primaryStation);
    const svStationPatch = isSv ? ctx.svContent?.stationDetails[primaryStation.id] : undefined;
    const detail = rawDetail && svStationPatch
      ? {
          ...rawDetail,
          accessibility: svStationPatch.accessibility,
          amenities: svStationPatch.amenities,
          transfers: svStationPatch.transfers,
          artOrHighlight: svStationPatch.artOrHighlight,
          entrances: svStationPatch.entrances ?? rawDetail.entrances,
        }
      : rawDetail;

    const commute = computeCommute(primaryStation, ctx.office, ctx.maxCommuteMinutes);
    const lineNames = primaryStation.lines
      .map((l) =>
        l === 'commuter'
          ? isSv
            ? 'PENDELTÅG'
            : 'COMMUTER RAIL'
          : l.toUpperCase()
      )
      .join(' & ');
    const stationItems: string[] = [
      isSv
        ? `Linjer: ${primaryStation.branches.join(', ')} (${lineNames})`
        : `Lines: ${primaryStation.branches.join(', ')} (${lineNames})`,
      commute.isDirectWalk
        ? isSv
          ? `Gångväg till ${ctx.office.name}: ~${commute.totalMinutes} min`
          : `Walk to ${ctx.office.name}: ~${commute.totalMinutes} min`
        : isSv
          ? `Pendling till ${ctx.office.name}: ~${commute.totalMinutes} min (${commute.trainMinutes}m tåg, ${commute.stopsCount ?? 0} stopp${commute.transferStation ? `, byte via ${commute.transferStation.name}` : ', direkt'} + ${commute.walkFromStationMinutes}m gång)`
          : `Commute to ${ctx.office.name}: ~${commute.totalMinutes} min (${commute.trainMinutes}m train, ${commute.stopsCount ?? 0} stops${commute.transferStation ? `, transfer via ${commute.transferStation.name}` : ', direct'} + ${commute.walkFromStationMinutes}m walk)`,
    ];
    if (detail) {
      stationItems.push(
        `${isSv ? 'Perrong' : 'Platform'}: ${formatPlatformType(detail.platformType, lang)}`
      );
      stationItems.push(
        `${isSv ? 'Entréer / utgångar' : 'Entrances / Exits'}: ${detail.entrances.join(' · ')}`
      );
      stationItems.push(
        `${isSv ? 'Tillgänglighet' : 'Accessibility'}: ${detail.accessibility}`
      );
      stationItems.push(
        `${isSv ? 'Service på stationen' : 'In-station amenities'}: ${detail.amenities.join(', ')}`
      );
      stationItems.push(
        `${isSv ? 'Byten' : 'Connections'}: ${detail.transfers.join(', ')}`
      );
      stationItems.push(
        `${isSv ? 'Höjdpunkt' : 'Highlight'}: ${detail.artOrHighlight}`
      );
    } else {
      stationItems.push(
        isSv
          ? 'Detaljerade uppgifter om utgångar saknas för denna ytterstation — se SL:s stationssida.'
          : 'Detailed exit/amenity records are not stored for this outer stop—check the official SL station page for live elevator and exit info.'
      );
    }

    facts.push({
      title: `Station: ${primaryStation.name}`,
      items: stationItems,
      links: [
        { label: slLabel, url: slUrl },
        {
          label: `Google Maps: ${primaryStation.name}`,
          url: `https://www.google.com/maps/search/?api=1&hl=${lang}&query=${encodeURIComponent(`${primaryStation.name} tunnelbana Stockholm`)}`,
        },
      ],
    });

    if (detail && (wantsStation || !primaryHood)) {
      answerParts.push(
        isSv
          ? `${primaryStation.name} (${primaryStation.branches.join(', ')}) har ${formatPlatformType(detail.platformType, 'sv').toLowerCase()}, ~${commute.totalMinutes} min till ${ctx.office.name}. Utgångar: ${detail.entrances.join('; ')}. Service: ${detail.amenities.slice(0, 3).join(', ')}.`
          : `${primaryStation.name} (${primaryStation.branches.join(', ')}) has a ${detail.platformType} platform, ~${commute.totalMinutes} min to ${ctx.office.name}. Exits: ${detail.entrances.join('; ')}. Amenities: ${detail.amenities.slice(0, 3).join(', ')}.`
      );
    }
  }

  // 2. Suburb Overview, Parks, Culture, Events & Safety
  if (primaryHood) {
    const extra =
      (isSv ? ctx.svContent?.neighborhoodExtras[primaryHood.id] : undefined) ??
      NEIGHBORHOOD_EXTRAS[primaryHood.id];
    const muniSafety = ctx.safetySnapshot?.municipalityStats[primaryHood.municipality.toLowerCase()];
    const recentIncidents = ctx.safetySnapshot?.recentIncidentsBySuburb[primaryHood.id];
    const safetyExtras: string[] = [];
    if (muniSafety?.crimesPer100k !== undefined) {
      safetyExtras.push(
        isSv
          ? `Brå/Kolada (${muniSafety.year ?? ''}): ${Math.round(muniSafety.crimesPer100k).toLocaleString()} anmälda brott/100k`
          : `Brå/Kolada (${muniSafety.year ?? ''}): ${Math.round(muniSafety.crimesPer100k).toLocaleString()} reported crimes/100k`
      );
    }
    if (recentIncidents && recentIncidents.count > 0) {
      safetyExtras.push(
        isSv
          ? `Polisen (nyligen): ${recentIncidents.count} händelser`
          : `Polisen (recent): ${recentIncidents.count} events`
      );
    }
    const suburbItems: string[] = [
      `${isSv ? 'Känsla' : 'Vibe'}: ${primaryHood.vibe}`,
      `${isSv ? 'Typisk hyra' : 'Typical rent'}: ${primaryHood.rentRangeSek}`,
      `${isSv ? 'Trygghet' : 'Safety'}: ${getSafetyTierLabel(primaryHood.safetyTier, lang)} — ${primaryHood.safetyNote}${safetyExtras.length > 0 ? ` (${safetyExtras.join(' · ')})` : ''}`,
      `${isSv ? 'Vinterpendling' : 'Winter commute'}: ${primaryHood.weatherCommute.label}. ${getSeasonalCommuteTip({
        winterTip: primaryHood.weatherCommute.tip,
        stationShelter: primaryHood.weatherCommute.stationShelter,
        stationName: getDirectToCentralenInfo(primaryHood).station.name,
        liveWeather: ctx.liveWeather,
        lang,
      })}`,
      (() => {
        const drive = getSuburbDrivingInfo(primaryHood, ctx.office, ctx.roadRouting);
        const driveDelay = computeDrivingWeatherDelay(drive.driveMinutes, ctx.liveWeather);
        const totalDrive = drive.driveMinutes + driveDelay.extraMinutes;
        return isSv
          ? `Bil till ${ctx.office.name}: ${drive.distanceKm} km (~${totalDrive} min${driveDelay.extraMinutes > 0 ? ` inkl. +${driveDelay.extraMinutes}m väder` : ''})`
          : `By car to ${ctx.office.name}: ${drive.distanceKm} km (~${totalDrive} min${driveDelay.extraMinutes > 0 ? ` incl. +${driveDelay.extraMinutes}m weather` : ''})`;
      })(),
    ];

    const homesInHood = savedHomes.filter((h) => h.suburbId === primaryHood.id);
    if (homesInHood.length > 0) {
      suburbItems.push(
        `${isSv ? 'Sparade bostäder här' : 'Your shortlisted homes here'}: ${homesInHood
          .map(
            (h) =>
              `${getHomeDisplayName(h)}${h.rentSek !== undefined ? ` (${h.rentSek.toLocaleString()} SEK)` : ''}`
          )
          .join(', ')}`
      );
    }

    if (wantsCulture || wantsEvents || wantsThingsToDo || !wantsStation) {
      suburbItems.push(
        `${isSv ? 'Mat & nöjen' : 'Dining & Entertainment'}: ${primaryHood.entertainmentAndDining}`
      );
      suburbItems.push(
        `${isSv ? 'Kultur & historia' : 'Culture & History'}: ${primaryHood.cultureAndHistory}`
      );
      suburbItems.push(`${isSv ? 'Shopping' : 'Shopping'}: ${primaryHood.shopping}`);
    }

    if (extra) {
      if (wantsParks || wantsThingsToDo || !wantsStation) {
        suburbItems.push(
          `${isSv ? 'Parker & natur' : 'Parks & Nature'}: ${extra.parksAndNature.join(' · ')}`
        );
      }
      if (wantsEvents || wantsCulture || wantsThingsToDo || !wantsStation) {
        suburbItems.push(
          `${isSv ? 'Årliga evenemang' : 'Annual Events'}: ${extra.annualEvents.join(' · ')}`
        );
      }
      suburbItems.push(
        `${isSv ? 'Lokala tips' : 'Local Tips'}: ${extra.localTips.join(' ')}`
      );
    }

    const links: CitationLink[] = [
      {
        label: isSv ? 'Qasa' : 'Qasa (EN)',
        url: buildQasaAreaUrl(primaryHood.searchAreaQuery, undefined, undefined, lang),
      },
      {
        label: 'Samtrygg',
        url: buildSamtryggAreaUrl(primaryHood.searchAreaQuery, primaryHood.center),
      },
      ...primaryHood.citations.slice(0, 2),
    ];

    const suburbFact: AssistantFactSection = {
      title: isSv
        ? `Område: ${primaryHood.name} (${getCorridorLabel(primaryHood.corridor, 'sv')})`
        : `Suburb: ${primaryHood.name} (${primaryHood.corridor})`,
      items: suburbItems,
      links,
    };
    if (wantsThingsToDo && !wantsStation) {
      facts.unshift(suburbFact);
    } else {
      facts.push(suburbFact);
    }

    if (answerParts.length === 0) {
      if (wantsThingsToDo) {
        answerParts.push(
          isSv
            ? `Att göra i ${primaryHood.name}: ${primaryHood.entertainmentAndDining} Kultur & historia: ${primaryHood.cultureAndHistory}${extra ? ` Parker & natur: ${extra.parksAndNature.join(', ')}. Årliga evenemang: ${extra.annualEvents.join(', ')}.` : ''}`
            : `Things to do in ${primaryHood.name}: ${primaryHood.entertainmentAndDining} Culture & history: ${primaryHood.cultureAndHistory}${extra ? ` Parks & nature: ${extra.parksAndNature.join(', ')}. Annual events: ${extra.annualEvents.join(', ')}.` : ''}`
        );
      } else if (wantsEvents && extra) {
        answerParts.push(
          isSv
            ? `Årliga evenemang i ${primaryHood.name}: ${extra.annualEvents.join('; ')}.`
            : `${primaryHood.name} annual events include: ${extra.annualEvents.join('; ')}.`
        );
      } else if (wantsParks && extra) {
        answerParts.push(
          isSv
            ? `Parker & natur i ${primaryHood.name}: ${extra.parksAndNature.join('; ')}.`
            : `${primaryHood.name} parks & nature: ${extra.parksAndNature.join('; ')}.`
        );
      } else if (wantsSafety) {
        answerParts.push(
          isSv
            ? `${primaryHood.name}: ${getSafetyTierLabel(primaryHood.safetyTier, lang)} (${primaryHood.safetyNote}) Typisk hyra: ${primaryHood.rentRangeSek}.`
            : `${primaryHood.name}: ${getSafetyTierLabel(primaryHood.safetyTier, lang)} (${primaryHood.safetyNote}) Typical rent: ${primaryHood.rentRangeSek}.`
        );
      } else {
        answerParts.push(
          isSv
            ? `${primaryHood.name} (${getCorridorLabel(primaryHood.corridor, 'sv')}): ${primaryHood.vibe} Typisk hyra är ${primaryHood.rentRangeSek}.`
            : `${primaryHood.name} (${primaryHood.corridor}): ${primaryHood.vibe} Typical rent is ${primaryHood.rentRangeSek}.`
        );
      }
    }
  }

  // 3. Matching Local POIs & Opening Hours (plus nearby transit stations when asking about stations/transit)
  const { pool: poiPool, byCategory: poiByCategory } = getIndexedPoiPool(ctx.pois, lang);
  const transitCategories: PoiCategory[] = wantsOtherStations
    ? ['train_station', 'tram_stop', 'bus_stop']
    : [];

  if (wantsOtherStations && (primaryHood || primaryStation)) {
    const anchor = primaryHood?.center ?? primaryStation!;
    const nearbyMetro = METRO_STATIONS.filter(
      (s) =>
        s.id !== primaryStation?.id &&
        ((primaryHood && pointInPolygon(s, primaryHood.polygon)) || haversineKm(anchor, s) <= 1.8)
    )
      .sort((a, b) => haversineKm(anchor, a) - haversineKm(anchor, b))
      .slice(0, 4);

    const nearbyTransitPois = poiPool
      .filter((p) => {
        if (p.category !== 'train_station' && p.category !== 'tram_stop' && p.category !== 'bus_stop') {
          return false;
        }
        if (primaryHood) {
          return pointInPolygon(p, primaryHood.polygon) || haversineKm(p, primaryHood.center) <= 1.2;
        }
        return haversineKm(p, anchor) <= 1.2;
      })
      .sort((a, b) => haversineKm(anchor, a) - haversineKm(anchor, b))
      .slice(0, 8);

    const transitItems: string[] = [
      ...nearbyMetro.map(
        (s) =>
          `${s.name} ${isSv ? 'T-bana' : 'Metro'} (T — ${s.branches.join('/')}, ~${Math.round(haversineKm(anchor, s) * 1000)}m)`
      ),
      ...nearbyTransitPois.map(
        (p) =>
          `${p.name} (${getPoiCategoryShortLabel(p.category, lang)}, ~${Math.round(haversineKm(anchor, p) * 1000)}m)`
      ),
    ];

    if (transitItems.length > 0) {
      facts.push({
        title: isSv
          ? `Andra stationer & hållplatser nära ${primaryHood?.name ?? primaryStation?.name}`
          : `Other Stations & Transit Stops near ${primaryHood?.name ?? primaryStation?.name}`,
        items: transitItems,
        links: [{ label: slLabel, url: slUrl }],
      });
      answerParts.push(
        isSv
          ? `Andra närliggande stationer & hållplatser: ${transitItems.slice(0, 5).join('; ')}.`
          : `Other nearby stations & stops: ${transitItems.slice(0, 5).join('; ')}.`
      );
    }
  }

  const categoriesToInspect: PoiCategory[] = Array.from(
    new Set([
      ...(matchedCategories.length > 0
        ? matchedCategories
        : wantsHours
          ? (['ica', 'hemkop', 'coop', 'gym', 'mall'] as PoiCategory[])
          : wantsThingsToDo
            ? (['park', 'pub_restaurant', 'museum_historic'] as PoiCategory[])
            : []),
      ...transitCategories,
    ])
  );

  const nonTransitCategories: PoiCategory[] = categoriesToInspect.filter(
    (c) => c !== 'train_station' && c !== 'tram_stop' && c !== 'bus_stop'
  );

  if (nonTransitCategories.length > 0 && (primaryHood || primaryStation)) {
    const anchor = primaryHood?.center ?? primaryStation!;
    const areaPois = getPoisForCategories(poiByCategory, nonTransitCategories)
      .filter((p) => {
        if (primaryHood) {
          return pointInPolygon(p, primaryHood.polygon) || haversineKm(p, primaryHood.center) <= 1.2;
        }
        return haversineKm(p, anchor) <= 1.1;
      })
      .sort((a, b) => haversineKm(anchor, a) - haversineKm(anchor, b))
      .slice(0, 8);

    if (areaPois.length > 0) {
      facts.push({
        title: isSv
          ? `Närliggande platser (${nonTransitCategories.map((c) => getPoiCategoryLabel(c, 'sv')).join(', ')})`
          : `Nearby POIs (${nonTransitCategories.map((c) => getPoiCategoryLabel(c, 'en')).join(', ')})`,
        items: areaPois.map((p) => {
          const distM = Math.round(haversineKm(anchor, p) * 1000);
          const hours = p.openingHours
            ? `${isSv ? 'OSM öppettider' : 'OSM Hours'}: ${p.openingHours}`
            : p.typicalHours ??
              (isSv
                ? 'Öppettider ej angivna (kolla Google Maps)'
                : 'Hours not listed (verify on Google Maps)');
          return `${p.name} (${getPoiCategoryShortLabel(p.category, lang)}, ~${distM}m)${p.address ? ` — ${p.address}` : ''} · ${hours}`;
        }),
        links: areaPois.slice(0, 3).map((p) => ({
          label: `${p.name} (Maps)`,
          url: buildGoogleMapsPlaceUrl(p),
        })),
      });

      const topNames = areaPois
        .slice(0, 3)
        .map((p) => `${p.name}${p.openingHours ? ` (${p.openingHours})` : p.typicalHours ? ` (${p.typicalHours})` : ''}`)
        .join('; ');
      answerParts.push(isSv ? `Närliggande platser: ${topNames}.` : `Nearby places: ${topNames}.`);
    } else {
      const catNames = nonTransitCategories.map((c) => getPoiCategoryLabel(c, lang)).join('/');
      facts.push({
        title: isSv ? 'Närliggande platser' : 'Nearby POIs',
        items: [
          isSv
            ? `Inga cachade ${catNames} hittades i ${primaryHood?.name ?? primaryStation?.name}. Jag slog på kartlagret så att aktuella OpenStreetMap-platser kan laddas.`
            : `No cached ${catNames} pins were inside ${primaryHood?.name ?? primaryStation?.name}. I turned on the map layer so live OpenStreetMap pins can load around this area.`,
        ],
      });
      answerParts.push(
        isSv
          ? `Jag slog på lagret för ${nonTransitCategories.map((c) => getPoiCategoryLabel(c, 'sv')).join(' & ')} på kartan så att du kan se platser kring ${primaryHood?.name ?? primaryStation?.name}.`
          : `I turned on the ${nonTransitCategories.map((c) => getPoiCategoryLabel(c, 'en')).join(' & ')} layer on the map so you can inspect live places around ${primaryHood?.name ?? primaryStation?.name}.`
      );
    }
  } else if (nonTransitCategories.length > 0) {
    const words = norm.split(' ').filter((w) => w.length >= 4 && !FUZZY_STOP_WORDS.has(w));
    const catPois = getPoisForCategories(poiByCategory, nonTransitCategories);
    const textMatched = catPois.filter((p) => {
      const haystack = normalizeQuery(`${p.name} ${p.address ?? ''}`);
      return words.some((w) => haystack.includes(w));
    });
    const results = (textMatched.length > 0 ? textMatched : catPois).slice(0, 6);
    if (results.length > 0) {
      facts.push({
        title: isSv
          ? `Platser i Stockholm (${nonTransitCategories.map((c) => getPoiCategoryLabel(c, 'sv')).join(', ')})`
          : `Stockholm POIs (${nonTransitCategories.map((c) => getPoiCategoryLabel(c, 'en')).join(', ')})`,
        items: results.map((p) => {
          const hours = p.openingHours
            ? `${isSv ? 'OSM öppettider' : 'OSM Hours'}: ${p.openingHours}`
            : p.typicalHours ??
              (isSv
                ? 'Öppettider ej angivna (kolla Google Maps)'
                : 'Hours not listed (verify on Google Maps)');
          return `${p.name} (${getPoiCategoryShortLabel(p.category, lang)})${p.address ? ` — ${p.address}` : ''} · ${hours}`;
        }),
        links: results.slice(0, 3).map((p) => ({
          label: `${p.name} (Maps)`,
          url: buildGoogleMapsPlaceUrl(p),
        })),
      });
      answerParts.push(
        isSv
          ? `Matchande platser i Stockholm: ${results
              .slice(0, 3)
              .map((p) => `${p.name}${p.address ? ` (${p.address})` : ''}`)
              .join('; ')}.`
          : `Matching Stockholm places: ${results
              .slice(0, 3)
              .map((p) => `${p.name}${p.address ? ` (${p.address})` : ''}`)
              .join('; ')}.`
      );
    }
  }

  // Fallback if query didn't match any suburb, station, or POI category
  if (facts.length === 0) {
    return {
      instantAnswer: isSv
        ? `Prova att fråga om någon av Stockholms ${NEIGHBORHOODS.length} stadsdelar (t.ex. Vasastan, Hornstull, Alvik eller Liljeholmen), en tunnelbanestation (utgångar, väderskydd, service) eller lokala platser (gym, ICA, parker, museer, öppettider).`
        : `Try asking about any of the ${NEIGHBORHOODS.length} Stockholm suburbs (like Vasastan, Hornstull, Alvik, or Liljeholmen), a Red/Green/Blue metro station (exits, platform shelter, amenities), or local POIs (gyms, ICA, parks, museums, opening hours).`,
      facts: [
        {
          title: isSv
            ? 'Vad jag kan svara på från lokal Stockholmsdata'
            : 'What I can answer from local Stockholm data',
          items: isSv
            ? [
                `Stationsutgångar, underjordiska vs. utomhusperronger, hissar och service (${METRO_STATIONS.length} stationer).`,
                `Trygghetsomdömen, hyresnivåer, parker, kultur och årliga evenemang (alla ${NEIGHBORHOODS.length} områden).`,
                'Närliggande matbutiker, gym, bibliotek, köpcentrum, museer och öppettider.',
              ]
            : [
                `Station exits, underground vs. open-air platforms, elevators, and amenities (${METRO_STATIONS.length} Red, Green & Blue stations).`,
                `Suburb safety summaries, rent ranges, parks, culture, and annual events (all ${NEIGHBORHOODS.length} suburbs).`,
                'Nearby supermarkets, gyms, libraries, malls, museums, and typical/OSM opening hours.',
              ],
        },
      ],
      llmContext: '',
      actions: { summaryLabels: [] },
    };
  }

  const summaryLabels: string[] = [];
  const actions: AssistantAction = { summaryLabels };

  if (matchedHoods.length > 0 && !(usedImplicitFallback && ctx.selectedNeighborhoodIds.length === 0)) {
    actions.focusNeighborhoodIds = matchedHoods.map((h) => h.id);
    actions.highlightNeighborhoodId = matchedHoods[0].id;
    summaryLabels.push(
      `${isSv ? 'Karta & kort' : 'Map & Card'}: ${matchedHoods.map((h) => h.name).join(', ')}`
    );
  }
  if (primaryStation && (!primaryHood || matchedStations.length === 1)) {
    actions.flyTo = { lat: primaryStation.lat, lng: primaryStation.lng, zoom: 15 };
    if (matchedHoods.length === 0) {
      summaryLabels.push(`${isSv ? 'Karta' : 'Map'}: ${primaryStation.name}`);
    }
  } else if (primaryHood) {
    actions.flyTo = { lat: primaryHood.center.lat, lng: primaryHood.center.lng, zoom: 14 };
  }
  if (categoriesToInspect.length > 0) {
    actions.enablePoiCategories = categoriesToInspect;
    summaryLabels.push(
      `${isSv ? 'Lager' : 'Layers'}: ${categoriesToInspect.map((c) => getPoiCategoryShortLabel(c, lang)).join(', ')}`
    );
  }

  const llmContext = facts
    .map((f) => `${f.title}:\n- ${f.items.join('\n- ')}`)
    .join('\n\n')
    .slice(0, 3500);

  return {
    instantAnswer: answerParts.join(' '),
    facts,
    llmContext,
    actions,
    matchedNeighborhoodId: primaryHood?.id,
    matchedStationId: primaryStation?.id,
  };
}
