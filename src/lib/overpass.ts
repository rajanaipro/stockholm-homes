import { FALLBACK_POIS } from '../data/fallbackPois';
import { METRO_STATIONS } from '../data/metro';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import { STATION_DETAILS } from '../data/stationDetails';
import { haversineKm } from './commute';
import {
  ALL_POI_CATEGORIES,
  buildLegendKnowledgeSnapshot,
  CACHE_TTL_DAYS,
  type DataCacheMeta,
  loadCachedCategoryPois,
  loadCachedRoadRouting,
  loadCachedSafetyData,
  loadCachedSourcePois,
  saveCachedCategoryPois,
  saveCachedLegendData,
  saveCachedRoadRouting,
  saveCachedSafetyData,
  saveCachedSourcePois,
  saveCacheMeta,
} from './dataCache';
import { fetchOsrmStockholmDriving } from './driving';
import {
  fetchSlStockholmSites,
  fetchWikipediaStockholmPois,
  mergeAndDeduplicatePois,
} from './externalPoiSources';
import { fetchCrimeAndSafetySnapshot } from './safetyCache';
import { fetchStockholmWeather } from './weather';
import type { Language, LatLng, PoiCategory, PoiItem } from '../types';

export interface PoiCategoryMeta {
  label: string;
  shortLabel: string;
  group: 'primary' | 'secondary';
  color: string;
}

export const POI_CATEGORY_META: Record<PoiCategory, PoiCategoryMeta> = {
  ica: { label: 'ICA Grocery Stores', shortLabel: 'ICA', group: 'primary', color: '#E11D48' },
  hemkop: { label: 'Hemköp Stores', shortLabel: 'Hemköp', group: 'primary', color: '#EA580C' },
  coop: { label: 'Coop Stores', shortLabel: 'Coop', group: 'primary', color: '#16A34A' },
  gym: { label: 'Gyms & Fitness', shortLabel: 'Gyms', group: 'primary', color: '#7C3AED' },
  salon: { label: 'Salons (Hair & Beauty)', shortLabel: 'Salons', group: 'primary', color: '#DB2777' },
  park: { label: 'Parks & Waterfronts', shortLabel: 'Parks', group: 'secondary', color: '#15803D' },
  school: { label: 'Schools & Preschools', shortLabel: 'Schools', group: 'secondary', color: '#2563EB' },
  university: { label: 'Colleges & Universities', shortLabel: 'Universities', group: 'secondary', color: '#1D4ED8' },
  office_complex: { label: 'Office Complexes & Business Parks', shortLabel: 'Office Hubs', group: 'secondary', color: '#475569' },
  pharmacy: { label: 'Pharmacies (Apotek)', shortLabel: 'Apotek', group: 'secondary', color: '#0D9488' },
  clinic: { label: 'Clinics (Vårdcentral)', shortLabel: 'Clinics', group: 'secondary', color: '#DC2626' },
  other_grocer: { label: 'Other Grocers (Willys, Lidl, City Gross)', shortLabel: 'Other Grocers', group: 'secondary', color: '#B45309' },
  pub_restaurant: { label: 'Pubs & Restaurants', shortLabel: 'Pubs & Food', group: 'secondary', color: '#9333EA' },
  cinema: { label: 'Cinemas', shortLabel: 'Cinemas', group: 'secondary', color: '#4F46E5' },
  library: { label: 'Libraries (Bibliotek)', shortLabel: 'Libraries', group: 'secondary', color: '#0369A1' },
  mall: { label: 'Malls & Shopping Centers', shortLabel: 'Malls', group: 'secondary', color: '#9A6700' },
  museum_historic: { label: 'Museums & Historic Sites', shortLabel: 'Museums & History', group: 'secondary', color: '#92400E' },
  hotel: { label: 'Hotels & Stays', shortLabel: 'Hotels', group: 'secondary', color: '#4F46E5' },
  police_station: { label: 'Police Stations (Polisen)', shortLabel: 'Police', group: 'secondary', color: '#1E3A8A' },
  fire_station: { label: 'Fire Stations (Brandstation)', shortLabel: 'Fire Stations', group: 'secondary', color: '#EA580C' },
  hospital: { label: 'Hospitals & Emergency (Sjukhus)', shortLabel: 'Hospitals', group: 'secondary', color: '#B91C1C' },
  train_station: { label: 'Commuter Train Stations (J)', shortLabel: 'Trains (J)', group: 'primary', color: '#BE185D' },
  tram_stop: { label: 'Tram & Tvärbanan Stops (L)', shortLabel: 'Trams (L)', group: 'primary', color: '#D97706' },
  bus_stop: { label: 'SL Bus Stops & Hubs (B)', shortLabel: 'Buses (B)', group: 'primary', color: '#0284C7' },
  airport: { label: 'Airports & Express Hubs', shortLabel: 'Airports', group: 'primary', color: '#0369A1' },
  ferry: { label: 'Ferries & Boat Piers (F)', shortLabel: 'Ferries (F)', group: 'primary', color: '#0D9488' },
};

const POI_CATEGORY_SV: Record<PoiCategory, { label: string; shortLabel: string }> = {
  ica: { label: 'ICA-butiker', shortLabel: 'ICA' },
  hemkop: { label: 'Hemköp', shortLabel: 'Hemköp' },
  coop: { label: 'Coop', shortLabel: 'Coop' },
  gym: { label: 'Gym & träning', shortLabel: 'Gym' },
  salon: { label: 'Salonger (hår & skönhet)', shortLabel: 'Salonger' },
  park: { label: 'Parker & stränder', shortLabel: 'Parker' },
  school: { label: 'Skolor & förskolor', shortLabel: 'Skolor' },
  university: { label: 'Högskolor & universitet', shortLabel: 'Universitet' },
  office_complex: { label: 'Kontorskomplex & företagsparker', shortLabel: 'Kontor' },
  pharmacy: { label: 'Apotek', shortLabel: 'Apotek' },
  clinic: { label: 'Vårdcentraler', shortLabel: 'Vårdcentral' },
  other_grocer: { label: 'Övriga matbutiker (Willys, Lidl, City Gross)', shortLabel: 'Övrig mat' },
  pub_restaurant: { label: 'Pubar & restauranger', shortLabel: 'Mat & dryck' },
  cinema: { label: 'Biografer', shortLabel: 'Bio' },
  library: { label: 'Bibliotek', shortLabel: 'Bibliotek' },
  mall: { label: 'Köpcentrum & gallerior', shortLabel: 'Köpcentrum' },
  museum_historic: { label: 'Museer & historia', shortLabel: 'Museer' },
  hotel: { label: 'Hotell & boende', shortLabel: 'Hotell' },
  police_station: { label: 'Polisstationer', shortLabel: 'Polis' },
  fire_station: { label: 'Brandstationer', shortLabel: 'Brandstation' },
  hospital: { label: 'Sjukhus & akutmottagning', shortLabel: 'Sjukhus' },
  train_station: { label: 'Pendeltåg & tågstationer (J)', shortLabel: 'Tåg (J)' },
  tram_stop: { label: 'Spårvagn & Tvärbanan (L)', shortLabel: 'Spårvagn (L)' },
  bus_stop: { label: 'SL-bussar & knutpunkter (B)', shortLabel: 'Buss (B)' },
  airport: { label: 'Flygplatser & expressterminaler', shortLabel: 'Flygplats' },
  ferry: { label: 'Färjor & båtbryggor (F)', shortLabel: 'Färja (F)' },
};

export function getPoiCategoryLabel(category: PoiCategory, lang: Language = 'en'): string {
  return lang === 'sv' ? POI_CATEGORY_SV[category].label : POI_CATEGORY_META[category].label;
}

export function getPoiCategoryShortLabel(category: PoiCategory, lang: Language = 'en'): string {
  return lang === 'sv'
    ? POI_CATEGORY_SV[category].shortLabel
    : POI_CATEGORY_META[category].shortLabel;
}

export const PRIMARY_POI_CATEGORIES: PoiCategory[] = [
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
];
export const SECONDARY_POI_CATEGORIES: PoiCategory[] = [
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
  'hotel',
  'hospital',
  'police_station',
  'fire_station',
];

function safePoiHttpUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function toEnglishFriendlyUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    // Already English path or non-.se global site
    if (!host.endsWith('.se') || path.includes('/en') || path.includes('/english')) {
      return url;
    }
    return `https://translate.google.com/translate?sl=sv&tl=en&u=${encodeURIComponent(url)}`;
  } catch {
    return url;
  }
}

export function getPoiWebsiteUrl(poi: PoiItem, lang: Language = 'en'): string | null {
  const wrap = (url: string) => (lang === 'sv' ? url : toEnglishFriendlyUrl(url));
  if (poi.website) {
    return wrap(poi.website);
  }
  const lower = poi.name.toLowerCase();
  if (poi.category === 'ica' || /\bica\b/.test(lower)) {
    return wrap('https://www.ica.se/butiker/');
  }
  if (poi.category === 'hemkop' || lower.includes('hemköp') || lower.includes('hemkop')) {
    return wrap('https://www.hemkop.se/butiker');
  }
  if (poi.category === 'coop' || /\bcoop\b/.test(lower)) {
    return wrap('https://www.coop.se/butiker-erbjudanden/');
  }
  if (lower.includes('willys')) {
    return wrap('https://www.willys.se/butiker');
  }
  if (lower.includes('lidl')) {
    return wrap('https://www.lidl.se/c/hitta-butik/s10021536');
  }
  if (lower.includes('city gross')) {
    return wrap('https://www.citygross.se/butiker');
  }
  if (lower.includes('sats')) {
    return lang === 'sv' ? 'https://www.sats.se/' : 'https://www.sats.se/en/';
  }
  if (lower.includes('friskis')) {
    return wrap('https://www.friskissvettis.se/stockholm');
  }
  if (lower.includes('fitness24seven')) {
    return lang === 'sv' ? 'https://se.fitness24seven.com/' : 'https://se.fitness24seven.com/en/';
  }
  if (lower.includes('nordic wellness')) {
    return wrap('https://nordicwellness.se/');
  }
  if (lower.includes('apoteket')) {
    return wrap('https://www.apoteket.se/');
  }
  if (lower.includes('apotek hjärtat') || lower.includes('hjartat')) {
    return wrap('https://www.apotekhjartat.se/');
  }
  if (lower.includes('kronans apotek')) {
    return wrap('https://www.kronansapotek.se/');
  }
  if (lower.includes('filmstaden')) {
    return wrap('https://www.filmstaden.se/');
  }
  if (poi.category === 'library' || lower.includes('bibliotek')) {
    return lang === 'sv' ? 'https://biblioteket.stockholm.se/' : 'https://biblioteket.stockholm.se/en';
  }
  if (
    poi.category === 'train_station' ||
    poi.category === 'tram_stop' ||
    poi.category === 'bus_stop' ||
    poi.category === 'ferry'
  ) {
    return lang === 'sv' ? 'https://sl.se/' : 'https://sl.se/en';
  }
  return null;
}

export function classifyOsmElement(tags: Record<string, string>): PoiCategory | null {
  const combined = `${tags.name ?? ''} ${tags.brand ?? ''} ${tags.operator ?? ''}`.toLowerCase();
  const shop = tags.shop ?? '';
  const amenity = tags.amenity ?? '';
  const leisure = tags.leisure ?? '';

  if (shop === 'supermarket' || shop === 'convenience') {
    if (/\bica\b/.test(combined)) return 'ica';
    if (combined.includes('hemköp') || combined.includes('hemkop')) return 'hemkop';
    if (/\bcoop\b/.test(combined)) return 'coop';
    if (
      combined.includes('willys') ||
      combined.includes('lidl') ||
      combined.includes('city gross')
    ) {
      return 'other_grocer';
    }
    return null;
  }

  if (leisure === 'fitness_centre' || leisure === 'sports_centre') return 'gym';
  if (shop === 'hairdresser' || shop === 'beauty') return 'salon';
  if (leisure === 'park') return 'park';
  if (amenity === 'university' || amenity === 'college') return 'university';
  if (tags.building === 'office' || tags.landuse === 'commercial' || tags.office === 'company') {
    return 'office_complex';
  }
  if (amenity === 'school' || amenity === 'kindergarten') return 'school';
  if (amenity === 'pharmacy') return 'pharmacy';
  if (amenity === 'police') return 'police_station';
  if (amenity === 'fire_station') return 'fire_station';
  if (amenity === 'hospital' || tags.healthcare === 'hospital') return 'hospital';
  if (amenity === 'clinic' || amenity === 'doctors') return 'clinic';
  if (amenity === 'pub' || amenity === 'bar' || amenity === 'restaurant') return 'pub_restaurant';
  if (amenity === 'cinema') return 'cinema';
  if (amenity === 'library') return 'library';
  if (shop === 'mall') return 'mall';
  if (tags.tourism === 'museum' || (tags.historic && tags.name)) return 'museum_historic';
  if (
    tags.tourism === 'hotel' ||
    tags.tourism === 'hostel' ||
    tags.tourism === 'motel' ||
    tags.tourism === 'guest_house'
  ) {
    return 'hotel';
  }
  if (tags.railway === 'tram_stop') return 'tram_stop';
  if ((tags.railway === 'station' || tags.railway === 'halt') && tags.station !== 'subway') {
    return 'train_station';
  }
  if (tags.highway === 'bus_stop' || tags.amenity === 'bus_station') {
    return 'bus_stop';
  }
  if (tags.aeroway === 'aerodrome' || tags.aeroway === 'terminal') {
    return 'airport';
  }
  if (amenity === 'ferry_terminal') {
    return 'ferry';
  }

  return null;
}

// Greater Stockholm bounding box covering all 70 suburbs (Södertälje to Upplands Väsby, Norsborg to Nacka/Lidingö)
const STOCKHOLM_BBOX = '59.12,17.58,59.56,18.42';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
];

export function buildCategoryOverpassQuery(category: PoiCategory): string {
  switch (category) {
    case 'ica':
      return `[out:json][timeout:18];(nwr["shop"~"supermarket|convenience"]["name"~"ICA",i](${STOCKHOLM_BBOX});nwr["shop"~"supermarket|convenience"]["brand"~"ICA",i](${STOCKHOLM_BBOX}););out center 600;`;
    case 'hemkop':
      return `[out:json][timeout:18];(nwr["shop"~"supermarket|convenience"]["name"~"Hemköp|Hemkop",i](${STOCKHOLM_BBOX});nwr["shop"~"supermarket|convenience"]["brand"~"Hemköp|Hemkop",i](${STOCKHOLM_BBOX}););out center 500;`;
    case 'coop':
      return `[out:json][timeout:18];(nwr["shop"~"supermarket|convenience"]["name"~"Coop",i](${STOCKHOLM_BBOX});nwr["shop"~"supermarket|convenience"]["brand"~"Coop",i](${STOCKHOLM_BBOX}););out center 500;`;
    case 'other_grocer':
      return `[out:json][timeout:18];(nwr["shop"~"supermarket|convenience"]["name"~"Willys|Lidl|City Gross|Tempo|Matrebellerna|Matvärlden|Handlar'n",i](${STOCKHOLM_BBOX});nwr["shop"~"supermarket|convenience"]["brand"~"Willys|Lidl|City Gross|Tempo",i](${STOCKHOLM_BBOX}););out center 700;`;
    case 'gym':
      return `[out:json][timeout:18];(nwr["leisure"="fitness_centre"](${STOCKHOLM_BBOX});nwr["sport"="fitness"](${STOCKHOLM_BBOX});nwr["leisure"="sports_centre"]["name"~"SATS|Friskis|Fitness24Seven|Nordic Wellness|STC|Puls|Actic|Gym|CrossFit|Klätter",i](${STOCKHOLM_BBOX});nwr["brand"~"SATS|Friskis|Fitness24Seven|Nordic Wellness|STC|Puls|Actic",i](${STOCKHOLM_BBOX}););out center 1000;`;
    case 'salon':
      return `[out:json][timeout:18];(nwr["shop"~"hairdresser|beauty"](${STOCKHOLM_BBOX}););out center 600;`;
    case 'park':
      return `[out:json][timeout:18];(nwr["leisure"~"park|nature_reserve|garden"]["name"](${STOCKHOLM_BBOX}););out center 600;`;
    case 'school':
      return `[out:json][timeout:18];(nwr["amenity"~"school|kindergarten"]["name"](${STOCKHOLM_BBOX}););out center 600;`;
    case 'university':
      return `[out:json][timeout:18];(nwr["amenity"~"university|college"]["name"](${STOCKHOLM_BBOX}););out center 200;`;
    case 'office_complex':
      return `[out:json][timeout:18];(nwr["building"="office"]["name"](${STOCKHOLM_BBOX});nwr["landuse"="commercial"]["name"](${STOCKHOLM_BBOX}););out center 350;`;
    case 'pharmacy':
      return `[out:json][timeout:18];(nwr["amenity"="pharmacy"](${STOCKHOLM_BBOX}););out center 450;`;
    case 'clinic':
      return `[out:json][timeout:18];(nwr["amenity"~"clinic|hospital"]["name"](${STOCKHOLM_BBOX});nwr["healthcare"~"clinic|centre|doctor|hospital"]["name"](${STOCKHOLM_BBOX}););out center 500;`;
    case 'pub_restaurant':
      return `[out:json][timeout:18];(nwr["amenity"~"pub|bar|restaurant|cafe"]["name"](${STOCKHOLM_BBOX}););out center 1000;`;
    case 'cinema':
      return `[out:json][timeout:18];(nwr["amenity"="cinema"](${STOCKHOLM_BBOX}););out center 180;`;
    case 'library':
      return `[out:json][timeout:18];(nwr["amenity"="library"](${STOCKHOLM_BBOX}););out center 200;`;
    case 'mall':
      return `[out:json][timeout:18];(nwr["shop"~"mall|department_store"]["name"](${STOCKHOLM_BBOX}););out center 250;`;
    case 'museum_historic':
      return `[out:json][timeout:18];(nwr["tourism"~"museum|gallery|attraction"]["name"](${STOCKHOLM_BBOX});nwr["historic"~"castle|palace|monument|memorial|manor|fort|ruins"]["name"](${STOCKHOLM_BBOX}););out center 400;`;
    case 'hotel':
      return `[out:json][timeout:18];(nwr["tourism"~"^(hotel|hostel|motel|guest_house)$"]["name"](${STOCKHOLM_BBOX}););out center 450;`;
    case 'police_station':
      return `[out:json][timeout:18];(nwr["amenity"="police"](${STOCKHOLM_BBOX}););out center 120;`;
    case 'fire_station':
      return `[out:json][timeout:18];(nwr["amenity"="fire_station"](${STOCKHOLM_BBOX}););out center 120;`;
    case 'hospital':
      return `[out:json][timeout:18];(nwr["amenity"="hospital"](${STOCKHOLM_BBOX});nwr["healthcare"="hospital"](${STOCKHOLM_BBOX}););out center 120;`;
    case 'train_station':
      return `[out:json][timeout:18];(nwr["railway"~"station|halt"]["station"!="subway"]["name"](${STOCKHOLM_BBOX}););out center 250;`;
    case 'tram_stop':
      return `[out:json][timeout:18];(nwr["railway"="tram_stop"]["name"](${STOCKHOLM_BBOX}););out center 300;`;
    case 'bus_stop':
      return `[out:json][timeout:18];(nwr["amenity"="bus_station"]["name"](${STOCKHOLM_BBOX});node["highway"="bus_stop"]["name"](${STOCKHOLM_BBOX}););out center 700;`;
    case 'airport':
      return `[out:json][timeout:15];(nwr["aeroway"~"aerodrome|terminal"]["name"](59.12,17.58,59.70,18.42););out center 60;`;
    case 'ferry':
      return `[out:json][timeout:18];(nwr["amenity"="ferry_terminal"]["name"](${STOCKHOLM_BBOX}););out center 160;`;
  }
}

const categoryCache = new Map<PoiCategory, PoiItem[]>();

export function clearPoiCache(): void {
  categoryCache.clear();
}

interface OverpassElement {
  id: number;
  type: 'node' | 'way' | 'relation';
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export function getTypicalHoursForPoi(
  poi: Pick<PoiItem, 'category' | 'name'>,
  lang: Language = 'en'
): string | undefined {
  const n = poi.name.toLowerCase();
  if (poi.category === 'ica' || poi.category === 'hemkop' || poi.category === 'coop' || poi.category === 'other_grocer') {
    if (n.includes('maxi') || n.includes('kvantum')) {
      return lang === 'sv'
        ? 'Vanligtvis: Dagligen 07:00–22:00 eller 23:00 (kolla länk)'
        : 'Typical: Daily 07:00–22:00 or 23:00 (verify via link)';
    }
    return lang === 'sv'
      ? 'Vanligtvis: Dagligen 07:00–22:00 (kolla länk)'
      : 'Typical: Daily 07:00–22:00 (verify via link)';
  }
  if (poi.category === 'gym') {
    if (n.includes('fitness24seven')) {
      return lang === 'sv' ? 'Vanligtvis: Öppet dygnet runt med medlemskort' : 'Typical: Open 24/7 with member keycard';
    }
    if (n.includes('sats') || n.includes('nordic wellness') || n.includes('friskis')) {
      return lang === 'sv'
        ? 'Vanligtvis: Mån–fre 06:00–22:00, lör–sön 08:00–20:00'
        : 'Typical: Mon–Fri 06:00–22:00, Sat–Sun 08:00–20:00';
    }
    return lang === 'sv'
      ? 'Vanligtvis: Mån–fre 06:30–22:00, lör–sön 08:00–20:00'
      : 'Typical: Mon–Fri 06:30–22:00, Sat–Sun 08:00–20:00';
  }
  if (poi.category === 'mall') {
    return lang === 'sv'
      ? 'Vanligtvis: Mån–fre 10:00–20:00, lör–sön 10:00–18:00'
      : 'Typical: Mon–Fri 10:00–20:00, Sat–Sun 10:00–18:00';
  }
  if (poi.category === 'pharmacy') {
    return lang === 'sv'
      ? 'Vanligtvis: Mån–fre 09:00–19:00, lör 10:00–16:00'
      : 'Typical: Mon–Fri 09:00–19:00, Sat 10:00–16:00';
  }
  if (poi.category === 'library') {
    return lang === 'sv'
      ? 'Vanligtvis: Mån–tor 10:00–19:00, fre–lör 10:00–16:00'
      : 'Typical: Mon–Thu 10:00–19:00, Fri–Sat 10:00–16:00';
  }
  if (poi.category === 'museum_historic') {
    return lang === 'sv'
      ? 'Vanligtvis: Tis–sön 11:00–17:00 (ofta stängt mån)'
      : 'Typical: Tue–Sun 11:00–17:00 (many closed Mon)';
  }
  if (poi.category === 'hotel') {
    return lang === 'sv'
      ? 'Vanligtvis: Reception dygnet runt (incheckning ~15:00)'
      : 'Typical: 24/7 reception (check-in ~15:00)';
  }
  if (poi.category === 'police_station') {
    return lang === 'sv'
      ? 'Vanligtvis: Mån–fre 08:00–16:00 (112 akut dygnet runt)'
      : 'Typical: Mon–Fri 08:00–16:00 (112 emergency 24/7)';
  }
  if (poi.category === 'fire_station') {
    return lang === 'sv'
      ? 'Vanligtvis: Utryckning dygnet runt (ring 112)'
      : 'Typical: 24/7 emergency dispatch (call 112)';
  }
  if (poi.category === 'hospital') {
    return lang === 'sv'
      ? 'Vanligtvis: Akutmottagning dygnet runt (ring 1177 / 112)'
      : 'Typical: 24/7 emergency care (call 1177 / 112)';
  }
  if (poi.category === 'salon') {
    return lang === 'sv'
      ? 'Vanligtvis: Mån–fre 09:00–18:00, lör 10:00–15:00'
      : 'Typical: Mon–Fri 09:00–18:00, Sat 10:00–15:00';
  }
  if (poi.category === 'pub_restaurant') {
    return lang === 'sv'
      ? 'Vanligtvis: Dagligen 11:30–23:00 (pubar senare fre–lör)'
      : 'Typical: Daily 11:30–23:00 (pubs later Fri–Sat)';
  }
  if (poi.category === 'cinema') {
    return lang === 'sv'
      ? 'Vanligtvis: Dagligen 13:00–22:30 (beroende på visningar)'
      : 'Typical: Daily 13:00–22:30 (showtime-dependent)';
  }
  if (poi.category === 'clinic') {
    return lang === 'sv'
      ? 'Vanligtvis: Mån–fre 08:00–17:00 (1177/tidsbokning)'
      : 'Typical: Mon–Fri 08:00–17:00 (1177/booking)';
  }
  if (poi.category === 'airport') {
    return lang === 'sv'
      ? 'Vanligtvis: Öppet dygnet runt (se flyg-/SL-tidtabell)'
      : 'Typical: 24/7 airport & express transfers (check flight/SL schedule)';
  }
  if (poi.category === 'ferry') {
    return lang === 'sv'
      ? 'Vanligtvis: Dagligen 06:30–22:00 (SL-båt 80/82/89)'
      : 'Typical: Daily 06:30–22:00 (SL boat lines 80/82/89)';
  }
  return undefined;
}

function enrichPoi(poi: PoiItem): PoiItem {
  if (poi.openingHours) return poi;
  const typicalHours = poi.typicalHours ?? getTypicalHoursForPoi(poi);
  return typicalHours ? { ...poi, typicalHours } : poi;
}

async function fetchSingleCategory(
  category: PoiCategory,
  fetcher: typeof fetch,
  bypassPersistentCache = false,
  externalSignal?: AbortSignal
): Promise<{ items: PoiItem[]; usedFallback: boolean }> {
  if (!bypassPersistentCache) {
    const cached = categoryCache.get(category);
    if (cached) {
      return { items: cached, usedFallback: false };
    }

    const persisted = await loadCachedCategoryPois(category);
    if (persisted && persisted.length > 0) {
      categoryCache.set(category, persisted);
      return { items: persisted, usedFallback: false };
    }
  }

  const fallbackForCat = FALLBACK_POIS.filter((p) => p.category === category).map(enrichPoi);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 14000);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    const query = buildCategoryOverpassQuery(category);
    let elements: OverpassElement[] = [];
    let lastError: Error | null = null;

    for (const endpoint of OVERPASS_ENDPOINTS) {
      if (controller.signal.aborted) break;
      try {
        const response = await fetcher(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body: `data=${encodeURIComponent(query)}`,
          signal: controller.signal,
        });
        if (!response.ok) {
          lastError = new Error(`Overpass HTTP ${response.status}`);
          continue;
        }
        const data = (await response.json()) as { elements?: OverpassElement[] };
        elements = data.elements ?? [];
        if (elements.length > 0) break;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error('Overpass fetch error');
      }
    }

    if (elements.length === 0 && lastError) {
      throw lastError;
    }
    const live: PoiItem[] = [];

    for (const el of elements) {
      if (!el.tags) continue;
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (lat === undefined || lng === undefined) continue;
      const name = el.tags.name || el.tags.brand || POI_CATEGORY_META[category].shortLabel;
      const address = [el.tags['addr:street'], el.tags['addr:housenumber']]
        .filter(Boolean)
        .join(' ');
      const website = safePoiHttpUrl(el.tags.website || el.tags['contact:website']);
      const openingHours = el.tags.opening_hours?.trim() || undefined;
      const highlights = el.tags.description?.trim() || undefined;
      live.push(
        enrichPoi({
          id: `osm-${el.type}-${el.id}`,
          name,
          category,
          lat,
          lng,
          osmId: String(el.id),
          osmType: el.type,
          address: address || undefined,
          website,
          openingHours,
          highlights,
          source: 'osm',
        })
      );
    }

    if (live.length === 0) {
      return { items: fallbackForCat, usedFallback: true };
    }

    // Always merge curated fallback items if not already present within 60m
    const merged = [...live];
    for (const fb of fallbackForCat) {
      if (!merged.some((m) => haversineKm(m, fb) < 0.06)) {
        merged.push(fb);
      }
    }

    categoryCache.set(category, merged);
    await saveCachedCategoryPois(category, merged);
    return { items: merged, usedFallback: false };
  } catch {
    // Do not permanently cache transient Overpass 429/network errors
    return { items: fallbackForCat, usedFallback: true };
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export interface CacheAllProgress {
  completed: number;
  total: number;
  currentCategory: PoiCategory;
  stageLabel?: string;
}

export interface CacheAllOptions {
  signal?: AbortSignal;
  forceRefresh?: boolean;
  politeDelayMs?: number;
  lang?: Language;
  onIncrementalPois?: (pois: PoiItem[]) => void;
}

export async function cacheAllStockholmData(
  onProgress?: (progress: CacheAllProgress) => void,
  fetcher: typeof fetch = fetch,
  options?: CacheAllOptions
): Promise<DataCacheMeta> {
  const signal = options?.signal;
  const forceRefresh = Boolean(options?.forceRefresh);
  const politeDelayMs = options?.politeDelayMs ?? (fetcher === fetch ? 900 : 0);
  const lang: Language = options?.lang ?? 'en';
  const total = ALL_POI_CATEGORIES.length + 5; // 22 OSM categories + EN Wikipedia + SV Wikipedia + SL + Crime & Safety + OSRM Road
  let completed = 0;
  let accumulated: PoiItem[] = [];

  const pushIncremental = (items: PoiItem[]) => {
    if (items.length === 0) return;
    accumulated = mergeAndDeduplicatePois(accumulated, items);
    options?.onIncrementalPois?.(accumulated);
  };

  // Run 1 polite sequential queue per host (Overpass, Wikipedia, SL) in parallel
  const overpassQueue = async () => {
    for (let i = 0; i < ALL_POI_CATEGORIES.length; i++) {
      if (signal?.aborted) break;
      const cat = ALL_POI_CATEGORIES[i];
      let items = !forceRefresh ? await loadCachedCategoryPois(cat) : null;
      let fetchedLive = false;
      if (!items || items.length === 0) {
        const res = await fetchSingleCategory(cat, fetcher, true, signal);
        items = res.items;
        fetchedLive = true;
        if (!signal?.aborted) {
          await saveCachedCategoryPois(cat, items);
          categoryCache.set(cat, items);
        }
      }
      pushIncremental(items);
      completed++;
      onProgress?.({
        completed,
        total,
        currentCategory: cat,
        stageLabel: `OSM: ${POI_CATEGORY_META[cat].shortLabel}`,
      });
      if (fetchedLive && politeDelayMs > 0 && i + 1 < ALL_POI_CATEGORIES.length && !signal?.aborted) {
        await new Promise((resolve) => setTimeout(resolve, politeDelayMs));
      }
    }
  };

  const wikipediaTask = async () => {
    if (signal?.aborted) return;
    let itemsEn = !forceRefresh ? await loadCachedSourcePois('wikipedia') : null;
    if (!itemsEn || itemsEn.length === 0) {
      itemsEn = await fetchWikipediaStockholmPois(
        fetcher,
        signal,
        fetcher === fetch ? 450 : 0,
        'en'
      );
      if (!signal?.aborted && itemsEn.length > 0) {
        await saveCachedSourcePois('wikipedia', itemsEn);
      }
    }
    if (lang === 'en') pushIncremental(itemsEn);
    completed++;
    onProgress?.({
      completed,
      total,
      currentCategory: 'museum_historic',
      stageLabel: 'Wikipedia Landmarks (EN)',
    });

    if (signal?.aborted) return;
    let itemsSv = !forceRefresh ? await loadCachedSourcePois('wikipedia_sv') : null;
    if (!itemsSv || itemsSv.length === 0) {
      itemsSv = await fetchWikipediaStockholmPois(
        fetcher,
        signal,
        fetcher === fetch ? 450 : 0,
        'sv'
      );
      if (!signal?.aborted && itemsSv.length > 0) {
        await saveCachedSourcePois('wikipedia_sv', itemsSv);
      }
    }
    if (lang === 'sv') pushIncremental(itemsSv.length > 0 ? itemsSv : itemsEn);
    completed++;
    onProgress?.({
      completed,
      total,
      currentCategory: 'museum_historic',
      stageLabel: 'Wikipedia Landmarks (SV)',
    });
  };

  const slTask = async () => {
    if (signal?.aborted) return;
    let items = !forceRefresh ? await loadCachedSourcePois('sl') : null;
    if (!items || items.length === 0) {
      items = await fetchSlStockholmSites(fetcher, signal);
      if (!signal?.aborted && items.length > 0) {
        await saveCachedSourcePois('sl', items);
      }
    }
    pushIncremental(items);
    completed++;
    onProgress?.({
      completed,
      total,
      currentCategory: 'train_station',
      stageLabel: 'SL Public Transit',
    });
  };

  const safetyTask = async () => {
    if (signal?.aborted) return;
    let snapshot = !forceRefresh ? await loadCachedSafetyData() : null;
    if (!snapshot) {
      snapshot = await fetchCrimeAndSafetySnapshot(fetcher, signal);
      if (!signal?.aborted) {
        await saveCachedSafetyData(snapshot);
      }
    }
    completed++;
    onProgress?.({
      completed,
      total,
      currentCategory: 'clinic',
      stageLabel: 'Crime & Safety (Polisen & Brå)',
    });
  };

  const roadRoutingTask = async () => {
    if (signal?.aborted) return;
    let roadSnap = !forceRefresh ? await loadCachedRoadRouting() : null;
    if (!roadSnap) {
      roadSnap = await fetchOsrmStockholmDriving(undefined, fetcher, signal);
      if (!signal?.aborted && roadSnap) {
        await saveCachedRoadRouting(roadSnap);
      }
    }
    completed++;
    onProgress?.({
      completed,
      total,
      currentCategory: 'bus_stop',
      stageLabel: 'Road Distances (OSRM)',
    });
  };

  await Promise.all([overpassQueue(), wikipediaTask(), slTask(), safetyTask(), roadRoutingTask()]);

  if (!signal?.aborted) {
    await saveCachedLegendData(buildLegendKnowledgeSnapshot());
    await fetchStockholmWeather();
  }

  const meta: DataCacheMeta = {
    cachedAt: new Date().toISOString(),
    categoriesCached: ALL_POI_CATEGORIES.length,
    totalCategories: ALL_POI_CATEGORIES.length,
    totalPois: accumulated.length,
    suburbsCount: NEIGHBORHOODS.length,
    stationsCount: METRO_STATIONS.length,
    stationDetailsCount: Object.keys(STATION_DETAILS).length,
    sourcesCached: [
      'OpenStreetMap',
      'Wikipedia (EN & SV)',
      'SL',
      'Polisen & Brå',
      'OSRM Road',
      'Legend (Transit & Safety)',
    ],
    ttlDays: CACHE_TTL_DAYS,
  };
  if (!signal?.aborted) {
    await saveCacheMeta(meta);
  }
  return meta;
}

export async function fetchPoisWithFallback(
  categories: PoiCategory[],
  fetcher: typeof fetch = fetch
): Promise<{ pois: PoiItem[]; usedFallback: boolean }> {
  if (categories.length === 0) {
    return { pois: [], usedFallback: false };
  }

  const results = await Promise.all(
    categories.map((cat) => fetchSingleCategory(cat, fetcher))
  );

  const pois: PoiItem[] = [];
  let usedFallback = false;
  for (const r of results) {
    if (r.usedFallback) usedFallback = true;
    pois.push(...r.items);
  }

  return { pois, usedFallback };
}

export function findNearestPoi(
  point: LatLng,
  pois: PoiItem[],
  category: PoiCategory
): { poi: PoiItem; distanceKm: number } | null {
  const candidates = pois.filter((p) => p.category === category);
  const pool =
    candidates.length > 0
      ? candidates
      : FALLBACK_POIS.filter((p) => p.category === category);
  if (pool.length === 0) return null;

  let best = pool[0];
  let bestDist = haversineKm(point, best);
  for (let i = 1; i < pool.length; i++) {
    const d = haversineKm(point, pool[i]);
    if (d < bestDist) {
      bestDist = d;
      best = pool[i];
    }
  }
  return { poi: best, distanceKm: bestDist };
}

export function buildOsmUrl(poi: PoiItem): string {
  if (poi.osmId && poi.osmType) {
    return `https://www.openstreetmap.org/${poi.osmType}/${poi.osmId}`;
  }
  return `https://www.openstreetmap.org/?mlat=${poi.lat.toFixed(5)}&mlon=${poi.lng.toFixed(5)}#map=17/${poi.lat.toFixed(5)}/${poi.lng.toFixed(5)}`;
}

export function buildGoogleMapsPlaceUrl(poi: PoiItem): string {
  return `https://www.google.com/maps/search/?api=1&hl=en&query=${encodeURIComponent(`${poi.name}, Stockholm`)}`;
}
