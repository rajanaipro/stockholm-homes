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
import { getCorridorLabel, getDirectToCentralenInfo } from './areaFilters';
import { computeCommute, haversineKm } from './commute';
import { buildLegendKnowledgeSnapshot } from './dataCache';
import { pointInPolygon } from './geo';
import {
  buildGoogleMapsPlaceUrl,
  getPoiCategoryLabel,
  getPoiCategoryShortLabel,
  getTypicalHoursForPoi,
} from './overpass';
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

function getPoiPool(pois: PoiItem[], lang: Language): PoiItem[] {
  const withHours = (p: PoiItem): PoiItem => {
    if (p.openingHours || p.typicalHours) return p;
    const typicalHours = getTypicalHoursForPoi(p, lang);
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
    /\b(lineage|methodology|calculated|calculate|how are safety|safety score|safety scores|safety tier|safety tiers|above average|above-average|mixed|high safety|trygghetsbetyg|datakallor|beraknas|over medel|blandad|hog trygghet|trygghetsmatningen|kolada|n07403|utsatta)\b/.test(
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

      const requestedTier = /\b(mixed|blandad)\b/.test(norm)
        ? 'mixed'
        : /\b(above average|above-average|over medel)\b/.test(norm)
          ? 'above-average'
          : /\b(high safety|hog trygghet)\b/.test(norm)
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
              ? `${hood.name} (${getCorridorLabel(hood.corridor, 'sv')}) · ~${direct.totalMinutes}m till T-Centralen (${direct.station.name}) · ${hood.rentRangeSek} · ${hood.safetyLabel} · ${hood.weatherCommute.label}`
              : `${hood.name} (${hood.corridor}) · ~${direct.totalMinutes}m to T-Centralen (${direct.station.name}) · ${hood.rentRangeSek} · ${hood.safetyLabel} · ${hood.weatherCommute.label}`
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
      `${isSv ? 'Trygghet' : 'Safety'}: ${primaryHood.safetyLabel} — ${primaryHood.safetyNote}${safetyExtras.length > 0 ? ` (${safetyExtras.join(' · ')})` : ''}`,
      `${isSv ? 'Vinterpendling' : 'Winter commute'}: ${primaryHood.weatherCommute.label}. ${primaryHood.weatherCommute.tip}`,
    ];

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
            ? `${primaryHood.name}: ${primaryHood.safetyLabel} (${primaryHood.safetyNote}) Typisk hyra: ${primaryHood.rentRangeSek}.`
            : `${primaryHood.name}: ${primaryHood.safetyLabel} (${primaryHood.safetyNote}) Typical rent: ${primaryHood.rentRangeSek}.`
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
  const poiPool = getPoiPool(ctx.pois, lang);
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
    const catPois = poiPool.filter((p) => nonTransitCategories.includes(p.category));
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
