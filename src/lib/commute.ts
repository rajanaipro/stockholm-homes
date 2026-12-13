import {
  METRO_EDGES,
  METRO_STATION_MAP,
  METRO_STATIONS,
} from '../data/metro';
import {
  COMMUTER_TRANSFER_PENALTY_MINUTES,
  TRANSFER_PENALTY_MINUTES,
  WALK_DETOUR_FACTOR,
  WALK_SPEED_KMH,
  WINTER_WALK_WARNING_MINUTES,
  type CatchZone,
  type CommuteLeg,
  type CommuteResult,
  type LatLng,
  type MetroLineColor,
  type MetroStation,
  type OfficeLocation,
  type TransitModeId,
} from '../types';

function inferTransitMode(line: MetroLineColor, stationId: string): TransitModeId {
  if (line === 'red') return 'red_metro';
  if (line === 'green') return 'green_metro';
  if (line === 'blue') return 'blue_metro';
  const branches = METRO_STATION_MAP[stationId]?.branches ?? [];
  if (branches.some((b) => b.startsWith('Bus'))) return 'bus';
  if (branches.some((b) => b.startsWith('L'))) return 'tram';
  if (branches.some((b) => b.startsWith('RB'))) return 'roslagsbanan';
  return 'pendeltag';
}

const EARTH_RADIUS_KM = 6371;

export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function estimateWalkMinutes(distanceKm: number): number {
  return ((distanceKm * WALK_DETOUR_FACTOR) / WALK_SPEED_KMH) * 60;
}

export function walkMinutesToRadiusMeters(walkMinutes: number): number {
  if (walkMinutes <= 0) return 0;
  const km = ((walkMinutes / 60) * WALK_SPEED_KMH) / WALK_DETOUR_FACTOR;
  return Math.round(km * 1000);
}

interface GraphNeighbor {
  nodeKey: string;
  stationId: string;
  line: MetroLineColor;
  minutes: number;
  isTransfer: boolean;
}

type Adjacency = Map<string, GraphNeighbor[]>;

let cachedAdjacency: Adjacency | null = null;

function getAdjacency(): Adjacency {
  if (cachedAdjacency) return cachedAdjacency;
  const adj: Adjacency = new Map();

  const addNeighbor = (key: string, neighbor: GraphNeighbor) => {
    const list = adj.get(key) ?? [];
    list.push(neighbor);
    adj.set(key, list);
  };

  for (const edge of METRO_EDGES) {
    const kFrom = `${edge.from}:${edge.line}`;
    const kTo = `${edge.to}:${edge.line}`;
    addNeighbor(kFrom, {
      nodeKey: kTo,
      stationId: edge.to,
      line: edge.line,
      minutes: edge.minutes,
      isTransfer: false,
    });
    addNeighbor(kTo, {
      nodeKey: kFrom,
      stationId: edge.from,
      line: edge.line,
      minutes: edge.minutes,
      isTransfer: false,
    });
  }

  for (const station of METRO_STATIONS) {
    if (station.lines.length > 1) {
      for (const fromLine of station.lines) {
        for (const toLine of station.lines) {
          if (fromLine === toLine) continue;
          addNeighbor(`${station.id}:${fromLine}`, {
            nodeKey: `${station.id}:${toLine}`,
            stationId: station.id,
            line: toLine,
            minutes:
              toLine === 'commuter'
                ? COMMUTER_TRANSFER_PENALTY_MINUTES
                : TRANSFER_PENALTY_MINUTES,
            isTransfer: true,
          });
        }
      }
    }
  }

  cachedAdjacency = adj;
  return adj;
}

interface ShortestPathResult {
  minutes: number;
  transferStation: MetroStation | null;
  transferStations: MetroStation[];
  usedLines: MetroLineColor[];
  stopsCount: number;
  transfersCount: number;
  stationPath: string[];
  legs: CommuteLeg[];
}

export function findShortestMetroPath(
  originStationId: string,
  destStationId: string
): ShortestPathResult | null {
  const origin = METRO_STATION_MAP[originStationId];
  const dest = METRO_STATION_MAP[destStationId];
  if (!origin || !dest) return null;
  if (originStationId === destStationId) {
    return {
      minutes: 0,
      transferStation: null,
      transferStations: [],
      usedLines: [origin.lines[0]],
      stopsCount: 0,
      transfersCount: 0,
      stationPath: [originStationId],
      legs: [],
    };
  }

  const adj = getAdjacency();
  const dist = new Map<string, number>();
  const prev = new Map<string, { fromKey: string; isTransfer: boolean; stationId: string; line: MetroLineColor }>();
  const visited = new Set<string>();
  const queue: { key: string; cost: number; line: MetroLineColor }[] = [];

  for (const line of origin.lines) {
    const key = `${origin.id}:${line}`;
    dist.set(key, 0);
    queue.push({ key, cost: 0, line });
  }

  let bestDestKey: string | null = null;
  let bestDestCost = Infinity;

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift()!;
    if (visited.has(current.key)) continue;
    visited.add(current.key);

    const [stationId] = current.key.split(':');
    if (stationId === destStationId && current.cost < bestDestCost) {
      bestDestCost = current.cost;
      bestDestKey = current.key;
      break;
    }

    const neighbors = adj.get(current.key) ?? [];
    for (const next of neighbors) {
      const nextCost = current.cost + next.minutes;
      if (nextCost < (dist.get(next.nodeKey) ?? Infinity)) {
        dist.set(next.nodeKey, nextCost);
        prev.set(next.nodeKey, {
          fromKey: current.key,
          isTransfer: next.isTransfer,
          stationId: next.stationId,
          line: next.line,
        });
        queue.push({ key: next.nodeKey, cost: nextCost, line: next.line });
      }
    }
  }

  if (!bestDestKey || !Number.isFinite(bestDestCost)) return null;

  const transferStations: MetroStation[] = [];
  const stationPathRev: string[] = [destStationId];
  const revSteps: {
    fromStationId: string;
    toStationId: string;
    line: MetroLineColor;
    isTransfer: boolean;
    stepMinutes: number;
  }[] = [];
  let stopsCount = 0;
  let transfersCount = 0;
  const lineSet = new Set<MetroLineColor>();
  let cursor: string | undefined = bestDestKey;
  while (cursor) {
    const [toStationId, line] = cursor.split(':') as [string, MetroLineColor];
    lineSet.add(line);
    const step = prev.get(cursor);
    if (!step) break;
    const [fromStationId] = step.fromKey.split(':');
    const stepMinutes = (dist.get(cursor) ?? 0) - (dist.get(step.fromKey) ?? 0);
    revSteps.push({
      fromStationId,
      toStationId,
      line,
      isTransfer: step.isTransfer,
      stepMinutes,
    });
    if (step.isTransfer) {
      transfersCount += 1;
      const st = METRO_STATION_MAP[step.stationId];
      if (st) transferStations.push(st);
    } else {
      stopsCount += 1;
      stationPathRev.push(fromStationId);
    }
    cursor = step.fromKey;
  }
  transferStations.reverse();
  const transferStation = transferStations[0] ?? null;
  const orderedSteps = revSteps.reverse();

  const legs: CommuteLeg[] = [];
  for (const s of orderedSteps) {
    const fromName = METRO_STATION_MAP[s.fromStationId]?.name ?? s.fromStationId;
    const toName = METRO_STATION_MAP[s.toStationId]?.name ?? s.toStationId;
    if (s.isTransfer) {
      legs.push({
        kind: 'transfer',
        minutes: s.stepMinutes,
        fromLabel: fromName,
        toLabel: toName,
        line: s.line,
        mode: inferTransitMode(s.line, s.toStationId),
      });
    } else {
      const mode = inferTransitMode(s.line, s.fromStationId);
      const prevLeg = legs[legs.length - 1];
      if (prevLeg && prevLeg.kind === 'ride' && prevLeg.line === s.line && prevLeg.mode === mode) {
        prevLeg.minutes += s.stepMinutes;
        prevLeg.toLabel = toName;
        prevLeg.stops = (prevLeg.stops ?? 0) + 1;
      } else {
        legs.push({
          kind: 'ride',
          minutes: s.stepMinutes,
          fromLabel: fromName,
          toLabel: toName,
          line: s.line,
          mode,
          stops: 1,
        });
      }
    }
  }

  return {
    minutes: bestDestCost,
    transferStation,
    transferStations,
    usedLines: Array.from(lineSet),
    stopsCount,
    transfersCount,
    stationPath: stationPathRev.reverse(),
    legs,
  };
}

function nearestStations(point: LatLng, count: number): { station: MetroStation; walkMinutes: number }[] {
  return METRO_STATIONS.map((station) => ({
    station,
    walkMinutes: estimateWalkMinutes(haversineKm(point, station)),
  }))
    .sort((a, b) => a.walkMinutes - b.walkMinutes)
    .slice(0, count);
}

export function computeCommute(
  from: LatLng,
  office: OfficeLocation,
  maxMinutes: number,
  options?: { assumedWalkToStationMinutes?: number }
): CommuteResult {
  const distanceToOfficeKm = haversineKm(from, office);
  const directWalkMinutes = Math.round(estimateWalkMinutes(distanceToOfficeKm));
  const useAssumedOriginWalk =
    typeof options?.assumedWalkToStationMinutes === 'number' && distanceToOfficeKm >= 0.25;

  let best: CommuteResult = {
    totalMinutes: useAssumedOriginWalk ? Infinity : directWalkMinutes,
    walkToStationMinutes: directWalkMinutes,
    trainMinutes: 0,
    walkFromStationMinutes: 0,
    totalWalkMinutes: directWalkMinutes,
    isDirectWalk: true,
    isWinterWalkWarning: directWalkMinutes > WINTER_WALK_WARNING_MINUTES,
    withinLimit: directWalkMinutes <= maxMinutes,
    originStation: null,
    destStation: null,
    transferStation: null,
    transferStations: [],
    usedLines: [],
    stopsCount: 0,
    transfersCount: 0,
    legs: [
      {
        kind: 'walk',
        minutes: directWalkMinutes,
        fromLabel: 'Home',
        toLabel: office.name,
      },
    ],
  };

  const originCandidates = nearestStations(from, 3);
  const destCandidates = nearestStations(office, 3);

  for (const orig of originCandidates) {
    for (const dest of destCandidates) {
      if (orig.station.id === dest.station.id && !useAssumedOriginWalk) continue;
      const path = findShortestMetroPath(orig.station.id, dest.station.id);
      if (!path) continue;
      const walkTo = useAssumedOriginWalk
        ? options!.assumedWalkToStationMinutes!
        : Math.round(orig.walkMinutes);
      const walkFrom = Math.round(dest.walkMinutes);
      const totalWalk = walkTo + walkFrom;
      const total = walkTo + path.minutes + walkFrom;

      if (total < best.totalMinutes) {
        const legs: CommuteLeg[] = [];
        if (walkTo > 0) {
          legs.push({
            kind: 'walk',
            minutes: walkTo,
            fromLabel: 'Home',
            toLabel: orig.station.name,
          });
        }
        legs.push(...path.legs);
        if (walkFrom > 0) {
          legs.push({
            kind: 'walk',
            minutes: walkFrom,
            fromLabel: dest.station.name,
            toLabel: office.name,
          });
        }
        best = {
          totalMinutes: total,
          walkToStationMinutes: walkTo,
          trainMinutes: path.minutes,
          walkFromStationMinutes: walkFrom,
          totalWalkMinutes: totalWalk,
          isDirectWalk: false,
          isWinterWalkWarning: totalWalk > WINTER_WALK_WARNING_MINUTES,
          withinLimit: total <= maxMinutes,
          originStation: orig.station,
          destStation: dest.station,
          transferStation: path.transferStation,
          transferStations: path.transferStations,
          usedLines: path.usedLines,
          stopsCount: path.stopsCount,
          transfersCount: path.transfersCount,
          legs,
        };
      }
    }
  }

  if (!Number.isFinite(best.totalMinutes)) {
    return {
      ...best,
      totalMinutes: directWalkMinutes,
      withinLimit: directWalkMinutes <= maxMinutes,
    };
  }

  return best;
}

export function computeStationCatchZones(
  office: OfficeLocation,
  maxMinutes: number
): CatchZone[] {
  const destCandidates = nearestStations(office, 3);
  const zones: CatchZone[] = [];

  for (const station of METRO_STATIONS) {
    let bestRidePlusOfficeWalk = Infinity;

    for (const dest of destCandidates) {
      const path = findShortestMetroPath(station.id, dest.station.id);
      if (!path) continue;
      const combined = path.minutes + Math.round(dest.walkMinutes);
      if (combined < bestRidePlusOfficeWalk) {
        bestRidePlusOfficeWalk = combined;
      }
    }

    const remainingWalkMinutes = maxMinutes - bestRidePlusOfficeWalk;
    if (remainingWalkMinutes > 0) {
      // Cap visual catch-zone circle at 15 min walk (~900m) to avoid giant overlapping circles
      const cappedWalk = Math.min(remainingWalkMinutes, 15);
      const radiusMeters = walkMinutesToRadiusMeters(cappedWalk);
      if (radiusMeters > 0) {
        zones.push({
          station,
          ridePlusOfficeWalkMinutes: bestRidePlusOfficeWalk,
          remainingWalkMinutes,
          radiusMeters,
        });
      }
    }
  }

  return zones;
}

export function buildGoogleMapsTransitUrl(
  from: LatLng,
  office: OfficeLocation,
  lang: 'en' | 'sv' = 'en'
): string {
  const origin = `${from.lat.toFixed(5)},${from.lng.toFixed(5)}`;
  const dest = `${office.lat.toFixed(5)},${office.lng.toFixed(5)}`;
  return `https://www.google.com/maps/dir/?api=1&hl=${lang}&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&travelmode=transit`;
}
