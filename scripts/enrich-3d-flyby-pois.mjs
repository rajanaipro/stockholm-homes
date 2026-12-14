import { build } from 'esbuild';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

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

const SLOTS_ORDER = [
  'train_station',
  'grocery',
  'gym',
  'salon',
  'park',
  'museum',
  'culture',
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function pointInPolygon(point, polygon) {
  if (!Array.isArray(polygon) || polygon.length < 3) return false;
  const [x, y] = point; // [lat, lng]
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function inBbox(lat, lng, bbox) {
  const [west, south, east, north] = bbox;
  return lng >= west && lng <= east && lat >= south && lat <= north;
}

function normalizeName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function round5(n) {
  return Math.round(n * 1e5) / 1e5;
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

let mirrorIdx = 0;

async function queryOverpassRaw(ql) {
  let lastErr = null;
  for (let attempt = 0; attempt < OVERPASS_MIRRORS.length * 2; attempt++) {
    const mirror = OVERPASS_MIRRORS[(mirrorIdx + attempt) % OVERPASS_MIRRORS.length];
    try {
      const res = await fetch(mirror, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: `data=${encodeURIComponent(ql)}`,
        signal: AbortSignal.timeout(65000),
      });
      if (!res.ok) {
        lastErr = new Error(`HTTP ${res.status} from ${mirror}`);
        await sleep(800);
        continue;
      }
      const data = await res.json();
      if (!data || !Array.isArray(data.elements)) {
        lastErr = new Error(`Invalid JSON from ${mirror}`);
        await sleep(800);
        continue;
      }
      mirrorIdx = (mirrorIdx + attempt + 1) % OVERPASS_MIRRORS.length;
      return data.elements;
    } catch (err) {
      lastErr = err;
      await sleep(900);
    }
  }
  throw lastErr ?? new Error('All Overpass mirrors failed');
}

async function queryWithSplitFallback(bboxArr, buildBody) {
  const [s, w, n, e] = bboxArr;
  const bboxStr = `${s.toFixed(4)},${w.toFixed(4)},${n.toFixed(4)},${e.toFixed(4)}`;
  const ql = `[out:json][timeout:60];(\n${buildBody(bboxStr)}\n);out center tags;`;
  try {
    return await queryOverpassRaw(ql);
  } catch (err) {
    console.warn(`Full-bbox Overpass query failed (${err?.message ?? err}), splitting North/South...`);
    const midLat = (s + n) / 2;
    const southStr = `${s.toFixed(4)},${w.toFixed(4)},${midLat.toFixed(4)},${e.toFixed(4)}`;
    const northStr = `${midLat.toFixed(4)},${w.toFixed(4)},${n.toFixed(4)},${e.toFixed(4)}`;
    const southEls = await queryOverpassRaw(
      `[out:json][timeout:60];(\n${buildBody(southStr)}\n);out center tags;`
    );
    await sleep(600);
    const northEls = await queryOverpassRaw(
      `[out:json][timeout:60];(\n${buildBody(northStr)}\n);out center tags;`
    );
    return [...southEls, ...northEls];
  }
}

function extractCoords(el) {
  const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
  const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat: round5(lat), lng: round5(lng) };
}

function buildAddress(tags) {
  if (!tags) return undefined;
  const street = tags['addr:street'];
  const num = tags['addr:housenumber'];
  if (street && num) return `${street} ${num}`;
  if (street) return street;
  return undefined;
}

function classifyGroceryCategory(name, brand) {
  const text = `${name} ${brand || ''}`;
  if (/\bica\b/i.test(text)) return 'ica';
  if (/hemk[öo]p/i.test(text)) return 'hemkop';
  if (/\bcoop\b/i.test(text)) return 'coop';
  return 'other_grocer';
}

function scoreProminence(slot, candidate) {
  let score = 0;
  const name = candidate.name || '';
  const lower = name.toLowerCase();

  if (candidate.source === 'fallback') score += 6;
  if (candidate.openingHours) score += 3;
  if (candidate.address) score += 2;

  if (slot === 'grocery') {
    if (candidate.category === 'ica' || candidate.category === 'hemkop' || candidate.category === 'coop') {
      score += 18;
    }
    if (/(kvantum|maxi|supermarket|stormarknad|matvärlden|willys|lidl)/i.test(lower)) {
      score += 10;
    }
  } else if (slot === 'gym') {
    if (/(sats|friskis|nordic wellness|fitness24seven|stc|actic|puls)/i.test(lower)) {
      score += 18;
    }
  } else if (slot === 'train_station') {
    if (candidate.category === 'train_station') score += 20;
    if (candidate.isMetroFallback) score += 16;
  } else if (slot === 'park') {
    if (candidate.osmType === 'nature_reserve') score += 12;
    else if (candidate.osmType === 'park') score += 16;
    if (/(park|skog|lund|äng|naturreservat)/i.test(lower)) score += 6;
  } else if (slot === 'museum') {
    if (candidate.osmType === 'museum') score += 24;
    else if (candidate.osmType === 'gallery') score += 18;
    else if (candidate.osmType === 'castle' || candidate.osmType === 'manor') score += 16;
    else score += 6;
  } else if (slot === 'culture') {
    if (candidate.osmType === 'library') score += 22;
    else if (candidate.osmType === 'theatre' || candidate.osmType === 'arts_centre') score += 20;
    else if (candidate.osmType === 'cinema') score += 18;
    else if (candidate.osmType === 'community_centre') score += 10;
  }
  return score;
}

function mapFallbackSlot(category) {
  if (category === 'ica' || category === 'hemkop' || category === 'coop' || category === 'other_grocer') {
    return 'grocery';
  }
  if (category === 'gym') return 'gym';
  if (category === 'salon') return 'salon';
  if (category === 'train_station' || category === 'tram_stop') return 'train_station';
  if (category === 'park') return 'park';
  if (category === 'museum_historic') return 'museum';
  if (category === 'library' || category === 'cinema') return 'culture';
  return null;
}

async function main() {
  const [{ NEIGHBORHOODS }, { AVAILABLE_3D_FLYBY_IDS }, { FALLBACK_POIS }, { METRO_STATIONS }] =
    await Promise.all([
      loadTsModule('src/data/neighborhoods.ts'),
      loadTsModule('src/data/flybyManifest.ts'),
      loadTsModule('src/data/fallbackPois.ts'),
      loadTsModule('src/data/metro.ts'),
    ]);

  const neighborhoodById = new Map(NEIGHBORHOODS.map((n) => [n.id, n]));
  const builtIds = Array.from(AVAILABLE_3D_FLYBY_IDS).filter((id) =>
    existsSync(resolve(process.cwd(), 'public', '3d', `${id}.json`))
  );

  // Sort by safety tier: high -> above-average -> mixed
  builtIds.sort((a, b) => {
    const na = neighborhoodById.get(a);
    const nb = neighborhoodById.get(b);
    const ta = TIER_ORDER[na?.safetyTier ?? 'mixed'] ?? 9;
    const tb = TIER_ORDER[nb?.safetyTier ?? 'mixed'] ?? 9;
    if (ta !== tb) return ta - tb;
    return a.localeCompare(b);
  });

  console.log(`Found ${builtIds.length} built 3D suburb bundles.`);

  // Read all bundles to compute union bounding box
  const bundleMap = new Map();
  let minLat = 90;
  let maxLat = -90;
  let minLng = 180;
  let maxLng = -180;

  for (const id of builtIds) {
    const filePath = resolve(process.cwd(), 'public', '3d', `${id}.json`);
    const bundle = JSON.parse(await readFile(filePath, 'utf8'));
    bundleMap.set(id, { filePath, bundle });
    const [w, s, e, n] = bundle.bbox;
    if (s < minLat) minLat = s;
    if (n > maxLat) maxLat = n;
    if (w < minLng) minLng = w;
    if (e > maxLng) maxLng = e;
  }

  const regionalBbox = [minLat - 0.05, minLng - 0.06, maxLat + 0.05, maxLng + 0.06];
  console.log(
    `Querying Overpass for Greater Stockholm (${regionalBbox.map((v) => v.toFixed(3)).join(', ')})...`
  );

  const candidatesBySlot = Object.fromEntries(SLOTS_ORDER.map((s) => [s, []]));

  // Query 1: Groceries
  console.log('1/4 Fetching groceries...');
  const groceryEls = await queryWithSplitFallback(
    regionalBbox,
    (b) => `  nwr["shop"~"^(supermarket|convenience|grocery)$"]["name"](${b});`
  );
  for (const el of groceryEls) {
    const coords = extractCoords(el);
    const name = el.tags?.name?.trim();
    if (!coords || !name) continue;
    candidatesBySlot.grocery.push({
      id: `osm-${el.type}-${el.id}`,
      slot: 'grocery',
      name,
      category: classifyGroceryCategory(name, el.tags?.brand),
      lat: coords.lat,
      lng: coords.lng,
      openingHours: el.tags?.opening_hours,
      address: buildAddress(el.tags),
      source: 'osm',
    });
  }
  await sleep(700);

  // Query 2: Gyms & Salons
  console.log('2/4 Fetching gyms & salons...');
  const gymSalonEls = await queryWithSplitFallback(
    regionalBbox,
    (b) => `  nwr["leisure"="fitness_centre"]["name"](${b});
  nwr["sport"="fitness"]["name"](${b});
  nwr["shop"~"^(hairdresser|beauty)$"]["name"](${b});`
  );
  for (const el of gymSalonEls) {
    const coords = extractCoords(el);
    const name = el.tags?.name?.trim();
    if (!coords || !name) continue;
    const isSalon = el.tags?.shop === 'hairdresser' || el.tags?.shop === 'beauty';
    const slot = isSalon ? 'salon' : 'gym';
    candidatesBySlot[slot].push({
      id: `osm-${el.type}-${el.id}`,
      slot,
      name,
      category: isSalon ? 'salon' : 'gym',
      lat: coords.lat,
      lng: coords.lng,
      openingHours: el.tags?.opening_hours,
      address: buildAddress(el.tags),
      source: 'osm',
    });
  }
  await sleep(700);

  // Query 3: Train/Metro/Tram Stations & Parks
  console.log('3/4 Fetching train stations & parks...');
  const transitParkEls = await queryWithSplitFallback(
    regionalBbox,
    (b) => `  nwr["railway"~"^(station|halt|tram_stop)$"]["name"](${b});
  nwr["public_transport"="station"]["name"](${b});
  nwr["leisure"~"^(park|nature_reserve|garden)$"]["name"](${b});`
  );
  for (const el of transitParkEls) {
    const coords = extractCoords(el);
    const name = el.tags?.name?.trim();
    if (!coords || !name) continue;
    if (el.tags?.leisure) {
      candidatesBySlot.park.push({
        id: `osm-${el.type}-${el.id}`,
        slot: 'park',
        name,
        category: 'park',
        osmType: el.tags.leisure,
        lat: coords.lat,
        lng: coords.lng,
        openingHours: el.tags?.opening_hours,
        address: buildAddress(el.tags),
        source: 'osm',
      });
    } else {
      const isTram = el.tags?.railway === 'tram_stop' && el.tags?.public_transport !== 'station';
      candidatesBySlot.train_station.push({
        id: `osm-${el.type}-${el.id}`,
        slot: 'train_station',
        name,
        category: isTram ? 'tram_stop' : 'train_station',
        lat: coords.lat,
        lng: coords.lng,
        openingHours: el.tags?.opening_hours,
        address: buildAddress(el.tags),
        source: 'osm',
      });
    }
  }
  await sleep(700);

  // Query 4: Museums & Culture
  console.log('4/4 Fetching museums & culture venues...');
  const cultureEls = await queryWithSplitFallback(
    regionalBbox,
    (b) => `  nwr["tourism"~"^(museum|gallery)$"]["name"](${b});
  nwr["historic"~"^(museum|castle|manor|monument|memorial|archaeological_site|fort)$"]["name"](${b});
  nwr["amenity"~"^(library|cinema|theatre|arts_centre|community_centre)$"]["name"](${b});`
  );
  for (const el of cultureEls) {
    const coords = extractCoords(el);
    const name = el.tags?.name?.trim();
    if (!coords || !name) continue;
    if (el.tags?.amenity) {
      const am = el.tags.amenity;
      const cat = am === 'library' || am === 'community_centre' ? 'library' : 'cinema';
      candidatesBySlot.culture.push({
        id: `osm-${el.type}-${el.id}`,
        slot: 'culture',
        name,
        category: cat,
        osmType: am,
        lat: coords.lat,
        lng: coords.lng,
        openingHours: el.tags?.opening_hours,
        address: buildAddress(el.tags),
        source: 'osm',
      });
    } else {
      const osmType = el.tags?.tourism || el.tags?.historic || 'museum';
      candidatesBySlot.museum.push({
        id: `osm-${el.type}-${el.id}`,
        slot: 'museum',
        name,
        category: 'museum_historic',
        osmType,
        lat: coords.lat,
        lng: coords.lng,
        openingHours: el.tags?.opening_hours,
        address: buildAddress(el.tags),
        source: 'osm',
      });
    }
  }

  // Merge FALLBACK_POIS
  for (const poi of FALLBACK_POIS) {
    const slot = mapFallbackSlot(poi.category);
    if (!slot) continue;
    candidatesBySlot[slot].push({
      id: poi.id,
      slot,
      name: poi.name,
      category: poi.category,
      lat: round5(poi.lat),
      lng: round5(poi.lng),
      openingHours: poi.openingHours,
      address: poi.address,
      source: poi.source ?? 'fallback',
    });
  }

  // Merge METRO_STATIONS into train_station
  for (const st of METRO_STATIONS) {
    candidatesBySlot.train_station.push({
      id: `metro-${st.id}`,
      slot: 'train_station',
      name: st.name,
      category: 'train_station',
      isMetroFallback: true,
      lat: round5(st.lat),
      lng: round5(st.lng),
      source: 'fallback',
    });
  }

  // Deduplicate within each slot by id and close identical normalized name
  for (const slot of SLOTS_ORDER) {
    const raw = candidatesBySlot[slot];
    const deduped = [];
    const seenIds = new Set();
    for (const c of raw) {
      if (seenIds.has(c.id)) continue;
      seenIds.add(c.id);
      const norm = normalizeName(c.name);
      const dupNearby = deduped.some(
        (d) =>
          normalizeName(d.name) === norm &&
          haversineMeters(d.lat, d.lng, c.lat, c.lng) < 80
      );
      if (!dupNearby) deduped.push(c);
    }
    candidatesBySlot[slot] = deduped;
    console.log(`  Slot "${slot}": ${deduped.length} candidates loaded`);
  }

  // Assign 7 featured POIs per suburb
  const tierStats = {
    high: 0,
    'above-average': 0,
    mixed: 0,
  };
  const slotCoverage = Object.fromEntries(
    SLOTS_ORDER.map((s) => [s, { total: 0, inside: 0, nearby: 0 }])
  );

  for (const id of builtIds) {
    const nb = neighborhoodById.get(id);
    const { filePath, bundle } = bundleMap.get(id);
    const tier = nb?.safetyTier ?? 'mixed';
    tierStats[tier] = (tierStats[tier] ?? 0) + 1;

    const [centerLng, centerLat] = bundle.center;
    const chosen = [];
    const usedIds = new Set();
    const usedNames = new Set();

    for (const slot of SLOTS_ORDER) {
      const pool = candidatesBySlot[slot];
      const insideCandidates = [];
      const nearbyCandidates = [];

      for (const cand of pool) {
        if (usedIds.has(cand.id)) continue;
        const norm = normalizeName(cand.name);
        if (usedNames.has(norm)) continue;

        if (slot === 'culture') {
          const museumPick = chosen.find((c) => c.slot === 'museum');
          if (
            museumPick &&
            (museumPick.id === cand.id ||
              haversineMeters(museumPick.lat, museumPick.lng, cand.lat, cand.lng) < 40)
          ) {
            continue;
          }
        }

        const distM = haversineMeters(centerLat, centerLng, cand.lat, cand.lng);
        const inside =
          (nb?.polygon && pointInPolygon([cand.lat, cand.lng], nb.polygon)) ||
          inBbox(cand.lat, cand.lng, bundle.bbox);

        if (inside) {
          insideCandidates.push({ cand, distM });
        } else if (distM <= 8000) {
          nearbyCandidates.push({ cand, distM });
        }
      }

      let picked = null;
      let isInside = true;

      if (insideCandidates.length > 0) {
        insideCandidates.sort((a, b) => {
          const spreadA =
            chosen.length > 0 &&
            chosen.every((c) => haversineMeters(c.lat, c.lng, a.cand.lat, a.cand.lng) >= 120)
              ? 25
              : 0;
          const spreadB =
            chosen.length > 0 &&
            chosen.every((c) => haversineMeters(c.lat, c.lng, b.cand.lat, b.cand.lng) >= 120)
              ? 25
              : 0;
          const scoreA = scoreProminence(slot, a.cand) + spreadA - a.distM / 150;
          const scoreB = scoreProminence(slot, b.cand) + spreadB - b.distM / 150;
          return scoreB - scoreA;
        });
        picked = insideCandidates[0].cand;
        isInside = true;
      } else if (nearbyCandidates.length > 0) {
        nearbyCandidates.sort((a, b) => {
          // Strongly prefer closest venue outside the suburb, with mild prominence tiebreak
          const scoreA = scoreProminence(slot, a.cand) * 0.5 - a.distM / 45;
          const scoreB = scoreProminence(slot, b.cand) * 0.5 - b.distM / 45;
          return scoreB - scoreA;
        });
        picked = nearbyCandidates[0].cand;
        isInside = false;
      }

      if (picked) {
        usedIds.add(picked.id);
        usedNames.add(normalizeName(picked.name));
        const item = {
          id: picked.id,
          slot,
          name: picked.name,
          category: picked.category,
          lat: picked.lat,
          lng: picked.lng,
          insideSuburb: isInside,
          ...(picked.openingHours ? { openingHours: picked.openingHours } : {}),
          ...(picked.address ? { address: picked.address } : {}),
          source: picked.source,
        };
        chosen.push(item);
        slotCoverage[slot].total += 1;
        if (isInside) slotCoverage[slot].inside += 1;
        else slotCoverage[slot].nearby += 1;
      }
    }

    bundle.featuredPois = chosen;
    await writeFile(filePath, JSON.stringify(bundle), 'utf8');
  }

  console.log('\n=== 3D Flyby 7-Highlight Enrichment Summary ===');
  console.log(
    `Suburbs enriched: ${builtIds.length} (High: ${tierStats.high}, Above-Average: ${tierStats['above-average']}, Mixed: ${tierStats.mixed})`
  );
  for (const slot of SLOTS_ORDER) {
    const st = slotCoverage[slot];
    console.log(
      `  ${slot.padEnd(14)} -> ${st.total}/${builtIds.length} suburbs (${st.inside} inside, ${st.nearby} nearby)`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
