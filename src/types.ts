export const DEFAULT_MAX_COMMUTE_MINUTES = 60;
export const ASSUMED_HOME_TO_TRANSIT_MINUTES = 10;
export const WINTER_WALK_WARNING_MINUTES = 10;
export const WALK_SPEED_KMH = 4.5;
export const WALK_DETOUR_FACTOR = 1.25;
export const TRANSFER_PENALTY_MINUTES = 5;
export const COMMUTER_TRANSFER_PENALTY_MINUTES = 7;

export type ThemeMode = 'light' | 'dark';
export type Language = 'en' | 'sv';

export interface NeighborhoodSvPatch {
  safetyLabel: string;
  safetyNote: string;
  weatherCommute: {
    stationShelter: 'Underjordisk' | 'Utomhus' | 'Blandad';
    label: string;
    tip: string;
  };
  vibe: string;
  entertainmentAndDining: string;
  cultureAndHistory: string;
  shopping: string;
  rentRangeSek: string;
}

export interface StationDetailSvPatch {
  accessibility: string;
  amenities: string[];
  transfers: string[];
  artOrHighlight: string;
  entrances?: string[];
}

export interface SvContentPack {
  neighborhoods: Record<string, NeighborhoodSvPatch>;
  neighborhoodExtras: Record<string, NeighborhoodExtra>;
  stationDetails: Record<string, StationDetailSvPatch>;
  rentalSites: ResourceLink[];
  officialCitations: ResourceLink[];
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface OfficeLocation extends LatLng {
  name: string;
  address: string;
  isDefault?: boolean;
}

export type MetroLineColor = 'red' | 'green' | 'blue' | 'commuter';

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

export type TransitModeId =
  | 'red_metro'
  | 'green_metro'
  | 'blue_metro'
  | 'pendeltag'
  | 'roslagsbanan'
  | 'tram'
  | 'bus';

export interface CommuteLeg {
  kind: 'walk' | 'ride' | 'transfer';
  minutes: number;
  fromLabel: string;
  toLabel: string;
  line?: MetroLineColor;
  mode?: TransitModeId;
  stops?: number;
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
  stopsCount?: number;
  transfersCount?: number;
  transferStations?: MetroStation[];
  legs?: CommuteLeg[];
}

export interface CatchZone {
  station: MetroStation;
  ridePlusOfficeWalkMinutes: number;
  remainingWalkMinutes: number;
  radiusMeters: number;
}

export type SafetyTier = 'high' | 'above-average' | 'mixed';
export type WeatherCommuteTier = 'sheltered' | 'moderate' | 'exposed';

export interface WeatherCommuteInfo {
  tier: WeatherCommuteTier;
  stationShelter: 'Underground' | 'Open-Air' | 'Mixed';
  label: string;
  tip: string;
}

export interface LiveWeatherHourPoint {
  timeLabel: string;
  tempC: number;
  precipProbPct: number;
  precipitationMm: number;
}

export interface LiveStockholmWeather {
  temperatureC: number;
  feelsLikeC: number;
  windKmh: number;
  precipitationMm: number;
  weatherCode: number;
  conditionLabel: string;
  advisory: string;
  extraWalkMinutes: number;
  severity: 'mild' | 'caution' | 'harsh';
  rainMm?: number;
  windGustsKmh?: number;
  tempMaxC?: number;
  tempMinC?: number;
  sunrise?: string;
  sunset?: string;
  daylightHours?: number;
  sunshineHours?: number;
  uvIndexMax?: number;
  precipProbMaxPct?: number;
  snowDepthCm?: number;
  visibilityKm?: number;
  humidityPct?: number;
  cloudCoverPct?: number;
  pressureHpa?: number;
  windDirectionDeg?: number;
  updatedAt?: string;
  nextHours?: LiveWeatherHourPoint[];
}

export interface CitationLink {
  label: string;
  url: string;
}

export interface Neighborhood {
  id: string;
  name: string;
  municipality: string;
  corridor:
    | 'Inner City'
    | 'Red South'
    | 'Red North'
    | 'Green West'
    | 'Green South'
    | 'Blue Line'
    | 'Commuter Rail'
    | 'Greater Stockholm';
  center: LatLng;
  /** GeoJSON-like polygon ring of [lat, lng] pairs for Leaflet and point-in-polygon */
  polygon: [number, number][];
  safetyTier: SafetyTier;
  safetyLabel: string;
  safetyNote: string;
  weatherCommute: WeatherCommuteInfo;
  vibe: string;
  entertainmentAndDining: string;
  cultureAndHistory: string;
  shopping: string;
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
  | 'hotel'
  | 'police_station'
  | 'fire_station'
  | 'hospital'
  | 'train_station'
  | 'tram_stop'
  | 'bus_stop'
  | 'airport'
  | 'ferry';

export interface PoiItem extends LatLng {
  id: string;
  name: string;
  category: PoiCategory;
  osmId?: string;
  osmType?: 'node' | 'way' | 'relation';
  address?: string;
  website?: string;
  openingHours?: string;
  typicalHours?: string;
  highlights?: string;
  source: 'osm' | 'wikipedia' | 'sl' | 'fallback';
}

export type StationPlatformType = 'underground' | 'open-air' | 'covered-surface' | 'mixed';

export interface StationDetail {
  stationId: string;
  platformType: StationPlatformType;
  entrances: string[];
  accessibility: string;
  amenities: string[];
  transfers: string[];
  artOrHighlight: string;
}

export interface NeighborhoodExtra {
  parksAndNature: string[];
  annualEvents: string[];
  localTips: string[];
}

export interface DeviceModelProfile {
  tier: 'compact' | 'standard';
  modelId: string;
  label: string;
  sizeLabel: string;
  dtype: 'q4';
  preferWebGpu: boolean;
}

export type LlmStatus = 'disabled' | 'downloading' | 'ready' | 'error';

export interface AssistantAction {
  focusNeighborhoodIds?: string[];
  focusHomeIds?: string[];
  flyTo?: { lat: number; lng: number; zoom?: number };
  enablePoiCategories?: PoiCategory[];
  highlightNeighborhoodId?: string;
  summaryLabels: string[];
}

export interface AssistantFactSection {
  title: string;
  items: string[];
  links?: CitationLink[];
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: 'instant' | 'ai';
  isStreaming?: boolean;
  facts?: AssistantFactSection[];
  actions?: AssistantAction;
}

export type PropertyType = 'Apartment' | 'House' | 'Townhouse' | 'Room';
export type ContractType = 'First-hand' | 'Second-hand' | 'Owned' | 'Unknown';
export type HomeStatus =
  | 'New'
  | 'Applied'
  | 'Viewing'
  | 'Favorite'
  | 'Passed'
  | 'Not available';
export type ListingMode = 'rent' | 'buy';
export type FurnishingStatus = 'furnished' | 'partly' | 'unfurnished';
export type ExtractionMethod = 'gemini-nano' | 'hf-local' | 'regex' | 'manual';
export type LocationSource =
  | 'pin'
  | 'url-coords'
  | 'geocoded'
  | 'transit-station'
  | 'suburb-center'
  | 'none';

export interface SavedHome extends LatLng {
  id: string;
  title: string;
  customName?: string;
  address: string;
  url: string;
  sourceSite: string;
  listingMode?: ListingMode;
  suburbId?: string;
  municipality?: string;
  safetyTier?: SafetyTier;
  locationSource?: LocationSource;
  closestTransitName?: string;
  closestTransitLat?: number;
  closestTransitLng?: number;
  rentSek?: number;
  askingPriceSek?: number;
  operatingCostSek?: number;
  includedUtilities?: string[];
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
  status: HomeStatus;
  notes: string;
  extractionSource?: ExtractionMethod;
  isSample?: boolean;
  createdAt: string;
  updatedAt?: string;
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

export interface MunicipalitySafetyStat {
  municipalityCode: string;
  municipalityName: string;
  year?: number;
  crimesPer100k?: number;
  safeOutdoorsPct?: number;
}

export interface SuburbRecentIncidents {
  count: number;
  latestType?: string;
  latestDate?: string;
}

export interface SafetyRefreshSnapshot {
  fetchedAt: string;
  polisenEventsCount: number;
  recentIncidentsBySuburb: Record<string, SuburbRecentIncidents>;
  municipalityStats: Record<string, MunicipalitySafetyStat>;
  sourcesUsed: string[];
}

export interface DrivingInfo {
  distanceKm: number;
  driveMinutes: number;
  source: 'osrm' | 'estimated';
}

export interface RoadRoutingSnapshot {
  fetchedAt: string;
  hubKey: string;
  bySuburbId: Record<string, { distanceKm: number; driveMinutes: number }>;
}

export interface LegendTransitSymbolEntry {
  symbol: 'T' | 'J' | 'L' | 'B' | 'F';
  nameEn: string;
  nameSv: string;
  descEn: string;
  descSv: string;
}

export interface LegendSafetyTierEntry {
  tier: SafetyTier;
  labelEn: string;
  labelSv: string;
  descEn: string;
  descSv: string;
  suburbIds: string[];
}

export interface LegendKnowledgeSnapshot {
  cachedAt: string;
  transitSymbols: LegendTransitSymbolEntry[];
  safetyLineageEn: string;
  safetyLineageSv: string;
  safetyTiers: LegendSafetyTierEntry[];
}
