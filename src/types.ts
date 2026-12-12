export const DEFAULT_MAX_COMMUTE_MINUTES = 30;
export const WINTER_WALK_WARNING_MINUTES = 10;
export const WALK_SPEED_KMH = 4.5;
export const WALK_DETOUR_FACTOR = 1.25;
export const TRANSFER_PENALTY_MINUTES = 3;

export type ThemeMode = 'light' | 'dark';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface OfficeLocation extends LatLng {
  name: string;
  address: string;
  isDefault?: boolean;
}

export type MetroLineColor = 'red' | 'green';

export interface MetroStation extends LatLng {
  id: string;
  name: string;
  lines: MetroLineColor[];
  branches: string[];
  isInterchange?: boolean;
}

export interface MetroEdge {
  from: string;
  to: string;
  line: MetroLineColor;
  minutes: number;
}

export interface CommuteResult {
  totalMinutes: number;
  walkToStationMinutes: number;
  trainMinutes: number;
  walkFromStationMinutes: number;
  totalWalkMinutes: number;
  isDirectWalk: boolean;
  isWinterWalkWarning: boolean;
  withinLimit: boolean;
  originStation: MetroStation | null;
  destStation: MetroStation | null;
  transferStation: MetroStation | null;
  usedLines: MetroLineColor[];
}

export interface CatchZone {
  station: MetroStation;
  ridePlusOfficeWalkMinutes: number;
  remainingWalkMinutes: number;
  radiusMeters: number;
}

export type SafetyTier = 'high' | 'above-average' | 'mixed';

export interface CitationLink {
  label: string;
  url: string;
}

export interface Neighborhood {
  id: string;
  name: string;
  municipality: string;
  corridor: 'Inner City' | 'Red South' | 'Red North' | 'Green West' | 'Green South';
  center: LatLng;
  /** GeoJSON-like polygon ring of [lat, lng] pairs for Leaflet and point-in-polygon */
  polygon: [number, number][];
  safetyTier: SafetyTier;
  safetyLabel: string;
  safetyNote: string;
  vibe: string;
  entertainmentAndDining: string;
  cultureAndHistory: string;
  rentRangeSek: string;
  servingStations: string[];
  searchAreaQuery: string;
  citations: CitationLink[];
}

export type PoiCategory =
  | 'ica'
  | 'hemkop'
  | 'coop'
  | 'gym'
  | 'salon'
  | 'park'
  | 'school'
  | 'university'
  | 'office_complex'
  | 'pharmacy'
  | 'clinic'
  | 'other_grocer'
  | 'pub_restaurant'
  | 'cinema'
  | 'library'
  | 'mall'
  | 'museum_historic'
  | 'train_station'
  | 'tram_stop'
  | 'bus_stop';

export interface PoiItem extends LatLng {
  id: string;
  name: string;
  category: PoiCategory;
  osmId?: string;
  osmType?: 'node' | 'way' | 'relation';
  address?: string;
  website?: string;
  source: 'osm' | 'fallback';
}

export type PropertyType = 'Apartment' | 'House' | 'Townhouse';
export type ContractType = 'First-hand' | 'Second-hand' | 'Unknown';
export type HomeStatus = 'New' | 'Applied' | 'Viewing' | 'Favorite' | 'Passed';

export interface SavedHome extends LatLng {
  id: string;
  title: string;
  address: string;
  url: string;
  sourceSite: string;
  rentSek?: number;
  sizeSqm?: number;
  rooms?: number;
  propertyType: PropertyType;
  contractType: ContractType;
  status: HomeStatus;
  notes: string;
  isSample?: boolean;
  createdAt: string;
}

export interface SharePayload {
  homes: SavedHome[];
  maxCommuteMinutes?: number;
  office?: OfficeLocation;
}

export interface ResourceLink {
  name: string;
  url: string;
  category: 'rental' | 'citation';
  tag: string;
  description: string;
}
