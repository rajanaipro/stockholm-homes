import type { PoiCategory, PoiItem } from '../types';

export type FeaturedPoiSlot =
  | 'grocery'
  | 'gym'
  | 'salon'
  | 'train_station'
  | 'park'
  | 'museum'
  | 'culture';

export interface FeaturedFlybyPoi extends PoiItem {
  slot: FeaturedPoiSlot;
  insideSuburb?: boolean;
}

export type RoofShape =
  | 'flat'
  | 'gabled'
  | 'hipped'
  | 'mansard'
  | 'dome'
  | 'pyramidal'
  | 'skillion'
  | 'half-hipped';

export interface Suburb3DBuilding {
  id: string;
  c: Array<[number, number]>;
  h: number;
  mh?: number;
  fc?: string;
  rc?: string;
  rs?: RoofShape;
  rh?: number;
  b?: string;
  name?: string;
}

export interface Suburb3DStop {
  id: string;
  titleEn: string;
  titleSv: string;
  captionEn: string;
  captionSv: string;
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  durationMs: number;
  orbitDeltaBearing: number;
}

export interface Suburb3DBundle {
  suburbId: string;
  name: string;
  municipality: string;
  center: [number, number];
  bbox: [number, number, number, number];
  generatedAt: string;
  source: string;
  stats: {
    buildingCount: number;
    treeCount: number;
    rawTreeCount: number;
  };
  stops: Suburb3DStop[];
  buildings: Suburb3DBuilding[];
  trees: Array<[number, number]>;
  featuredPois?: FeaturedFlybyPoi[];
}

export type GroundMode = 'satellite' | 'nordic';
export type SeasonMode = 'spring' | 'summer' | 'autumn' | 'winter';

export interface Scene3DLayers {
  highlights: boolean;
  buildings: boolean;
  trees: boolean;
  stations: boolean;
  shortlist: boolean;
  boundary: boolean;
}

export interface PoiFilterSummary {
  totalInBounds: number;
  activeCategories: PoiCategory[];
}
