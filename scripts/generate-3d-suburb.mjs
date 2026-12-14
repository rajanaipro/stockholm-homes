import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const OVERPASS_MIRRORS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

// Södermalm bounding box: [south, west, north, east]
const SODERMALM_BBOX = [59.3025, 18.0245, 59.3242, 18.1095];

const SODERMALM_STOPS = [
  {
    id: 'overview',
    titleEn: 'Riddarfjärden & Södermalm Cliffs',
    titleSv: 'Riddarfjärden och Södermalms klippor',
    captionEn:
      'Low-altitude approach over Riddarfjärden skimming past Södermalm’s historic waterfront cliffs and ochre-toned blocks.',
    captionSv:
      'Låg inflygning över Riddarfjärden längs Södermalms klippor och ockrafärgade stenhus.',
    center: [18.0675, 59.3182],
    zoom: 16.3,
    pitch: 71,
    bearing: 145,
    durationMs: 14000,
    orbitDeltaBearing: 20,
  },
  {
    id: 'slussen',
    titleEn: 'Slussen & Katarinahissen',
    titleSv: 'Slussen och Katarinahissen',
    captionEn:
      'Rooftop-level pass by Slussen’s Red/Green metro hub, the steep Katarinavägen cliffside, and Mosebacke terraces.',
    captionSv:
      'Taknivå förbi Slussens knutpunkt med röda och gröna linjen samt Katarinabergets brant och Mosebacke.',
    center: [18.0725, 59.3198],
    zoom: 17.2,
    pitch: 74,
    bearing: 210,
    durationMs: 15000,
    orbitDeltaBearing: 24,
  },
  {
    id: 'medborgarplatsen',
    titleEn: 'Medborgarplatsen & SoFo',
    titleSv: 'Medborgarplatsen och SoFo',
    captionEn:
      'Gliding at building height through Medborgarplatsen, inner courtyards, cafés, and green-line streets in SoFo.',
    captionSv:
      'Glidflygning i bygghöjd över Medborgarplatsen, lummiga innergårdar, kaféer och gröna linjen i SoFo.',
    center: [18.0732, 59.3144],
    zoom: 17.2,
    pitch: 73,
    bearing: 120,
    durationMs: 15000,
    orbitDeltaBearing: 22,
  },
  {
    id: 'vitabergsparken',
    titleEn: 'Vitabergsparken & Sofia kyrka',
    titleSv: 'Vitabergsparken och Sofia kyrka',
    captionEn:
      'Close-up pass past Vitabergsparken’s tree canopy and Sofia Church’s copper dome overlooking eastern Södermalm.',
    captionSv:
      'Närbild förbi Vitabergsparkens trädkronor och Sofia kyrkas kopparkupol över östra Södermalm.',
    center: [18.0888, 59.3122],
    zoom: 17.3,
    pitch: 74,
    bearing: 295,
    durationMs: 15000,
    orbitDeltaBearing: 26,
  },
  {
    id: 'tantolunden',
    titleEn: 'Tantolunden & Hornstull Waterfront',
    titleSv: 'Tantolunden och Hornstulls strand',
    captionEn:
      'Low sweep across Tantolunden’s allotment gardens, Årstaviken beach boardwalks, and Hornstull’s red-line blocks.',
    captionSv:
      'Låg svepning över Tantolundens kolonilotter, Årstavikens strandpromenad och Hornstulls kvarter.',
    center: [18.0415, 59.3146],
    zoom: 16.9,
    pitch: 72,
    bearing: 65,
    durationMs: 15000,
    orbitDeltaBearing: 22,
  },
];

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
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return OSM_COLOR_NAMES[cleaned];
}

function parseMeters(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  const str = String(raw).trim().replace(',', '.');
  const m = str.match(/(\d+(?:\.\d+)?)/);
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

async function fetchOverpass(query) {
  let lastError = null;
  for (const endpoint of OVERPASS_MIRRORS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 65000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      if (!res.ok) {
        lastError = new Error(`${endpoint} returned HTTP ${res.status}`);
        continue;
      }
      const parsed = await res.json();
      if (parsed?.error || !Array.isArray(parsed?.elements) || parsed.elements.length === 0) {
        lastError = new Error(parsed?.error || `${endpoint} returned empty elements`);
        continue;
      }
      return parsed;
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timeoutId);
    }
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

async function main() {
  const bboxStr = SODERMALM_BBOX.join(',');
  const query = `
[out:json][timeout:50];
(
  way["building"](${bboxStr});
  way["building:part"](${bboxStr});
  node["natural"="tree"](${bboxStr});
);
out geom;
`;

  console.log('[3d-gen] Fetching Södermalm buildings & trees from Overpass...');
  const data = await fetchOverpass(query);
  const elements = Array.isArray(data?.elements) ? data.elements : [];

  const buildings = [];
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
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        ring.push([first[0], first[1]]);
      }

      const explicitHeight = parseMeters(tags.height) ?? parseMeters(tags['building:height']);
      const levels = parseMeters(tags['building:levels']);
      const isChurchOrTower =
        tags.building === 'church' ||
        tags.amenity === 'place_of_worship' ||
        tags.building === 'tower';
      const height = Math.min(
        95,
        Math.max(
          3.5,
          round5(explicitHeight ?? (levels ? levels * 3.3 : isChurchOrTower ? 26 : 15))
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
        typeof tags.name === 'string' && tags.name.trim() && (isChurchOrTower || tags.tourism || tags.historic || tags['building:part'])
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
      // Strip undefined keys to keep JSON compact
      for (const key of Object.keys(entry)) {
        if (entry[key] === undefined) delete entry[key];
      }
      buildings.push(entry);
    }
  }

  const sampledTrees = downsampleEvenly(trees, 1800);

  const bundle = {
    suburbId: 'sodermalm',
    name: 'Södermalm',
    municipality: 'Stockholms stad',
    center: [18.071, 59.315],
    bbox: [SODERMALM_BBOX[1], SODERMALM_BBOX[0], SODERMALM_BBOX[3], SODERMALM_BBOX[2]],
    generatedAt: new Date().toISOString(),
    source: 'OpenStreetMap contributors via Overpass API',
    stats: {
      buildingCount: buildings.length,
      treeCount: sampledTrees.length,
      rawTreeCount: trees.length,
    },
    stops: SODERMALM_STOPS,
    buildings,
    trees: sampledTrees,
  };

  const outDir = resolve(process.cwd(), 'public', '3d');
  await mkdir(outDir, { recursive: true });
  const outPath = resolve(outDir, 'sodermalm.json');
  const jsonText = JSON.stringify(bundle);
  await writeFile(outPath, jsonText, 'utf8');

  const sizeKb = (Buffer.byteLength(jsonText, 'utf8') / 1024).toFixed(1);
  console.log(
    `[3d-gen] Wrote ${outPath}: ${buildings.length} buildings, ${sampledTrees.length}/${trees.length} trees (${sizeKb} KB)`
  );
}

main().catch((err) => {
  console.error('[3d-gen] Failed:', err);
  process.exitCode = 1;
});
