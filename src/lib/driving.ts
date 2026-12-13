import { CENTRALEN_DESTINATION } from '../data/metro';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import { haversineKm } from './commute';
import type {
  DrivingInfo,
  LatLng,
  Neighborhood,
  OfficeLocation,
  RoadRoutingSnapshot,
} from '../types';

const STOCKHOLM_ROAD_DETOUR_FACTOR = 1.32;
const OSRM_TABLE_BASE = 'https://router.project-osrm.org/table/v1/driving';

export function estimateStockholmDriving(from: LatLng, to: LatLng): DrivingInfo {
  const straightKm = haversineKm(from, to);
  const roadKm = straightKm * STOCKHOLM_ROAD_DETOUR_FACTOR;
  const speedKmh = roadKm < 5 ? 28 : roadKm <= 15 ? 42 : 58;
  const driveMinutes = Math.max(2, Math.round((roadKm / speedKmh) * 60));
  return {
    distanceKm: Number(roadKm.toFixed(1)),
    driveMinutes,
    source: 'estimated',
  };
}

export async function fetchOsrmStockholmDriving(
  office: OfficeLocation = CENTRALEN_DESTINATION,
  fetcher: typeof fetch = fetch,
  externalSignal?: AbortSignal
): Promise<RoadRoutingSnapshot | null> {
  const coords = [
    `${office.lng.toFixed(5)},${office.lat.toFixed(5)}`,
    ...NEIGHBORHOODS.map((h) => `${h.center.lng.toFixed(5)},${h.center.lat.toFixed(5)}`),
  ].join(';');
  const url = `${OSRM_TABLE_BASE}/${coords}?destinations=0&annotations=distance,duration`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12_000);
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onAbort, { once: true });

  try {
    const res = await fetcher(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      code?: string;
      distances?: Array<Array<number | null>>;
      durations?: Array<Array<number | null>>;
    };
    if (!Array.isArray(data?.distances) || !Array.isArray(data?.durations)) {
      return null;
    }

    const bySuburbId: Record<string, { distanceKm: number; driveMinutes: number }> = {};
    for (let i = 0; i < NEIGHBORHOODS.length; i++) {
      const distMeters = data.distances[i + 1]?.[0];
      const durSeconds = data.durations[i + 1]?.[0];
      if (
        typeof distMeters === 'number' &&
        Number.isFinite(distMeters) &&
        typeof durSeconds === 'number' &&
        Number.isFinite(durSeconds)
      ) {
        bySuburbId[NEIGHBORHOODS[i].id] = {
          distanceKm: Number((distMeters / 1000).toFixed(1)),
          driveMinutes: Math.max(2, Math.round(durSeconds / 60)),
        };
      }
    }

    if (Object.keys(bySuburbId).length === 0) return null;

    return {
      fetchedAt: new Date().toISOString(),
      hubKey: `${office.lat.toFixed(4)},${office.lng.toFixed(4)}`,
      bySuburbId,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onAbort);
  }
}

export function getSuburbDrivingInfo(
  hood: Neighborhood,
  office: OfficeLocation,
  cachedRoads?: RoadRoutingSnapshot | null
): DrivingInfo {
  if (office.isDefault && cachedRoads?.bySuburbId?.[hood.id]) {
    const cached = cachedRoads.bySuburbId[hood.id];
    return {
      distanceKm: cached.distanceKm,
      driveMinutes: cached.driveMinutes,
      source: 'osrm',
    };
  }
  return estimateStockholmDriving(hood.center, office);
}

export function buildGoogleMapsDrivingUrl(
  from: LatLng,
  to: LatLng,
  lang: 'en' | 'sv' = 'en'
): string {
  const origin = `${from.lat.toFixed(5)},${from.lng.toFixed(5)}`;
  const dest = `${to.lat.toFixed(5)},${to.lng.toFixed(5)}`;
  return `https://www.google.com/maps/dir/?api=1&hl=${lang}&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&travelmode=driving`;
}
