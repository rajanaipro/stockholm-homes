import { build } from 'esbuild';
import { existsSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const OVERPASS_MIRRORS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

const TIER_ORDER = {
  high: 0,
  'above-average': 1,
  mixed: 2,
};

const MAX_BUILDINGS_PER_SUBURB = 3500;
const MAX_TREES_PER_SUBURB = 1000;
const MIN_BUILDINGS_REQUIRED = 15;
const CONCURRENCY = 2;
const REQUEST_SPACING_MS = 500;

const OSM_COLOR_NAMES = {
  yellow: '#E2BD6B',
  lightyellow: '#EDE0A8',
  beige: '#E3D5BA',
  cream: '#EDE4CE',
  white: '#F1EFEA',
  offwhite: '#ECE8DF',
  grey: '#B4B7BA',
  gray: '#B4B7BA',
  lightgrey: '#D2D4D6',
  lightgray: '#D2D4D6',
  darkgrey: '#6D7278',
  darkgray: '#6D7278',
  red: '#A84E3F',
  darkred: '#7D352B',
  brick: '#A95542',
  terracotta: '#BC6649',
  orange: '#CF7E4B',
  brown: '#8D5C43',
  lightbrown: '#B88966',
  darkbrown: '#5C3C2E',
  ochre: '#D19A4E',
  tan: '#CFAF82',
  pink: '#D79E95',
  green: '#4B7263',
  darkgreen: '#375A4E',
  blue: '#5E7C94',
  black: '#363A3E',
};

function normalizeOsmColor(raw) {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (!cleaned) return undefined;
  if (/^#[0-9a-f]{6}$/i.test(cleaned)) return cleaned.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(cleaned)) {
    return `#${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}${cleaned[3]}${cleaned[3]}`.toUpperCase();
  }
  return OSM_COLOR_NAMES[cleaned];
}

function parseMeters(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  const m = String(raw).trim().replace(',', '.').match(/(\d+(?:\.\d+)?)/);
  if (!m) return undefined;
  const val = Number(m[1]);
  return Number.isFinite(val) && val > 0 ? val : undefined;
}

function normalizeRoofShape(raw) {
  if (typeof raw !== 'string') return undefined;
  const s = raw.trim().toLowerCase();
  const allowed = new Set([
    'flat',
    'gabled',
    'hipped',
    'mansard',
    'dome',
    'pyramidal',
    'skillion',
    'half-hipped',
  ]);
  if (allowed.has(s)) return s;
  if (s === 'half_hipped') return 'half-hipped';
  return undefined;
}

function round5(n) {
  return Math.round(n * 1e5) / 1e5;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function haversineKm(aLat, aLng, bLat, bLng) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

async function loadTsModule(entryPath) {
  const res = await build({
    entryPoints: [resolve(process.cwd(), entryPath)],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
  });
  const code = res.outputFiles[0].text;
  const b64 = Buffer.from(code, 'utf8').toString('base64');
  return import(`data:text/javascript;base64,${b64}`);
}

function computeClampedBbox(hood) {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lat, lng] of hood.polygon) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  const cLat = hood.center.lat;
  const cLng = hood.center.lng;
  const padLat = 0.002;
  const padLng = 0.0035;
  const south = Math.max(cLat - 0.015, minLat - padLat);
  const north = Math.min(cLat + 0.015, maxLat + padLat);
  const west = Math.max(cLng - 0.028, minLng - padLng);
  const east = Math.min(cLng + 0.028, maxLng + padLng);
  return [round5(south), round5(west), round5(north), round5(east)];
}

async function fetchOverpassWithRetry(query) {
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const endpoint of OVERPASS_MIRRORS) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 50000);
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(query)}`,
          signal: controller.signal,
        });
        if (!res.ok) {
          lastError = new Error(`${endpoint} HTTP ${res.status}`);
          continue;
        }
        const parsed = await res.json();
        if (parsed?.error || !Array.isArray(parsed?.elements)) {
          lastError = new Error(parsed?.error || `${endpoint} invalid JSON`);
          continue;
        }
        return parsed;
      } catch (err) {
        lastError = err;
      } finally {
        clearTimeout(timeoutId);
      }
    }
    await sleep(1200 * (attempt + 1));
  }
  throw lastError ?? new Error('All Overpass mirrors failed');
}

function downsampleEvenly(items, maxCount) {
  if (items.length <= maxCount) return items;
  const step = items.length / maxCount;
  const out = [];
  for (let i = 0; i < maxCount; i++) {
    out.push(items[Math.floor(i * step)]);
  }
  return out;
}

function buildAutoStops(hood, buildings, trees, stations) {
  const cLng = hood.center.lng;
  const cLat = hood.center.lat;

  // Closest SL station
  let closestStation = stations[0];
  let closestDist = Infinity;
  for (const st of stations) {
    const d = haversineKm(cLat, cLng, st.lat, st.lng);
    if (d < closestDist) {
      closestDist = d;
      closestStation = st;
    }
  }

  // Notable landmark building near center (named church/public/tallest)
  let landmark = null;
  let landmarkScore = -1;
  for (const b of buildings) {
    if (!b.name || b.c.length < 4) continue;
    const pt = b.c[0];
    const distKm = haversineKm(cLat, cLng, pt[1], pt[0]);
    if (distKm > 1.8) continue;
    const score = b.h + (b.b === 'church' ? 25 : 10) - distKm * 8;
    if (score > landmarkScore) {
      landmarkScore = score;
      // centroid
      const count = b.c.length - 1;
      let sx = 0;
      let sy = 0;
      for (let i = 0; i < count; i++) {
        sx += b.c[i][0];
        sy += b.c[i][1];
      }
      landmark = { name: b.name, center: [round5(sx / count), round5(sy / count)] };
    }
  }

  // Tree / park spot
  let parkCenter = [
    round5(cLng + 0.004),
    round5(cLat - 0.0025),
  ];
  if (trees.length > 0) {
    const midTree = trees[Math.floor(trees.length * 0.5)];
    parkCenter = [midTree[0], midTree[1]];
  }

  const stops = [
    {
      id: 'overview',
      titleEn: `${hood.name} Skyline & Approach`,
      titleSv: `${hood.name} — överblick`,
      captionEn: `Low-altitude approach over ${hood.name} (${hood.municipality}) showing local streets, rooftops, and greenery.`,
      captionSv: `Låg inflygning över ${hood.name} (${hood.municipality}) med kvarter, takåsar och grönområden.`,
      center: [round5(cLng), round5(cLat)],
      zoom: 16.2,
      pitch: 70,
      bearing: 140,
      durationMs: 13000,
      orbitDeltaBearing: 20,
    },
    {
      id: 'station',
      titleEn: `${closestStation.name} Transit Hub`,
      titleSv: `${closestStation.name} — knutpunkt`,
      captionEn: `Closest SL rail hub (${closestStation.name}) connecting ${hood.name} toward T-Centralen.`,
      captionSv: `Närmaste SL-station (${closestStation.name}) som binder samman ${hood.name} med T-Centralen.`,
      center: [round5(closestStation.lng), round5(closestStation.lat)],
      zoom: 17.2,
      pitch: 73,
      bearing: 215,
      durationMs: 13000,
      orbitDeltaBearing: 22,
    },
    landmark
      ? {
          id: 'landmark',
          titleEn: landmark.name,
          titleSv: landmark.name,
          captionEn: `Close-up pass past ${landmark.name} and surrounding ${hood.name} residential blocks.`,
          captionSv: `Närbild förbi ${landmark.name} och omgivande bostadskvarter i ${hood.name}.`,
          center: landmark.center,
          zoom: 17.3,
          pitch: 74,
          bearing: 295,
          durationMs: 13000,
          orbitDeltaBearing: 22,
        }
      : {
          id: 'blocks',
          titleEn: `${hood.name} Residential Quarter`,
          titleSv: `Bostadskvarter i ${hood.name}`,
          captionEn: `Rooftop-level glide across ${hood.name}’s main residential streets and courtyards.`,
          captionSv: `Glidflygning i takhöjd över bostadsgator och gårdar i ${hood.name}.`,
          center: [round5(cLng - 0.003), round5(cLat + 0.002)],
          zoom: 17.1,
          pitch: 73,
          bearing: 295,
          durationMs: 13000,
          orbitDeltaBearing: 22,
        },
    {
      id: 'greenery',
      titleEn: `${hood.name} Parks & Canopy`,
      titleSv: `Grönområden i ${hood.name}`,
      captionEn: `Tree canopy, local footpaths, and open green spaces around ${hood.name}.`,
      captionSv: `Trädkronor, gångstråk och grönytor i och omkring ${hood.name}.`,
      center: parkCenter,
      zoom: 16.9,
      pitch: 72,
      bearing: 65,
      durationMs: 13000,
      orbitDeltaBearing: 22,
    },
  ];

  return stops;
}

function parseElements(hood, elements, stations) {
  const cLat = hood.center.lat;
  const cLng = hood.center.lng;
  const rawBuildings = [];
  const trees = [];

  for (const el of elements) {
    if (el.type === 'node' && el.tags?.natural === 'tree') {
      if (Number.isFinite(el.lat) && Number.isFinite(el.lon)) {
        trees.push([round5(el.lon), round5(el.lat)]);
      }
      continue;
    }

    if (el.type === 'way' && Array.isArray(el.geometry) && el.geometry.length >= 4) {
      const tags = el.tags ?? {};
      const ring = el.geometry
        .filter((pt) => Number.isFinite(pt.lon) && Number.isFinite(pt.lat))
        .map((pt) => [round5(pt.lon), round5(pt.lat)]);
      if (ring.length < 4) continue;

      let minLng = Infinity;
      let maxLng = -Infinity;
      let minLat = Infinity;
      let maxLat = -Infinity;
      for (const [lng, lat] of ring) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }

      const span = Math.max(maxLng - minLng, maxLat - minLat);
      const isNamed = typeof tags.name === 'string' && tags.name.trim().length > 0;
      const isChurchOrTower =
        tags.building === 'church' ||
        tags.amenity === 'place_of_worship' ||
        tags.building === 'tower';

      // Skip tiny untagged sheds/garages to keep bundles compact
      if (span < 0.000045 && !isNamed && !isChurchOrTower) continue;

      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        ring.push([first[0], first[1]]);
      }

      const explicitHeight = parseMeters(tags.height) ?? parseMeters(tags['building:height']);
      const levels = parseMeters(tags['building:levels']);
      const height = Math.min(
        95,
        Math.max(
          3.5,
          round5(explicitHeight ?? (levels ? levels * 3.3 : isChurchOrTower ? 26 : 14))
        )
      );
      const minHeight = Math.max(
        0,
        round5(parseMeters(tags.min_height) ?? parseMeters(tags['building:min_height']) ?? 0)
      );

      const fc = normalizeOsmColor(tags['building:colour'] ?? tags.colour);
      const rc = normalizeOsmColor(tags['roof:colour']);
      const rs = normalizeRoofShape(tags['roof:shape']);
      const rh = parseMeters(tags['roof:height']);
      const name =
        isNamed && (isChurchOrTower || tags.tourism || tags.historic || tags['building:part'])
          ? tags.name.trim()
          : undefined;

      const entry = {
        id: String(el.id),
        c: ring,
        h: height,
        mh: minHeight > 0 ? minHeight : undefined,
        fc,
        rc,
        rs,
        rh: rh ? round5(Math.min(18, rh)) : undefined,
        b: typeof tags.building === 'string' ? tags.building : undefined,
        name,
      };
      for (const k of Object.keys(entry)) {
        if (entry[k] === undefined) delete entry[k];
      }

      const distKm = haversineKm(cLat, cLng, ring[0][1], ring[0][0]);
      const priority = (name ? 50 : 0) + (isChurchOrTower ? 40 : 0) + height - distKm * 12;
      rawBuildings.push({ entry, priority });
    }
  }

  rawBuildings.sort((a, b) => b.priority - a.priority);
  const buildings = rawBuildings.slice(0, MAX_BUILDINGS_PER_SUBURB).map((x) => x.entry);
  const sampledTrees = downsampleEvenly(trees, MAX_TREES_PER_SUBURB);
  const stops = buildAutoStops(hood, buildings, sampledTrees, stations);

  return { buildings, trees: sampledTrees, rawTreeCount: trees.length, stops };
}

async function main() {
  const force = process.argv.includes('--force');
  const { NEIGHBORHOODS } = await loadTsModule('src/data/neighborhoods.ts');
  const { METRO_STATIONS } = await loadTsModule('src/data/metro.ts');

  const outDir = resolve(process.cwd(), 'public', '3d');
  await mkdir(outDir, { recursive: true });

  const sorted = [...NEIGHBORHOODS].sort(
    (a, b) => (TIER_ORDER[a.safetyTier] ?? 9) - (TIER_ORDER[b.safetyTier] ?? 9)
  );

  console.log(
    `[3d-batch] Starting generation for ${sorted.length} suburbs (high -> above-average -> mixed)...`
  );

  const builtSet = new Set();
  const skippedIds = [];
  const tierStats = {
    high: { total: 0, built: 0, skipped: 0 },
    'above-average': { total: 0, built: 0, skipped: 0 },
    mixed: { total: 0, built: 0, skipped: 0 },
  };
  let totalBuildings = 0;
  let totalTrees = 0;
  let totalRawBytes = 0;
  let totalGzipBytes = 0;

  let cursor = 0;

  async function worker(workerId) {
    while (cursor < sorted.length) {
      const idx = cursor++;
      const hood = sorted[idx];
      const tier = hood.safetyTier;
      tierStats[tier].total += 1;

      const outPath = resolve(outDir, `${hood.id}.json`);

      // Preserve existing valid bundle (e.g. handcrafted sodermalm.json or resumed run)
      if (!force && existsSync(outPath)) {
        try {
          const existingRaw = await readFile(outPath, 'utf8');
          const parsed = JSON.parse(existingRaw);
          if (
            Array.isArray(parsed?.buildings) &&
            parsed.buildings.length >= MIN_BUILDINGS_REQUIRED &&
            Array.isArray(parsed?.stops) &&
            parsed.stops.length > 0
          ) {
            builtSet.add(hood.id);
            tierStats[tier].built += 1;
            totalBuildings += parsed.buildings.length;
            totalTrees += Array.isArray(parsed.trees) ? parsed.trees.length : 0;
            const rawBuf = Buffer.from(existingRaw, 'utf8');
            totalRawBytes += rawBuf.byteLength;
            totalGzipBytes += gzipSync(rawBuf).byteLength;
            console.log(
              `[w${workerId}] [${idx + 1}/${sorted.length}] ${hood.id} (${tier}): cached (${parsed.buildings.length} bldgs)`
            );
            continue;
          }
        } catch {
          // Re-fetch if corrupted
        }
      }

      const bbox = computeClampedBbox(hood);
      const bboxStr = bbox.join(',');
      const query = `[out:json][timeout:45];(way["building"](${bboxStr});way["building:part"](${bboxStr});node["natural"="tree"](${bboxStr}););out geom;`;

      try {
        await sleep(REQUEST_SPACING_MS);
        const data = await fetchOverpassWithRetry(query);
        const { buildings, trees, rawTreeCount, stops } = parseElements(
          hood,
          data.elements,
          METRO_STATIONS
        );

        if (buildings.length < MIN_BUILDINGS_REQUIRED) {
          tierStats[tier].skipped += 1;
          skippedIds.push(hood.id);
          console.log(
            `[w${workerId}] [${idx + 1}/${sorted.length}] ${hood.id} (${tier}): SKIPPED (only ${buildings.length} bldgs)`
          );
          continue;
        }

        const bundle = {
          suburbId: hood.id,
          name: hood.name,
          municipality: hood.municipality,
          center: [round5(hood.center.lng), round5(hood.center.lat)],
          bbox: [bbox[1], bbox[0], bbox[3], bbox[2]],
          generatedAt: new Date().toISOString(),
          source: 'OpenStreetMap contributors via Overpass API',
          stats: {
            buildingCount: buildings.length,
            treeCount: trees.length,
            rawTreeCount,
          },
          stops,
          buildings,
          trees,
        };

        const jsonText = JSON.stringify(bundle);
        await writeFile(outPath, jsonText, 'utf8');
        const rawBuf = Buffer.from(jsonText, 'utf8');
        const gzBytes = gzipSync(rawBuf).byteLength;

        builtSet.add(hood.id);
        tierStats[tier].built += 1;
        totalBuildings += buildings.length;
        totalTrees += trees.length;
        totalRawBytes += rawBuf.byteLength;
        totalGzipBytes += gzBytes;

        console.log(
          `[w${workerId}] [${idx + 1}/${sorted.length}] ${hood.id} (${tier}): OK (${buildings.length} bldgs, ${trees.length} trees, ${(gzBytes / 1024).toFixed(0)} KB gz)`
        );
      } catch (err) {
        tierStats[tier].skipped += 1;
        skippedIds.push(hood.id);
        console.warn(
          `[w${workerId}] [${idx + 1}/${sorted.length}] ${hood.id} (${tier}): SKIPPED (${err?.message || err})`
        );
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i + 1)));

  // Preserve deterministic order of built IDs matching NEIGHBORHOODS
  const builtIdsOrdered = sorted
    .filter((h) => builtSet.has(h.id))
    .map((h) => h.id);

  const manifestSrc = `export interface FlybyTierStats {
  total: number;
  built: number;
  skipped: number;
}

export interface FlybyBuildStats {
  generatedAt: string;
  totalSuburbs: number;
  builtCount: number;
  skippedCount: number;
  skippedIds: string[];
  byTier: {
    high: FlybyTierStats;
    'above-average': FlybyTierStats;
    mixed: FlybyTierStats;
  };
  totalBuildings: number;
  totalTrees: number;
  totalRawBytes: number;
  totalGzipBytes: number;
}

export const AVAILABLE_3D_FLYBY_IDS: ReadonlySet<string> = new Set(${JSON.stringify(
    builtIdsOrdered,
    null,
    2
  )});

export const FLYBY_BUILD_STATS: FlybyBuildStats = ${JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      totalSuburbs: sorted.length,
      builtCount: builtIdsOrdered.length,
      skippedCount: skippedIds.length,
      skippedIds,
      byTier: tierStats,
      totalBuildings,
      totalTrees,
      totalRawBytes,
      totalGzipBytes,
    },
    null,
    2
  )};
`;

  const manifestPath = resolve(process.cwd(), 'src', 'data', 'flybyManifest.ts');
  await writeFile(manifestPath, manifestSrc, 'utf8');

  // Verify disk size
  const manifestStat = await stat(manifestPath);
  console.log('\n=== 3D FLYBY BATCH SUMMARY ===');
  console.log(`Built: ${builtIdsOrdered.length} / ${sorted.length} suburbs (Skipped: ${skippedIds.length})`);
  console.log(`  - High (Consistently Calm): ${tierStats.high.built} / ${tierStats.high.total}`);
  console.log(`  - Medium (Generally Calm):  ${tierStats['above-average'].built} / ${tierStats['above-average'].total}`);
  console.log(`  - Low (Varied by Area):     ${tierStats.mixed.built} / ${tierStats.mixed.total}`);
  console.log(`Total Buildings: ${totalBuildings.toLocaleString()}, Total Trees: ${totalTrees.toLocaleString()}`);
  console.log(
    `Total Bundle Size: ${(totalRawBytes / (1024 * 1024)).toFixed(2)} MB raw / ${(totalGzipBytes / (1024 * 1024)).toFixed(2)} MB gzipped`
  );
  console.log(`Manifest written: ${manifestPath} (${manifestStat.size} bytes)`);
  if (skippedIds.length > 0) {
    console.log(`Skipped IDs: ${skippedIds.join(', ')}`);
  }
}

main().catch((err) => {
  console.error('[3d-batch] Fatal error:', err);
  process.exitCode = 1;
});
