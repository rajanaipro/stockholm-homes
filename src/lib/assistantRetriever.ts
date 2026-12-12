import { METRO_STATIONS } from '../data/metro';
import { NEIGHBORHOOD_EXTRAS } from '../data/neighborhoodExtras';
import {
  buildQasaAreaUrl,
  buildSamtryggAreaUrl,
  NEIGHBORHOODS,
} from '../data/neighborhoods';
import { getStationDetail } from '../data/stationDetails';
import { FALLBACK_POIS } from '../data/fallbackPois';
import { getDirectToCentralenInfo } from './areaFilters';
import { computeCommute, haversineKm } from './commute';
import { pointInPolygon } from './geo';
import {
  buildGoogleMapsPlaceUrl,
  getTypicalHoursForPoi,
  POI_CATEGORY_META,
} from './overpass';
import type {
  AssistantAction,
  AssistantFactSection,
  CitationLink,
  LiveStockholmWeather,
  MetroStation,
  Neighborhood,
  OfficeLocation,
  PoiCategory,
  PoiItem,
} from '../types';

export function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .replace(/[åä]/g, 'a')
    .replace(/ö/g, 'o')
    .replace(/[éèê]/g, 'e')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const POI_KEYWORD_MAP: Array<{ category: PoiCategory; keywords: string[] }> = [
  { category: 'ica', keywords: ['ica', 'ica maxi', 'ica kvantum', 'ica nara', 'ica supermarket'] },
  { category: 'hemkop', keywords: ['hemkop'] },
  { category: 'coop', keywords: ['coop'] },
  { category: 'other_grocer', keywords: ['willys', 'lidl', 'city gross', 'grocer', 'supermarket', 'grocery'] },
  { category: 'gym', keywords: ['gym', 'gyms', 'fitness', 'sats', 'friskis', 'fitness24seven', 'nordic wellness', 'workout'] },
  { category: 'salon', keywords: ['salon', 'salons', 'haircut', 'hairdresser', 'barber'] },
  { category: 'park', keywords: ['park', 'parks', 'nature', 'beach', 'trail', 'trails', 'forest', 'lake'] },
  { category: 'museum_historic', keywords: ['museum', 'museums', 'historic', 'history', 'culture', 'cultural', 'slott', 'palace'] },
  { category: 'pub_restaurant', keywords: ['restaurant', 'restaurants', 'pub', 'pubs', 'bar', 'bars', 'cafe', 'cafes', 'dining', 'food', 'eat', 'bakery'] },
  { category: 'cinema', keywords: ['cinema', 'cinemas', 'movie', 'movies', 'film'] },
  { category: 'library', keywords: ['library', 'libraries', 'bibliotek'] },
  { category: 'mall', keywords: ['mall', 'malls', 'shopping', 'galleria', 'centrum'] },
  { category: 'school', keywords: ['school', 'schools', 'kindergarten', 'preschool'] },
  { category: 'university', keywords: ['university', 'universities', 'college', 'kth', 'konstfack', 'campus'] },
  { category: 'office_complex', keywords: ['office', 'offices', 'coworking'] },
  { category: 'pharmacy', keywords: ['pharmacy', 'pharmacies', 'apotek'] },
  { category: 'clinic', keywords: ['clinic', 'clinics', 'hospital', 'doctor', 'healthcare', 'vardcentral'] },
  { category: 'train_station', keywords: ['pendeltag', 'commuter rail', 'roslagsbanan', 'train station'] },
  { category: 'tram_stop', keywords: ['tram', 'trams', 'tvarbanan', 'nockebybanan', 'lidingobanan'] },
  { category: 'bus_stop', keywords: ['bus', 'buses', 'bus stop'] },
  { category: 'airport', keywords: ['airport', 'airports', 'arlanda', 'bromma airport', 'flygbussarna', 'flight'] },
  { category: 'ferry', keywords: ['ferry', 'ferries', 'boat', 'boats', 'pier', 'piers', 'waxholm'] },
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
}

export interface RetrievedAssistantResult {
  instantAnswer: string;
  facts: AssistantFactSection[];
  llmContext: string;
  actions: AssistantAction;
  matchedNeighborhoodId?: string;
  matchedStationId?: string;
}

const SUBURB_ALIASES: Array<{ keyword: string; hoodId: string }> = [
  // Inner City
  { keyword: 'norrmalm', hoodId: 'vasastan' },
  { keyword: 'centralen', hoodId: 'vasastan' },
  { keyword: 'hotorget', hoodId: 'vasastan' },
  { keyword: 'hagastaden', hoodId: 'vasastan' },
  { keyword: 'birkastan', hoodId: 'vasastan' },
  { keyword: 'st eriksplan', hoodId: 'vasastan' },
  { keyword: 'odenplan', hoodId: 'vasastan' },
  { keyword: 'gamla stan', hoodId: 'sodermalm' },
  { keyword: 'old town', hoodId: 'sodermalm' },
  { keyword: 'slussen', hoodId: 'sodermalm' },
  { keyword: 'sofo', hoodId: 'sodermalm' },
  { keyword: 'soder', hoodId: 'sodermalm' },
  { keyword: 'medis', hoodId: 'sodermalm' },
  { keyword: 'medborgarplatsen', hoodId: 'sodermalm' },
  { keyword: 'skanstull', hoodId: 'sodermalm' },
  { keyword: 'mariatorget', hoodId: 'sodermalm' },
  { keyword: 'tanto', hoodId: 'hornstull' },
  { keyword: 'hornsberg', hoodId: 'kristineberg' },
  { keyword: 'fridhemsplan', hoodId: 'kungsholmen' },
  { keyword: 'lindhagen', hoodId: 'stadshagen' },
  { keyword: 'essingen', hoodId: 'fredhall' },
  { keyword: 'djurgarden', hoodId: 'ostermalm' },
  { keyword: 'karlaplan', hoodId: 'ostermalm' },
  { keyword: 'stureplan', hoodId: 'ostermalm' },
  { keyword: 'frihamnen', hoodId: 'gardet' },
  { keyword: 'norra djurgardsstaden', hoodId: 'hjorthagen' },
  { keyword: 'ropsten', hoodId: 'hjorthagen' },

  // Red North & North
  { keyword: 'stocksund', hoodId: 'danderyd' },
  { keyword: 'djursholm', hoodId: 'danderyd' },
  { keyword: 'morby', hoodId: 'danderyd' },
  { keyword: 'enebyberg', hoodId: 'danderyd' },
  { keyword: 'frescati', hoodId: 'bergshamra' },
  { keyword: 'universitetet', hoodId: 'bergshamra' },
  { keyword: 'ulriksdal', hoodId: 'bergshamra' },
  { keyword: 'hagaparken', hoodId: 'bergshamra' },
  { keyword: 'roslags nasby', hoodId: 'taby' },
  { keyword: 'nasbypark', hoodId: 'taby' },
  { keyword: 'arninge', hoodId: 'taby' },
  { keyword: 'helenelund', hoodId: 'sollentuna' },
  { keyword: 'haggvik', hoodId: 'sollentuna' },
  { keyword: 'edsberg', hoodId: 'sollentuna' },
  { keyword: 'rotebro', hoodId: 'sollentuna' },
  { keyword: 'norrviken', hoodId: 'sollentuna' },
  { keyword: 'tureberg', hoodId: 'sollentuna' },
  { keyword: 'vasby', hoodId: 'upplands-vasby' },
  { keyword: 'runby', hoodId: 'upplands-vasby' },
  { keyword: 'arlanda', hoodId: 'upplands-vasby' },

  // Red South & Southwest
  { keyword: 'liljeholmskajen', hoodId: 'liljeholmen' },
  { keyword: 'marievik', hoodId: 'liljeholmen' },
  { keyword: 'arstadal', hoodId: 'liljeholmen' },
  { keyword: 'ekensberg', hoodId: 'grondal' },
  { keyword: 'vinterviken', hoodId: 'aspudden' },
  { keyword: 'kransen', hoodId: 'midsommarkransen' },
  { keyword: 'konstfack', hoodId: 'telefonplan' },
  { keyword: 'hagersten', hoodId: 'hagerstensasen' },
  { keyword: 'axelsberg', hoodId: 'ornsberg' },
  { keyword: 'langbro', hoodId: 'fruangen' },
  { keyword: 'segeltorp', hoodId: 'fruangen' },
  { keyword: 'kungens kurva', hoodId: 'skarholmen' },
  { keyword: 'heron city', hoodId: 'skarholmen' },
  { keyword: 'skhlm', hoodId: 'skarholmen' },
  { keyword: 'varby', hoodId: 'varberg' },
  { keyword: 'masmo', hoodId: 'varberg' },
  { keyword: 'fittja', hoodId: 'alby' },
  { keyword: 'hallunda', hoodId: 'norsborg' },
  { keyword: 'slagsta', hoodId: 'norsborg' },
  { keyword: 'subtopia', hoodId: 'alby' },
  { keyword: 'flemingsberg', hoodId: 'huddinge' },
  { keyword: 'stuvsta', hoodId: 'huddinge' },
  { keyword: 'trangsund', hoodId: 'huddinge' },
  { keyword: 'skogas', hoodId: 'huddinge' },
  { keyword: 'tullinge', hoodId: 'tumba' },
  { keyword: 'uttran', hoodId: 'tumba' },
  { keyword: 'hagelby', hoodId: 'tumba' },
  { keyword: 'tom tits', hoodId: 'sodertalje' },
  { keyword: 'ostertalje', hoodId: 'sodertalje' },

  // Green West & Northwest
  { keyword: 'bromma', hoodId: 'brommaplan' },
  { keyword: 'bromma blocks', hoodId: 'brommaplan' },
  { keyword: 'ulvsunda', hoodId: 'alvik' },
  { keyword: 'akeshov', hoodId: 'brommaplan' },
  { keyword: 'angby', hoodId: 'blackeberg' },
  { keyword: 'stora mossen', hoodId: 'abrahamsberg' },
  { keyword: 'islandstorget', hoodId: 'blackeberg' },
  { keyword: 'nockeby', hoodId: 'alvik' },
  { keyword: 'appelviken', hoodId: 'alvik' },
  { keyword: 'alsten', hoodId: 'alvik' },
  { keyword: 'traneberg', hoodId: 'alvik' },
  { keyword: 'minneberg', hoodId: 'alvik' },
  { keyword: 'mariehall', hoodId: 'sundbyberg' },
  { keyword: 'annendal', hoodId: 'sundbyberg' },
  { keyword: 'grimsta', hoodId: 'vallingby' },
  { keyword: 'racksta', hoodId: 'vallingby' },
  { keyword: 'johannelund', hoodId: 'vallingby' },
  { keyword: 'hasselby gard', hoodId: 'hasselby' },
  { keyword: 'hasselby strand', hoodId: 'hasselby' },
  { keyword: 'lovsta', hoodId: 'hasselby' },
  { keyword: 'riddersvik', hoodId: 'hasselby' },
  { keyword: 'barkarby', hoodId: 'jarfalla' },
  { keyword: 'jakobsberg', hoodId: 'jarfalla' },
  { keyword: 'kallhall', hoodId: 'jarfalla' },
  { keyword: 'veddesta', hoodId: 'jarfalla' },
  { keyword: 'gorvaln', hoodId: 'jarfalla' },

  // Green South & Southeast
  { keyword: 'sjostad', hoodId: 'hammarby-sjostad' },
  { keyword: 'hammarby', hoodId: 'hammarby-sjostad' },
  { keyword: 'luma', hoodId: 'hammarby-sjostad' },
  { keyword: 'henriksdal', hoodId: 'hammarby-sjostad' },
  { keyword: 'hammarbybacken', hoodId: 'hammarby-sjostad' },
  { keyword: 'arsta', hoodId: 'enskede' },
  { keyword: 'globen', hoodId: 'enskede' },
  { keyword: 'gullmarsplan', hoodId: 'enskede' },
  { keyword: 'johanneshov', hoodId: 'enskede' },
  { keyword: 'stureby', hoodId: 'enskede' },
  { keyword: 'svedmyra', hoodId: 'enskede' },
  { keyword: 'blasut', hoodId: 'hammarbyhojden' },
  { keyword: 'sandsborg', hoodId: 'enskede' },
  { keyword: 'tallkrogen', hoodId: 'hokarangen' },
  { keyword: 'skogskyrkogarden', hoodId: 'karrtorp' },
  { keyword: 'gubbangen', hoodId: 'hokarangen' },
  { keyword: 'bagis', hoodId: 'bagarmossen' },
  { keyword: 'nackareservatet', hoodId: 'bagarmossen' },
  { keyword: 'flaten', hoodId: 'skarpnack' },
  { keyword: 'farsta strand', hoodId: 'farsta' },
  { keyword: 'fagersjo', hoodId: 'farsta' },
  { keyword: 'bandhagen', hoodId: 'hogdalen' },
  { keyword: 'ragsved', hoodId: 'hagsatra' },
  { keyword: 'alvsjo', hoodId: 'hagsatra' },
  { keyword: 'ormkarr', hoodId: 'hagsatra' },
  { keyword: 'solberga', hoodId: 'telefonplan' },

  // Blue Line
  { keyword: 'solna', hoodId: 'solna-centrum' },
  { keyword: 'solna strand', hoodId: 'huvudsta' },
  { keyword: 'arenastaden', hoodId: 'solna-centrum' },
  { keyword: 'mall of scandinavia', hoodId: 'solna-centrum' },
  { keyword: 'frosunda', hoodId: 'solna-centrum' },
  { keyword: 'hagalund', hoodId: 'solna-centrum' },
  { keyword: 'vastra', hoodId: 'vastra-skogen' },
  { keyword: 'sumpan', hoodId: 'sundbyberg' },
  { keyword: 'ursvik', hoodId: 'rissne' },
  { keyword: 'spanga', hoodId: 'tensta' },
  { keyword: 'jarva', hoodId: 'kista' },
  { keyword: 'kista galleria', hoodId: 'kista' },
  { keyword: 'akalla by', hoodId: 'akalla' },

  // East & Southeast Greater Stockholm
  { keyword: 'sickla', hoodId: 'nacka' },
  { keyword: 'nacka strand', hoodId: 'nacka' },
  { keyword: 'nacka forum', hoodId: 'nacka' },
  { keyword: 'finnboda', hoodId: 'nacka' },
  { keyword: 'kvarnholmen', hoodId: 'nacka' },
  { keyword: 'saltsjobaden', hoodId: 'nacka' },
  { keyword: 'orminge', hoodId: 'nacka' },
  { keyword: 'alta', hoodId: 'tyreso' },
  { keyword: 'fisksatra', hoodId: 'nacka' },
  { keyword: 'torsvik', hoodId: 'lidingo' },
  { keyword: 'larsberg', hoodId: 'lidingo' },
  { keyword: 'dalenum', hoodId: 'lidingo' },
  { keyword: 'gashaga', hoodId: 'lidingo' },
  { keyword: 'millesgarden', hoodId: 'lidingo' },
  { keyword: 'sticklinge', hoodId: 'lidingo' },
  { keyword: 'bollmora', hoodId: 'tyreso' },
  { keyword: 'tyresta', hoodId: 'tyreso' },
  { keyword: 'trollbacken', hoodId: 'tyreso' },
  { keyword: 'handen', hoodId: 'haninge' },
  { keyword: 'vega', hoodId: 'haninge' },
  { keyword: 'brandbergen', hoodId: 'haninge' },
  { keyword: 'jordbro', hoodId: 'haninge' },
  { keyword: 'vasterhaninge', hoodId: 'haninge' },
  { keyword: 'vendelso', hoodId: 'haninge' },
  { keyword: 'dalaro', hoodId: 'haninge' },
  { keyword: 'port 73', hoodId: 'haninge' },
];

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

function matchNeighborhoods(norm: string): Neighborhood[] {
  const matches: Neighborhood[] = [];
  for (const hood of NEIGHBORHOODS) {
    const normName = normalizeQuery(hood.name);
    const normId = normalizeQuery(hood.id);
    if (norm.includes(normName) || norm.includes(normId)) {
      matches.push(hood);
    }
  }

  if (matches.length === 0) {
    for (const alias of SUBURB_ALIASES) {
      if (new RegExp(`\\b${alias.keyword}\\b`).test(norm)) {
        const hood = NEIGHBORHOODS.find((h) => h.id === alias.hoodId);
        if (hood && !matches.includes(hood)) matches.push(hood);
      }
    }
  }

  if (matches.length === 0) {
    for (const hood of NEIGHBORHOODS) {
      if (hood.municipality === 'Stockholms stad') continue;
      const normMuni = normalizeQuery(hood.municipality);
      if (normMuni.length >= 4 && new RegExp(`\\b${normMuni}\\b`).test(norm)) {
        matches.push(hood);
      }
    }
  }

  if (matches.length === 0) {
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

function matchStations(norm: string): MetroStation[] {
  const matches: MetroStation[] = [];
  for (const st of METRO_STATIONS) {
    const normName = normalizeQuery(st.name);
    if (normName.length >= 4 && norm.includes(normName)) {
      matches.push(st);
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
  if (/\b(grocery|groceries|supermarket|supermarkets)\b/.test(norm)) {
    cats.add('ica');
    cats.add('hemkop');
    cats.add('coop');
  }
  return Array.from(cats);
}

function getPoiPool(pois: PoiItem[]): PoiItem[] {
  const withHours = (p: PoiItem): PoiItem => {
    if (p.openingHours || p.typicalHours) return p;
    const typicalHours = getTypicalHoursForPoi(p);
    return typicalHours ? { ...p, typicalHours } : p;
  };
  const merged = pois.map(withHours);
  for (const fb of FALLBACK_POIS) {
    if (!merged.some((p) => p.category === fb.category && haversineKm(p, fb) < 0.06)) {
      merged.push(withHours(fb));
    }
  }
  return merged;
}

function formatPlatformType(t: 'underground' | 'open-air' | 'covered-surface' | 'mixed'): string {
  if (t === 'underground') return 'Underground (heated rock/subsurface platform)';
  if (t === 'covered-surface') return 'Covered surface platform (sheltered roof)';
  if (t === 'mixed') return 'Mixed (partly underground / partly open-air)';
  return 'Open-air surface platform';
}

export function retrieveAssistantResponse(
  rawQuery: string,
  ctx: RetrieverContext
): RetrievedAssistantResult {
  const norm = normalizeQuery(rawQuery);
  let matchedHoods = matchNeighborhoods(norm);
  let matchedStations = matchStations(norm);
  const matchedCategories = matchPoiCategories(norm);

  const wantsStation =
    /\b(station|stations|transit|stop|stops|exit|exits|entrance|entrances|platform|elevator|escalator|accessible|accessibility|amenity|amenities|transfer|transfers|art|covered|underground|open air)\b/.test(
      norm
    );
  const wantsOtherStations = /\b(other stations|nearby stations|stations|transit|stops)\b/.test(norm);
  const wantsHours = /\b(hour|hours|open|opening|close|closing|early|late|24 7)\b/.test(norm);
  const wantsEvents = /\b(event|events|festival|market|markets|concert|concerts|annual|midsummer|christmas)\b/.test(norm);
  const wantsParks = /\b(park|parks|nature|trail|trails|beach|beaches|lake|swim|swimming|forest)\b/.test(norm);
  const wantsCulture = /\b(culture|cultural|museum|museums|history|historic)\b/.test(norm);
  const wantsThingsToDo =
    /\b(things to do|what to do|to do in|activities|visit|see|attractions|fun|weekend|highlights|explore|recommend)\b/.test(
      norm
    );
  const wantsCommute = /\b(commute|time|minutes|weather|winter|snow|wind|centralen|t-centralen|train)\b/.test(norm);
  const wantsSafety = /\b(safe|safety|crime|police|rent|price|cost|sek)\b/.test(norm);
  const wantsCompare =
    /\b(compare|comparison|versus|vs|difference|differences|better|rank|side by side)\b/.test(
      norm
    );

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
        const m = rent.replace(/,/g, '').match(/\d+/);
        return m ? Number(m[0]) : Infinity;
      };

      const ranked = comparePool
        .slice(0, 10)
        .map((hood) => ({
          hood,
          direct: getDirectToCentralenInfo(hood),
          minRent: parseMinRent(hood.rentRangeSek),
        }))
        .sort((a, b) => a.direct.totalMinutes - b.direct.totalMinutes);

      const fastest = ranked[0];
      const cheapest = [...ranked].sort((a, b) => a.minRent - b.minRent)[0];
      const shelteredCount = ranked.filter((r) => r.hood.weatherCommute.tier === 'sheltered').length;
      const highSafetyNames = ranked
        .filter((r) => r.hood.safetyTier === 'high')
        .map((r) => r.hood.name);

      const capNote =
        totalAvailable > 10 ? ` (showing top 10 of ${totalAvailable} areas)` : '';

      const instantAnswer = [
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
          title: `Quick Comparison (${ranked.length} suburbs${capNote})`,
          items: ranked.map(
            ({ hood, direct }) =>
              `${hood.name} (${hood.corridor}) · ~${direct.totalMinutes}m to T-Centralen (${direct.station.name}) · ${hood.rentRangeSek} · ${hood.safetyLabel} · ${hood.weatherCommute.label}`
          ),
          links: ranked.slice(0, 4).map(({ hood }) => ({
            label: `Qasa: ${hood.name}`,
            url: buildQasaAreaUrl(hood.searchAreaQuery),
          })),
        },
        {
          title: 'Vibe & Highlights',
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
          summaryLabels: [`Comparing ${ranked.length} suburbs`],
        },
      };
    }
  }

  const isCityWideQuery =
    /\b(best|top|which|all|cheapest|safest|sheltered|winter)\b.*\b(suburbs?|areas?|neighborhoods?|neighbourhoods?)\b/i.test(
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
    const facts: AssistantFactSection[] = [
      {
        title: 'Best Winter-Sheltered Suburbs (Underground / Indoor Stations)',
        items: sheltered.map((h) => {
          const st = METRO_STATIONS.find((s) => s.name === h.servingStations[0]);
          const commute = st ? computeCommute(st, ctx.office, ctx.maxCommuteMinutes) : null;
          return `${h.name} (${h.weatherCommute.label})${commute ? ` — ~${commute.totalMinutes} min to ${ctx.office.name}` : ''}. ${h.weatherCommute.tip}`;
        }),
        links: [{ label: 'SL Travel Planner (EN)', url: 'https://sl.se/en' }],
      },
    ];
    if (ctx.liveWeather) {
      facts.unshift({
        title: 'Live Stockholm Weather',
        items: [
          `${ctx.liveWeather.temperatureC}°C (feels like ${ctx.liveWeather.feelsLikeC}°C), ${ctx.liveWeather.conditionLabel}, wind ${ctx.liveWeather.windKmh} km/h. ${ctx.liveWeather.advisory}`,
        ],
      });
    }
    const ids = sheltered.map((h) => h.id);
    return {
      instantAnswer: `For comfortable winter commutes, look at ${sheltered.map((h) => h.name).join(', ')}. They have underground or indoor station access. I focused these suburbs on the map for you.`,
      facts,
      llmContext: facts.map((f) => `${f.title}:\n- ${f.items.join('\n- ')}`).join('\n\n'),
      actions: {
        focusNeighborhoodIds: ids,
        highlightNeighborhoodId: ids[0],
        summaryLabels: [`Map: ${sheltered.length} sheltered suburbs`],
      },
    };
  }

  const primaryHood = matchedHoods[0];
  const primaryStation = matchedStations[0];
  const facts: AssistantFactSection[] = [];
  const answerParts: string[] = [];

  // 1. Station Details
  if (primaryStation && (wantsStation || !primaryHood || matchedStations.length > 0)) {
    const detail = getStationDetail(primaryStation);
    const commute = computeCommute(primaryStation, ctx.office, ctx.maxCommuteMinutes);
    const stationItems: string[] = [
      `Lines: ${primaryStation.branches.join(', ')} (${primaryStation.lines.map((l) => l.toUpperCase()).join(' & ')})`,
      commute.isDirectWalk
        ? `Walk to ${ctx.office.name}: ~${commute.totalMinutes} min`
        : `Commute to ${ctx.office.name}: ~${commute.totalMinutes} min (${commute.trainMinutes}m train${commute.transferStation ? ` via ${commute.transferStation.name}` : ''} + ${commute.walkFromStationMinutes}m walk)`,
    ];
    if (detail) {
      stationItems.push(`Platform: ${formatPlatformType(detail.platformType)}`);
      stationItems.push(`Entrances / Exits: ${detail.entrances.join(' · ')}`);
      stationItems.push(`Accessibility: ${detail.accessibility}`);
      stationItems.push(`In-station amenities: ${detail.amenities.join(', ')}`);
      stationItems.push(`Connections: ${detail.transfers.join(', ')}`);
      stationItems.push(`Highlight: ${detail.artOrHighlight}`);
    } else {
      stationItems.push(
        'Detailed exit/amenity records are not stored for this outer stop—check the official SL station page for live elevator and exit info.'
      );
    }

    facts.push({
      title: `Station: ${primaryStation.name}`,
      items: stationItems,
      links: [
        { label: 'SL Travel Planner (EN)', url: 'https://sl.se/en' },
        {
          label: `Google Maps: ${primaryStation.name}`,
          url: `https://www.google.com/maps/search/?api=1&hl=en&query=${encodeURIComponent(`${primaryStation.name} tunnelbana Stockholm`)}`,
        },
      ],
    });

    if (detail && (wantsStation || !primaryHood)) {
      answerParts.push(
        `${primaryStation.name} (${primaryStation.branches.join(', ')}) has a ${detail.platformType} platform, ~${commute.totalMinutes} min to ${ctx.office.name}. Exits: ${detail.entrances.join('; ')}. Amenities: ${detail.amenities.slice(0, 3).join(', ')}.`
      );
    }
  }

  // 2. Suburb Overview, Parks, Culture, Events & Safety
  if (primaryHood) {
    const extra = NEIGHBORHOOD_EXTRAS[primaryHood.id];
    const suburbItems: string[] = [
      `Vibe: ${primaryHood.vibe}`,
      `Typical rent: ${primaryHood.rentRangeSek}`,
      `Safety: ${primaryHood.safetyLabel} — ${primaryHood.safetyNote}`,
      `Winter commute: ${primaryHood.weatherCommute.label}. ${primaryHood.weatherCommute.tip}`,
    ];

    if (wantsCulture || wantsEvents || wantsThingsToDo || !wantsStation) {
      suburbItems.push(`Dining & Entertainment: ${primaryHood.entertainmentAndDining}`);
      suburbItems.push(`Culture & History: ${primaryHood.cultureAndHistory}`);
      suburbItems.push(`Shopping: ${primaryHood.shopping}`);
    }

    if (extra) {
      if (wantsParks || wantsThingsToDo || !wantsStation) {
        suburbItems.push(`Parks & Nature: ${extra.parksAndNature.join(' · ')}`);
      }
      if (wantsEvents || wantsCulture || wantsThingsToDo || !wantsStation) {
        suburbItems.push(`Annual Events: ${extra.annualEvents.join(' · ')}`);
      }
      suburbItems.push(`Local Tips: ${extra.localTips.join(' ')}`);
    }

    const links: CitationLink[] = [
      { label: 'Qasa (EN)', url: buildQasaAreaUrl(primaryHood.searchAreaQuery) },
      { label: 'Samtrygg', url: buildSamtryggAreaUrl(primaryHood.searchAreaQuery, primaryHood.center) },
      ...primaryHood.citations.slice(0, 2),
    ];

    const suburbFact: AssistantFactSection = {
      title: `Suburb: ${primaryHood.name} (${primaryHood.corridor})`,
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
          `Things to do in ${primaryHood.name}: ${primaryHood.entertainmentAndDining} Culture & history: ${primaryHood.cultureAndHistory}${extra ? ` Parks & nature: ${extra.parksAndNature.join(', ')}. Annual events: ${extra.annualEvents.join(', ')}.` : ''}`
        );
      } else if (wantsEvents && extra) {
        answerParts.push(`${primaryHood.name} annual events include: ${extra.annualEvents.join('; ')}.`);
      } else if (wantsParks && extra) {
        answerParts.push(`${primaryHood.name} parks & nature: ${extra.parksAndNature.join('; ')}.`);
      } else if (wantsSafety) {
        answerParts.push(`${primaryHood.name}: ${primaryHood.safetyLabel} (${primaryHood.safetyNote}) Typical rent: ${primaryHood.rentRangeSek}.`);
      } else {
        answerParts.push(`${primaryHood.name} (${primaryHood.corridor}): ${primaryHood.vibe} Typical rent is ${primaryHood.rentRangeSek}.`);
      }
    }
  }

  // 3. Matching Local POIs & Opening Hours (plus nearby transit stations when asking about stations/transit)
  const poiPool = getPoiPool(ctx.pois);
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
          `${s.name} Metro (T — ${s.branches.join('/')}, ~${Math.round(haversineKm(anchor, s) * 1000)}m)`
      ),
      ...nearbyTransitPois.map(
        (p) =>
          `${p.name} (${POI_CATEGORY_META[p.category].shortLabel}, ~${Math.round(haversineKm(anchor, p) * 1000)}m)`
      ),
    ];

    if (transitItems.length > 0) {
      facts.push({
        title: `Other Stations & Transit Stops near ${primaryHood?.name ?? primaryStation?.name}`,
        items: transitItems,
        links: [{ label: 'SL Travel Planner (EN)', url: 'https://sl.se/en' }],
      });
      answerParts.push(
        `Other nearby stations & stops: ${transitItems.slice(0, 5).join('; ')}.`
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
    const areaPois = poiPool
      .filter((p) => {
        if (!nonTransitCategories.includes(p.category)) return false;
        if (primaryHood) {
          return pointInPolygon(p, primaryHood.polygon) || haversineKm(p, primaryHood.center) <= 1.2;
        }
        return haversineKm(p, anchor) <= 1.1;
      })
      .sort((a, b) => haversineKm(anchor, a) - haversineKm(anchor, b))
      .slice(0, 8);

    if (areaPois.length > 0) {
      facts.push({
        title: `Nearby POIs (${nonTransitCategories.map((c) => POI_CATEGORY_META[c].label).join(', ')})`,
        items: areaPois.map((p) => {
          const distM = Math.round(haversineKm(anchor, p) * 1000);
          const hours = p.openingHours
            ? `OSM Hours: ${p.openingHours}`
            : p.typicalHours ?? 'Hours not listed (verify on Google Maps)';
          return `${p.name} (${POI_CATEGORY_META[p.category].shortLabel}, ~${distM}m)${p.address ? ` — ${p.address}` : ''} · ${hours}`;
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
      answerParts.push(`Nearby places: ${topNames}.`);
    } else {
      facts.push({
        title: 'Nearby POIs',
        items: [
          `No cached ${nonTransitCategories.map((c) => POI_CATEGORY_META[c].label).join('/')} pins were inside ${primaryHood?.name ?? primaryStation?.name}. I turned on the map layer so live OpenStreetMap pins can load around this area.`,
        ],
      });
      answerParts.push(
        `I turned on the ${nonTransitCategories.map((c) => POI_CATEGORY_META[c].label).join(' & ')} layer on the map so you can inspect live places around ${primaryHood?.name ?? primaryStation?.name}.`
      );
    }
  } else if (nonTransitCategories.length > 0) {
    const words = norm.split(' ').filter((w) => w.length >= 4 && !FUZZY_STOP_WORDS.has(w));
    const catPois = poiPool.filter((p) => nonTransitCategories.includes(p.category));
    const textMatched = catPois.filter((p) => {
      const haystack = normalizeQuery(`${p.name} ${p.address ?? ''}`);
      return words.some((w) => haystack.includes(w));
    });
    const results = (textMatched.length > 0 ? textMatched : catPois).slice(0, 6);
    if (results.length > 0) {
      facts.push({
        title: `Stockholm POIs (${nonTransitCategories.map((c) => POI_CATEGORY_META[c].label).join(', ')})`,
        items: results.map((p) => {
          const hours = p.openingHours
            ? `OSM Hours: ${p.openingHours}`
            : p.typicalHours ?? 'Hours not listed (verify on Google Maps)';
          return `${p.name} (${POI_CATEGORY_META[p.category].shortLabel})${p.address ? ` — ${p.address}` : ''} · ${hours}`;
        }),
        links: results.slice(0, 3).map((p) => ({
          label: `${p.name} (Maps)`,
          url: buildGoogleMapsPlaceUrl(p),
        })),
      });
      answerParts.push(
        `Matching Stockholm places: ${results
          .slice(0, 3)
          .map((p) => `${p.name}${p.address ? ` (${p.address})` : ''}`)
          .join('; ')}.`
      );
    }
  }

  // Fallback if query didn't match any suburb, station, or POI category
  if (facts.length === 0) {
    return {
      instantAnswer:
        `Try asking about any of the ${NEIGHBORHOODS.length} Stockholm suburbs (like Vasastan, Hornstull, Alvik, or Liljeholmen), a Red/Green/Blue metro station (exits, platform shelter, amenities), or local POIs (gyms, ICA, parks, museums, opening hours).`,
      facts: [
        {
          title: 'What I can answer from local Stockholm data',
          items: [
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
    summaryLabels.push(`Map & Card: ${matchedHoods.map((h) => h.name).join(', ')}`);
  }
  if (primaryStation && (!primaryHood || matchedStations.length === 1)) {
    actions.flyTo = { lat: primaryStation.lat, lng: primaryStation.lng, zoom: 15 };
    if (matchedHoods.length === 0) {
      summaryLabels.push(`Map: ${primaryStation.name}`);
    }
  } else if (primaryHood) {
    actions.flyTo = { lat: primaryHood.center.lat, lng: primaryHood.center.lng, zoom: 14 };
  }
  if (categoriesToInspect.length > 0) {
    actions.enablePoiCategories = categoriesToInspect;
    summaryLabels.push(
      `Layers: ${categoriesToInspect.map((c) => POI_CATEGORY_META[c].shortLabel).join(', ')}`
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
