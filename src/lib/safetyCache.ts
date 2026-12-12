import { NEIGHBORHOODS } from '../data/neighborhoods';
import { haversineKm } from './commute';
import { pointInPolygon } from './geo';
import type {
  MunicipalitySafetyStat,
  SafetyRefreshSnapshot,
  SuburbRecentIncidents,
} from '../types';

export const MUNICIPALITY_KOLADA_CODES: Record<string, { code: string; name: string }> = {
  'stockholms stad': { code: '0180', name: 'Stockholm' },
  solna: { code: '0184', name: 'Solna' },
  sundbyberg: { code: '0183', name: 'Sundbyberg' },
  huddinge: { code: '0126', name: 'Huddinge' },
  sollentuna: { code: '0163', name: 'Sollentuna' },
  'järfälla': { code: '0123', name: 'Järfälla' },
  haninge: { code: '0136', name: 'Haninge' },
  'upplands väsby': { code: '0114', name: 'Upplands Väsby' },
  botkyrka: { code: '0127', name: 'Botkyrka' },
  'södertälje': { code: '0181', name: 'Södertälje' },
  sigtuna: { code: '0191', name: 'Sigtuna' },
  'upplands-bro': { code: '0139', name: 'Upplands-Bro' },
  'nynäshamn': { code: '0192', name: 'Nynäshamn' },
  salem: { code: '0128', name: 'Salem' },
  nacka: { code: '0182', name: 'Nacka' },
  'lidingö': { code: '0186', name: 'Lidingö' },
  'täby': { code: '0160', name: 'Täby' },
  'tyresö': { code: '0138', name: 'Tyresö' },
  danderyd: { code: '0162', name: 'Danderyd' },
};

const POLISEN_EVENTS_URL = 'https://polisen.se/api/events?locationname=Stockholm';
// Kolada N07403: Reported crimes total per 100,000 inhabitants (Brå source)
const KOLADA_CRIMES_KPI = 'N07403';

interface PolisenEventRaw {
  id?: number;
  datetime?: string;
  name?: string;
  type?: string;
  location?: {
    name?: string;
    gps?: string;
  };
}

interface KoladaValueRaw {
  municipality?: string;
  period?: number;
  values?: Array<{
    gender?: string;
    value?: number | null;
  }>;
}

function parsePolisenGps(gps?: string): { lat: number; lng: number } | null {
  if (!gps) return null;
  const parts = gps.split(',').map((p) => Number(p.trim()));
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
    return null;
  }
  return { lat: parts[0], lng: parts[1] };
}

function matchSuburbForCoords(point: { lat: number; lng: number }): string | null {
  for (const hood of NEIGHBORHOODS) {
    if (pointInPolygon(point, hood.polygon)) {
      return hood.id;
    }
  }
  let bestId: string | null = null;
  let bestDist = 2.5;
  for (const hood of NEIGHBORHOODS) {
    const d = haversineKm(point, hood.center);
    if (d < bestDist) {
      bestDist = d;
      bestId = hood.id;
    }
  }
  return bestId;
}

export async function fetchCrimeAndSafetySnapshot(
  fetcher: typeof fetch = fetch,
  externalSignal?: AbortSignal
): Promise<SafetyRefreshSnapshot> {
  const recentIncidentsBySuburb: Record<string, SuburbRecentIncidents> = {};
  const municipalityStats: Record<string, MunicipalitySafetyStat> = {};
  const sourcesUsed: string[] = [];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12_000);
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onAbort, { once: true });

  try {
    // 1. Polisen Open Events API
    try {
      const res = await fetcher(POLISEN_EVENTS_URL, { signal: controller.signal });
      if (res.ok) {
        const events = (await res.json()) as PolisenEventRaw[];
        if (Array.isArray(events)) {
          sourcesUsed.push('Polisen');
          for (const ev of events) {
            const coords = parsePolisenGps(ev.location?.gps);
            if (!coords) continue;
            const hoodId = matchSuburbForCoords(coords);
            if (!hoodId) continue;
            const existing = recentIncidentsBySuburb[hoodId];
            if (!existing) {
              recentIncidentsBySuburb[hoodId] = {
                count: 1,
                latestType: ev.type || ev.name,
                latestDate: ev.datetime,
              };
            } else {
              existing.count += 1;
            }
          }
        }
      }
    } catch {
      // Non-fatal: keep going if Polisen is unreachable or aborted
    }

    // 2. Kolada / Brå Municipal Crime KPI (N07403)
    if (!controller.signal.aborted) {
      try {
        const codes = Array.from(
          new Set(Object.values(MUNICIPALITY_KOLADA_CODES).map((m) => m.code))
        ).join(',');
        const koladaUrl = `https://api.kolada.se/v2/data/kpi/${KOLADA_CRIMES_KPI}/municipality/${codes}`;
        const res = await fetcher(koladaUrl, { signal: controller.signal });
        if (res.ok) {
          const payload = (await res.json()) as { values?: KoladaValueRaw[] };
          const rows = Array.isArray(payload?.values) ? payload.values : [];
          const latestByCode = new Map<string, { year: number; value: number }>();

          for (const row of rows) {
            const code = row.municipality;
            const year = row.period;
            if (!code || !year) continue;
            const totalEntry = row.values?.find(
              (v) => (v.gender === 'T' || !v.gender) && typeof v.value === 'number'
            );
            if (!totalEntry || totalEntry.value === null || totalEntry.value === undefined) {
              continue;
            }
            const prev = latestByCode.get(code);
            if (!prev || year > prev.year) {
              latestByCode.set(code, { year, value: totalEntry.value });
            }
          }

          if (latestByCode.size > 0) {
            sourcesUsed.push('Kolada/Brå');
            for (const [muniKey, info] of Object.entries(MUNICIPALITY_KOLADA_CODES)) {
              const found = latestByCode.get(info.code);
              if (found) {
                municipalityStats[muniKey] = {
                  municipalityCode: info.code,
                  municipalityName: info.name,
                  year: found.year,
                  crimesPer100k: found.value,
                };
              }
            }
          }
        }
      } catch {
        // Non-fatal: Kolada may be offline or rate-limited
      }
    }
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onAbort);
  }

  const totalEvents = Object.values(recentIncidentsBySuburb).reduce(
    (sum, item) => sum + item.count,
    0
  );

  return {
    fetchedAt: new Date().toISOString(),
    polisenEventsCount: totalEvents,
    recentIncidentsBySuburb,
    municipalityStats,
    sourcesUsed,
  };
}
