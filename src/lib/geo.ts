import { FALLBACK_POIS } from '../data/fallbackPois';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import { haversineKm } from './commute';
import { POI_CATEGORY_META } from './overpass';
import type { LatLng, Neighborhood, PoiCategory, PoiItem } from '../types';

export function pointInPolygon(point: LatLng, polygon: [number, number][]): boolean {
  let inside = false;
  const x = point.lat;
  const y = point.lng;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}

export function findNeighborhoodForPoint(
  point: LatLng,
  neighborhoods: Neighborhood[] = NEIGHBORHOODS
): Neighborhood | null {
  for (const hood of neighborhoods) {
    if (pointInPolygon(point, hood.polygon)) {
      return hood;
    }
  }
  return null;
}

export interface AreaPoiSummaryItem {
  category: PoiCategory;
  label: string;
  count: number;
  color: string;
}

export function summarizeAreaPois(
  hood: Neighborhood,
  livePois: PoiItem[] = []
): AreaPoiSummaryItem[] {
  // Combine live POIs with curated fallback (deduped by 60m) so every area blurb reflects all POI types
  const combined: PoiItem[] = [...livePois];
  for (const fb of FALLBACK_POIS) {
    if (
      !combined.some(
        (p) => p.category === fb.category && haversineKm(p, fb) < 0.06
      )
    ) {
      combined.push(fb);
    }
  }

  const counts = new Map<PoiCategory, number>();
  for (const poi of combined) {
    if (pointInPolygon(poi, hood.polygon)) {
      counts.set(poi.category, (counts.get(poi.category) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([category, count]) => ({
      category,
      label: POI_CATEGORY_META[category].shortLabel,
      count,
      color: POI_CATEGORY_META[category].color,
    }))
    .sort((a, b) => b.count - a.count);
}
