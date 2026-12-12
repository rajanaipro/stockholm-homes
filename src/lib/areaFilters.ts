import { METRO_STATIONS } from '../data/metro';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import {
  computeCommute,
  estimateWalkMinutes,
  findShortestMetroPath,
  haversineKm,
} from './commute';
import { summarizeAreaPois } from './geo';
import type {
  CommuteResult,
  MetroLineColor,
  MetroStation,
  Neighborhood,
  OfficeLocation,
  PoiCategory,
  PoiItem,
} from '../types';

export type PoiFilterGroupId =
  | 'grocery'
  | 'gym'
  | 'mall'
  | 'dining'
  | 'park'
  | 'culture'
  | 'transit'
  | 'ferry'
  | 'airport'
  | 'family';

export const POI_FILTER_GROUPS: Array<{
  id: PoiFilterGroupId;
  label: string;
  categories: PoiCategory[];
}> = [
  { id: 'grocery', label: 'Grocery', categories: ['ica', 'hemkop', 'coop', 'other_grocer'] },
  { id: 'gym', label: 'Gym', categories: ['gym'] },
  { id: 'mall', label: 'Mall', categories: ['mall'] },
  { id: 'dining', label: 'Dining & Pubs', categories: ['pub_restaurant'] },
  { id: 'park', label: 'Parks', categories: ['park'] },
  { id: 'culture', label: 'Culture & Cinema', categories: ['museum_historic', 'cinema', 'library'] },
  { id: 'transit', label: 'Transit (J/L/B)', categories: ['train_station', 'tram_stop', 'bus_stop'] },
  { id: 'ferry', label: 'Ferries (F)', categories: ['ferry'] },
  { id: 'airport', label: 'Airports', categories: ['airport'] },
  { id: 'family', label: 'Schools & Health', categories: ['school', 'university', 'pharmacy', 'clinic'] },
];

export const CORRIDOR_OPTIONS = [
  'Inner City',
  'Red South',
  'Red North',
  'Green West',
  'Green South',
  'Blue Line',
  'Greater Stockholm',
] as const;

export type CorridorOption = (typeof CORRIDOR_OPTIONS)[number];

export const CORRIDORS = ['All', ...CORRIDOR_OPTIONS] as const;

export type CorridorFilter = (typeof CORRIDORS)[number];
export type LineFilter = 'all' | MetroLineColor;

export const LINE_FILTERS: Array<{ id: LineFilter; label: string; color?: string }> = [
  { id: 'all', label: 'All' },
  { id: 'red', label: 'Red', color: 'var(--sl-red)' },
  { id: 'green', label: 'Green', color: 'var(--sl-green)' },
  { id: 'blue', label: 'Blue', color: 'var(--sl-blue)' },
];

export type CentralenTimeBandId =
  | '0-10'
  | '11-15'
  | '16-20'
  | '21-30'
  | '31-45'
  | '46-60'
  | '60+';

export const CENTRALEN_TIME_BANDS: Array<{
  id: CentralenTimeBandId;
  label: string;
  min: number;
  max: number;
}> = [
  { id: '0-10', label: '≤10m', min: 0, max: 10 },
  { id: '11-15', label: '11–15m', min: 11, max: 15 },
  { id: '16-20', label: '16–20m', min: 16, max: 20 },
  { id: '21-30', label: '21–30m', min: 21, max: 30 },
  { id: '31-45', label: '31–45m', min: 31, max: 45 },
  { id: '46-60', label: '46–60m', min: 46, max: 60 },
  { id: '60+', label: '60m+', min: 61, max: Infinity },
];

export function getTimeBandForMinutes(minutes: number): CentralenTimeBandId {
  const match = CENTRALEN_TIME_BANDS.find((b) => minutes >= b.min && minutes <= b.max);
  return match ? match.id : '60+';
}

export interface DirectCentralenInfo {
  station: MetroStation;
  walkMinutes: number;
  trainMinutes: number;
  totalMinutes: number;
}

export function getDirectToCentralenInfo(hood: Neighborhood): DirectCentralenInfo {
  let bestStation = METRO_STATIONS[0];
  let bestDist = Infinity;
  for (const s of METRO_STATIONS) {
    if (s.id === 't-centralen') continue;
    const d = haversineKm(hood.center, s);
    if (d < bestDist) {
      bestDist = d;
      bestStation = s;
    }
  }
  const walkMinutes = Math.max(1, Math.round(estimateWalkMinutes(bestDist)));
  const path = findShortestMetroPath(bestStation.id, 't-centralen');
  const trainMinutes = path ? path.minutes : 0;
  return {
    station: bestStation,
    walkMinutes,
    trainMinutes,
    totalMinutes: walkMinutes + trainMinutes,
  };
}

export function getServingLines(
  hood: Neighborhood,
  fallbackStation: MetroStation
): Set<MetroLineColor> {
  const lines = new Set<MetroLineColor>(fallbackStation.lines);
  for (const name of hood.servingStations) {
    const st = METRO_STATIONS.find((m) => m.name.toLowerCase() === name.toLowerCase());
    if (st) {
      for (const l of st.lines) lines.add(l);
    }
  }
  return lines;
}

export interface FilteredNeighborhoodItem {
  hood: Neighborhood;
  commute: CommuteResult;
  directCentralen: DirectCentralenInfo;
  servingLines: Set<MetroLineColor>;
}

export function filterNeighborhoods(params: {
  search: string;
  selectedCorridors?: CorridorOption[];
  lineFilter: LineFilter;
  selectedTimeBands?: CentralenTimeBandId[];
  selectedPoiGroups?: PoiFilterGroupId[];
  selectedPoiCategories?: PoiCategory[];
  pois?: PoiItem[];
  office: OfficeLocation;
  maxCommuteMinutes: number;
}): FilteredNeighborhoodItem[] {
  const q = params.search.trim().toLowerCase();
  const selectedCorridors = params.selectedCorridors ?? [];
  const selectedTimeBands = params.selectedTimeBands ?? [];
  const selectedPoiCategories = params.selectedPoiCategories ?? [];
  const activeGroups = (params.selectedPoiGroups ?? [])
    .map((id) => POI_FILTER_GROUPS.find((g) => g.id === id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  return NEIGHBORHOODS.map((hood) => {
    const directCentralen = getDirectToCentralenInfo(hood);
    return {
      hood,
      commute: computeCommute(hood.center, params.office, params.maxCommuteMinutes),
      directCentralen,
      servingLines: getServingLines(hood, directCentralen.station),
    };
  })
    .filter(({ hood, directCentralen, servingLines }) => {
      if (selectedCorridors.length > 0 && !selectedCorridors.includes(hood.corridor)) return false;
      if (params.lineFilter !== 'all' && !servingLines.has(params.lineFilter)) return false;
      if (selectedTimeBands.length > 0) {
        const matchesTime = selectedTimeBands.some((bandId) => {
          const band = CENTRALEN_TIME_BANDS.find((b) => b.id === bandId);
          return band
            ? directCentralen.totalMinutes >= band.min && directCentralen.totalMinutes <= band.max
            : false;
        });
        if (!matchesTime) return false;
      }
      if (activeGroups.length > 0 || selectedPoiCategories.length > 0) {
        const summary = summarizeAreaPois(hood, params.pois);
        const presentCats = new Set(summary.map((s) => s.category));
        const hasAllGroups = activeGroups.every((g) =>
          g.categories.some((c) => presentCats.has(c))
        );
        if (!hasAllGroups) return false;
        const hasAllCategories = selectedPoiCategories.every((cat) => presentCats.has(cat));
        if (!hasAllCategories) return false;
      }
      if (!q) return true;
      return (
        hood.name.toLowerCase().includes(q) ||
        hood.vibe.toLowerCase().includes(q) ||
        hood.shopping.toLowerCase().includes(q) ||
        hood.servingStations.some((s) => s.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => a.commute.totalMinutes - b.commute.totalMinutes);
}

export type CardinalDirection = 'N' | 'E' | 'S' | 'W';

export interface NeighboringSuburb {
  hood: Neighborhood;
  direction: CardinalDirection;
  distanceKm: number;
}

const DIRECTION_ORDER: CardinalDirection[] = ['N', 'E', 'S', 'W'];

export function getNeighboringSuburbs(target: Neighborhood): NeighboringSuburb[] {
  const cosLat = Math.cos((target.center.lat * Math.PI) / 180);
  const candidates = NEIGHBORHOODS.filter((h) => h.id !== target.id)
    .map((hood) => {
      const dLat = hood.center.lat - target.center.lat;
      const dLng = (hood.center.lng - target.center.lng) * cosLat;
      const angleDeg = (Math.atan2(dLng, dLat) * 180) / Math.PI; // 0 = N, 90 = E, +-180 = S, -90 = W
      let direction: CardinalDirection = 'N';
      if (angleDeg >= -45 && angleDeg < 45) direction = 'N';
      else if (angleDeg >= 45 && angleDeg < 135) direction = 'E';
      else if (angleDeg >= -135 && angleDeg < -45) direction = 'W';
      else direction = 'S';

      return {
        hood,
        direction,
        distanceKm: haversineKm(target.center, hood.center),
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const byDirection = new Map<CardinalDirection, NeighboringSuburb>();
  for (const c of candidates) {
    if (c.distanceKm <= 4.5 && !byDirection.has(c.direction)) {
      byDirection.set(c.direction, c);
    }
  }

  // Ensure outer suburbs still show at least 2 nearest neighbors
  if (byDirection.size < 2) {
    for (const c of candidates) {
      if (!byDirection.has(c.direction)) {
        byDirection.set(c.direction, c);
      }
      if (byDirection.size >= 2) break;
    }
  }

  return DIRECTION_ORDER.map((dir) => byDirection.get(dir)).filter(
    (item): item is NeighboringSuburb => Boolean(item)
  );
}
