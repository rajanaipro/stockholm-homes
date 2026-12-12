# Stockholm Homes Explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 100% static, GitHub Pages-ready interactive Stockholm map app for finding rental homes within a 30-minute commute of Centralen (T-Centralen), complete with Red/Green metro lines, winter-ready commute breakdowns, cited neighborhood safety/rent guides, toggleable POI layers, a personal shortlist with side-by-side comparison and safe URL sharing, a rental sites directory, Light/Dark themes, Framer Motion animations, and a 6-step Guided Tour.

**Architecture:** Client-side React + TypeScript + Vite SPA using Leaflet (`react-leaflet`) over CartoDB Positron (Light) and Dark Matter (Dark) OpenStreetMap tiles. Transit routing runs offline on a lightweight Red + Green line station graph with SL timetable edge weights, while POIs load from OpenStreetMap Overpass with a curated static Stockholm fallback so the map never appears empty. Shortlists persist in `localStorage` and share safely via compressed URL hashes (`#share=...`) with non-destructive Merge/Replace prompts.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS, Leaflet, `react-leaflet`, `framer-motion`, `lucide-react`, `lz-string`, Vitest, `@testing-library/react`, GitHub Actions (GitHub Pages).

**Spec:** [2026-12-12-stockholm-homes-design.md](../specs/2026-12-12-stockholm-homes-design.md)

## Global Constraints

- **Static GitHub Pages Hosting:** Must build to `dist/` with relative asset paths (`base: './'`) and include `.github/workflows/deploy.yml`. Zero backend servers, zero paid API keys, $0 cost.
- **Default Destination:** Centralen (`T-Centralen, Centralplan 15, 111 20 Stockholm`, `59.331, 18.0593`), with support for setting a custom Stockholm workplace pin.
- **Winter Commute Model:** Walking speed `4.5 km/h` with `1.25` pedestrian detour factor; walks over `10` minutes show a "Long winter walk" warning; default max commute `30` minutes (slider `15`–`45` minutes); interchange transfer penalty `3` minutes.
- **Honest Citations:** Every safety rating, rent estimate, transit claim, and map place must include clickable links to official or primary sources (`start.stockholm`, `polisen.se`, `bra.se`, `sl.se`, `openstreetmap.org`, Google Maps). Never invent safety scores for areas outside curated polygons.
- **Themes & Motion:** Default **Nordic Daylight** (`#FAF9F6` / `#F1EFEA`, `#182026`, `#1E5B88`, `#D9822B`) + **Archipelago Night** (`#0F172A` / `#1E293B`, `#38BDF8`), saving official SL Red (`#D71D24`) and SL Green (`#179D4D`) strictly for metro lines/badges. Framer Motion must honor `prefers-reduced-motion` via `<MotionConfig reducedMotion="user">`.

## Review Focus

1. **Direct walk beats metro near Centralen:** A home 500 m from Centralen must report a direct walk (~8 min) instead of routing through a metro station and adding train/transfer overhead (pinned in Task 2).
2. **Station beyond max commute limit:** When a station's metro ride alone exceeds `maxMinutes` (e.g., 35 min ride with 30 min limit), its walking catch-zone radius must be excluded (never a negative radius) (pinned in Task 2).
3. **Home pinned outside curated neighborhoods or outside Stockholms stad:** A pin outside all polygons returns `null` (shows "No curated area guide" + official links, never an invented score), and neighboring municipalities (e.g., Danderyd) explicitly cite Polisen + Brå rather than Stockholms stad's *Trygghetsmätningen* (pinned in Task 3).
4. **Overpass API failure or rate limit (HTTP 429 / network error):** Must seamlessly serve bundled Stockholm fallback POIs and flag fallback status without throwing or leaving the map empty (pinned in Task 4).
5. **Corrupt `#share=...` hash or invalid JSON import, and non-destructive merge:** Opening a broken share hash or bad JSON file must fail gracefully without crashing or clearing `localStorage`, and merging a valid share payload must deduplicate matching listings without losing existing notes (pinned in Task 5).

---

## File Structure

- `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.github/workflows/deploy.yml` — Build, test, and GitHub Pages deployment config.
- `src/index.css` — Tailwind CSS + Nordic Daylight & Archipelago Night CSS custom properties + Leaflet theme overrides.
- `src/types.ts` — Shared TypeScript types for stations, commute results, neighborhoods, POIs, saved homes, and share payloads.
- `src/data/metro.ts` — Red (T13, T14) and Green (T17, T18, T19) line station coordinates, edges, SL ride times, and default office.
- `src/data/neighborhoods.ts` — ~20 curated Stockholm neighborhoods with GeoJSON polygons, cited safety tiers, rent ranges, vibes, and area search links.
- `src/data/fallbackPois.ts` — Bundled Stockholm POI dataset across all 14 categories.
- `src/data/resources.ts` — Curated Stockholm rental sites and official citation links.
- `src/data/sampleHomes.ts` — 3 clearly marked sample homes for first-visit GitHub Pages users.
- `src/lib/commute.ts` — Haversine math, winter walk estimator, Dijkstra metro graph solver, catch-zone calculator, and Google Maps transit URL builder.
- `src/lib/geo.ts` — Point-in-polygon matching for neighborhoods.
- `src/lib/overpass.ts` — Overpass query builder, OSM chain classifier (ICA/Hemköp/Coop/Other), response parser, cache, and fallback loader.
- `src/lib/shortlist.ts` — Listing source detector, `localStorage` persistence, `lz-string` share-link codec, deduplicating merge, JSON export/import, and Nominatim Stockholm geocoder.
- `src/components/StockholmMap.tsx` — Interactive Leaflet map with Light/Dark tiles, metro lines, catch-zones, neighborhood polygons, 14 POI layers, office pin, and home markers.
- `src/components/LayerControls.tsx` — Commute slider, custom office picker, and Primary + Essentials/Lifestyle POI toggles.
- `src/components/AreasPanel.tsx` — Browsable neighborhood safety, vibe, and rent guide with citations and Qasa/Blocket links.
- `src/components/ShortlistPanel.tsx` — Add-home form, scored saved-home cards, sample data toggle, share link, and JSON export/import.
- `src/components/CompareModal.tsx` — Side-by-side comparison table for 2–4 saved homes.
- `src/components/ResourcesModal.tsx` — Stockholm Rental Sites & Official Citations directory.
- `src/components/ShareBanner.tsx` — Non-destructive Merge / Replace / Dismiss banner for `#share=...` links.
- `src/components/GuidedTour.tsx` — 6-step interactive walkthrough with Framer Motion transitions.
- `src/components/TopBar.tsx` — App header with Light/Dark toggle, Guided Tour button, Rental Sites button, and mobile view switcher.
- `src/App.tsx`, `src/main.tsx`, `README.md` — Application shell and public documentation.

---

### Task 1: Project Scaffold, Theme Tokens & GitHub Pages Config

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/index.css`, `src/main.tsx`, `src/types.ts`, `.github/workflows/deploy.yml`, `.gitignore`
- Test: `src/__tests__/types.test.ts`

**Interfaces:**
- Produces: All shared TypeScript interfaces in `src/types.ts`:
  - `LatLng`, `OfficeLocation`, `MetroLineColor` (`'red' | 'green'`), `MetroStation`, `MetroEdge`
  - `CommuteResult`, `CatchZone`
  - `SafetyTier` (`'high' | 'above-average' | 'mixed'`), `CitationLink`, `Neighborhood`
  - `PoiCategory` (`'ica' | 'hemkop' | 'coop' | 'gym' | 'salon' | 'park' | 'school' | 'pharmacy' | 'clinic' | 'other_grocer' | 'pub_restaurant' | 'cinema' | 'library' | 'mall'`), `PoiItem`
  - `PropertyType`, `ContractType`, `HomeStatus`, `SavedHome`, `SharePayload`, `ThemeMode`

- [ ] **Step 1: Initialize git repo and scaffold package.json + configs**
  Run `git init` and create `package.json` with React 19, Vite 6, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), `leaflet`, `@types/leaflet`, `react-leaflet`, `framer-motion`, `lucide-react`, `lz-string`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`. Configure `vite.config.ts` with `base: './'`, React plugin, Tailwind plugin, and Vitest `environment: 'jsdom'`. Add `.github/workflows/deploy.yml` deploying `dist/` to GitHub Pages on push to `main`.

- [ ] **Step 2: Install dependencies**
  Run: `npm install`
  Expected: Exits 0, `node_modules` installed cleanly.

- [ ] **Step 3: Create `index.html`, `src/index.css`, `src/types.ts`, and minimal `src/main.tsx` / `src/App.tsx`**
  Define Nordic Daylight (`:root`) and Archipelago Night (`[data-theme="dark"]`) CSS variables, official SL Red (`#D71D24`) and SL Green (`#179D4D`) tokens, and all domain interfaces in `src/types.ts`.

- [ ] **Step 4: Write and run a smoke test verifying Vite build and Vitest setup**
  Create `src/__tests__/types.test.ts` asserting `DEFAULT_MAX_COMMUTE_MINUTES === 30` and `WINTER_WALK_WARNING_MINUTES === 10` exported from `src/types.ts`.
  Run: `npm test -- --run` and `npm run build`
  Expected: Test passes and `dist/` builds cleanly with relative paths.

- [ ] **Step 5: Commit**
  ```bash
  git add .
  git commit -m "chore: scaffold stockholm homes app with theme tokens and github pages workflow"
  ```

---

### Task 2: Stockholm Transit Data & Commute Graph Engine

**Files:**
- Create: `src/data/metro.ts`, `src/lib/commute.ts`
- Test: `src/lib/__tests__/commute.test.ts`

**Interfaces:**
- Consumes: `LatLng`, `OfficeLocation`, `MetroStation`, `MetroEdge`, `CommuteResult`, `CatchZone` from `src/types.ts`
- Produces:
  - `CENTRALEN_DESTINATION: OfficeLocation` (`T-Centralen, Centralplan 15, 111 20 Stockholm`, `59.331, 18.0593`)
  - `METRO_STATIONS: MetroStation[]`, `METRO_EDGES: MetroEdge[]`, `RED_LINE_BRANCHES: string[][]`, `GREEN_LINE_BRANCHES: string[][]`
  - `haversineKm(a: LatLng, b: LatLng): number`
  - `estimateWalkMinutes(distanceKm: number): number`
  - `computeCommute(from: LatLng, office: OfficeLocation, maxMinutes: number): CommuteResult`
  - `computeStationCatchZones(office: OfficeLocation, maxMinutes: number): CatchZone[]`
  - `buildGoogleMapsTransitUrl(from: LatLng, office: OfficeLocation): string`

- [ ] **Step 1: Write failing tests in `src/lib/__tests__/commute.test.ts`**
  ```ts
  test('estimateWalkMinutes applies 1.25 detour factor at 4.5 km/h', () => {
    expect(estimateWalkMinutes(0.9)).toBeCloseTo(15, 1);
  });

  test('direct walk beats metro when home is 500m from Google Stockholm (Review Focus #1)', () => {
    const res = computeCommute({ lat: 59.3355, lng: 18.0510 }, GOOGLE_STOCKHOLM_OFFICE, 30);
    expect(res.isDirectWalk).toBe(true);
    expect(res.totalMinutes).toBeLessThan(12);
    expect(res.withinLimit).toBe(true);
  });

  test('Liljeholmen to Google Stockholm uses Red line to T-Centralen within 30 min', () => {
    const res = computeCommute({ lat: 59.3108, lng: 18.0230 }, GOOGLE_STOCKHOLM_OFFICE, 30);
    expect(res.isDirectWalk).toBe(false);
    expect(res.originStation?.id).toBe('liljeholmen');
    expect(res.trainMinutes).toBeGreaterThanOrEqual(8);
    expect(res.trainMinutes).toBeLessThanOrEqual(12);
    expect(res.withinLimit).toBe(true);
  });

  test('cross-line commute to custom office includes 3-minute transfer penalty', () => {
    const customOffice: OfficeLocation = { name: 'Alvik Office', address: 'Alvik', lat: 59.3335, lng: 17.9802 };
    const res = computeCommute({ lat: 59.3108, lng: 18.0230 }, customOffice, 45);
    expect(res.transferStation).toBeTruthy();
    expect(res.trainMinutes).toBeGreaterThan(18);
  });

  test('flags walks over 10 minutes as winter walk warning', () => {
    const res = computeCommute({ lat: 59.3020, lng: 18.0120 }, GOOGLE_STOCKHOLM_OFFICE, 30);
    expect(res.isWinterWalkWarning).toBe(true);
  });

  test('computeStationCatchZones excludes stations whose ride exceeds maxMinutes (Review Focus #2)', () => {
    const zones = computeStationCatchZones(GOOGLE_STOCKHOLM_OFFICE, 15);
    expect(zones.every((z) => z.radiusMeters > 0)).toBe(true);
    expect(zones.some((z) => z.station.id === 'norsborg')).toBe(false);
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- --run src/lib/__tests__/commute.test.ts`
  Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `src/data/metro.ts` and `src/lib/commute.ts`**
  Include all Red (T13, T14) and Green (T17, T18, T19) stations with accurate WGS84 coordinates and SL timetable adjacent-station minutes. Implement Dijkstra over `(stationId, lineColor)` states with a `3`-minute transfer penalty at interchange hubs (`t-centralen`, `slussen`, `gamla-stan`). Return whichever is faster: direct walk or best `(nearest 3 origin stations × nearest 3 dest stations)` transit route.

- [ ] **Step 4: Run tests to verify they pass**
  Run: `npm test -- --run src/lib/__tests__/commute.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add src/data/metro.ts src/lib/commute.ts src/lib/__tests__/commute.test.ts
  git commit -m "feat: add stockholm red/green metro graph and winter commute engine"
  ```

---

### Task 3: Curated Neighborhoods, Citations & Rental Directory Data

**Files:**
- Create: `src/data/neighborhoods.ts`, `src/lib/geo.ts`, `src/data/resources.ts`
- Test: `src/lib/__tests__/geo.test.ts`

**Interfaces:**
- Consumes: `LatLng`, `Neighborhood`, `CitationLink` from `src/types.ts`
- Produces:
  - `NEIGHBORHOODS: Neighborhood[]` (~20 areas along Red & Green lines)
  - `findNeighborhoodForPoint(point: LatLng, neighborhoods?: Neighborhood[]): Neighborhood | null`
  - `buildQasaAreaUrl(areaQuery: string): string`, `buildBlocketAreaUrl(areaQuery: string): string`
  - `RENTAL_SITES`, `OFFICIAL_CITATIONS` in `src/data/resources.ts`

- [ ] **Step 1: Write failing tests in `src/lib/__tests__/geo.test.ts`**
  ```ts
  test('matches Södermalm coordinate to Södermalm neighborhood with Stockholms stad citation', () => {
    const hood = findNeighborhoodForPoint({ lat: 59.3160, lng: 18.0710 });
    expect(hood?.id).toBe('sodermalm');
    expect(hood?.citations.some((c) => c.url.includes('start.stockholm'))).toBe(true);
  });

  test('returns null for pin outside all curated polygons — never invents a score (Review Focus #3)', () => {
    const hood = findNeighborhoodForPoint({ lat: 59.6500, lng: 17.9200 });
    expect(hood).toBeNull();
  });

  test('neighboring municipality (Danderyd / Mörby) cites Polisen and Brå with non-Stockholms-stad note (Review Focus #3)', () => {
    const danderyd = NEIGHBORHOODS.find((n) => n.id === 'danderyd-morby');
    expect(danderyd?.municipality).toBe('Danderyd');
    expect(danderyd?.safetyNote).toMatch(/outside Stockholms stad/i);
    expect(danderyd?.citations.some((c) => c.url.includes('polisen.se'))).toBe(true);
    expect(danderyd?.citations.some((c) => c.url.includes('bra.se'))).toBe(true);
  });

  test('every neighborhood and rental site has valid https URLs', () => {
    expect(NEIGHBORHOODS.length).toBeGreaterThanOrEqual(18);
    for (const n of NEIGHBORHOODS) {
      expect(n.citations.length).toBeGreaterThanOrEqual(2);
      expect(n.citations.every((c) => c.url.startsWith('https://'))).toBe(true);
    }
    expect(RENTAL_SITES.length).toBeGreaterThanOrEqual(9);
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- --run src/lib/__tests__/geo.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/data/neighborhoods.ts`, `src/lib/geo.ts`, and `src/data/resources.ts`**
  Author ~20 clean GeoJSON polygons covering Inner City (Norrmalm/Vasastan, Kungsholmen, Östermalm, Gärdet/Hjorthagen, Södermalm, Hornstull), Red South (Liljeholmen/Gröndal, Aspudden/Midsommarkransen, Telefonplan/Hägerstensåsen, Fruängen/Västertorp), Red North (Danderyd/Mörby), Green West (Kristineberg/Fredhäll, Alvik/Traneberg, Abrahamsberg/Brommaplan, Blackeberg/Åkeshov), and Green South (Hammarby Sjöstad, Gullmarsplan/Johanneshov, Enskede/Sandsborg, Kärrtorp/Björkhagen, Farsta/Skarpnäck). Implement ray-casting `pointInPolygon` in `src/lib/geo.ts`. Add all 9 rental sites + 5 official citation sources in `src/data/resources.ts`.

- [ ] **Step 4: Run tests to verify they pass**
  Run: `npm test -- --run src/lib/__tests__/geo.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add src/data/neighborhoods.ts src/lib/geo.ts src/data/resources.ts src/lib/__tests__/geo.test.ts
  git commit -m "feat: add curated stockholm neighborhoods, safety citations, and rental directory"
  ```

---

### Task 4: POI Data Layer (Bundled Stockholm Fallback + Live Overpass Fetcher)

**Files:**
- Create: `src/data/fallbackPois.ts`, `src/lib/overpass.ts`
- Test: `src/lib/__tests__/overpass.test.ts`

**Interfaces:**
- Consumes: `LatLng`, `PoiCategory`, `PoiItem` from `src/types.ts`, `haversineKm` from `src/lib/commute.ts`
- Produces:
  - `POI_CATEGORY_META: Record<PoiCategory, { label: string; group: 'primary' | 'secondary'; color: string }>`
  - `FALLBACK_POIS: PoiItem[]`
  - `classifyOsmElement(tags: Record<string, string>): PoiCategory | null`
  - `fetchPoisWithFallback(categories: PoiCategory[], fetcher?: typeof fetch): Promise<{ pois: PoiItem[]; usedFallback: boolean }>`
  - `findNearestPoi(point: LatLng, pois: PoiItem[], category: PoiCategory): { poi: PoiItem; distanceKm: number } | null`
  - `buildOsmUrl(poi: PoiItem): string`, `buildGoogleMapsPlaceUrl(poi: PoiItem): string`

- [ ] **Step 1: Write failing tests in `src/lib/__tests__/overpass.test.ts`**
  ```ts
  test('classifyOsmElement separates ICA, Hemköp, Coop, and Other Grocers', () => {
    expect(classifyOsmElement({ shop: 'supermarket', name: 'ICA Kvantum Liljeholmen' })).toBe('ica');
    expect(classifyOsmElement({ shop: 'supermarket', name: 'Hemköp Hornstull' })).toBe('hemkop');
    expect(classifyOsmElement({ shop: 'supermarket', name: 'Stora Coop Bromma' })).toBe('coop');
    expect(classifyOsmElement({ shop: 'supermarket', name: 'Willys Hemma' })).toBe('other_grocer');
    expect(classifyOsmElement({ amenity: 'cinema', name: 'Filmstaden Sergel' })).toBe('cinema');
    expect(classifyOsmElement({ amenity: 'library', name: 'Stockholms stadsbibliotek' })).toBe('library');
    expect(classifyOsmElement({ shop: 'mall', name: 'Liljeholmstorget Galleria' })).toBe('mall');
  });

  test('fetchPoisWithFallback falls back cleanly on Overpass 429 or network error (Review Focus #4)', async () => {
    const failingFetch = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    const res = await fetchPoisWithFallback(['ica', 'gym', 'salon'], failingFetch as unknown as typeof fetch);
    expect(res.usedFallback).toBe(true);
    expect(res.pois.some((p) => p.category === 'ica')).toBe(true);
    expect(res.pois.some((p) => p.category === 'gym')).toBe(true);
    expect(res.pois.some((p) => p.category === 'salon')).toBe(true);
  });

  test('FALLBACK_POIS covers all 14 POI categories', () => {
    const categories = new Set(FALLBACK_POIS.map((p) => p.category));
    expect(categories.size).toBe(14);
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- --run src/lib/__tests__/overpass.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/data/fallbackPois.ts` and `src/lib/overpass.ts`**
  Populate real Stockholm locations across all 14 categories (`ica`, `hemkop`, `coop`, `gym`, `salon`, `park`, `school`, `pharmacy`, `clinic`, `other_grocer`, `pub_restaurant`, `cinema`, `library`, `mall`). Implement `fetchPoisWithFallback` with an in-memory per-category cache, 8-second `AbortController` timeout, and automatic merge/fallback to `FALLBACK_POIS`.

- [ ] **Step 4: Run tests to verify they pass**
  Run: `npm test -- --run src/lib/__tests__/overpass.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add src/data/fallbackPois.ts src/lib/overpass.ts src/lib/__tests__/overpass.test.ts
  git commit -m "feat: add 14-category stockholm poi loader with overpass cache and fallback"
  ```

---

### Task 5: Shortlist Storage, Listing URL Parser, Sample Homes & Safe Share Links

**Files:**
- Create: `src/data/sampleHomes.ts`, `src/lib/shortlist.ts`
- Test: `src/lib/__tests__/shortlist.test.ts`

**Interfaces:**
- Consumes: `SavedHome`, `SharePayload`, `OfficeLocation` from `src/types.ts`
- Produces:
  - `SAMPLE_HOMES: SavedHome[]`
  - `detectListingSource(url: string): string`
  - `loadShortlist(): SavedHome[]`, `saveShortlist(homes: SavedHome[]): void`
  - `encodeSharePayload(payload: SharePayload): string`, `decodeSharePayload(hash: string): SharePayload | null`
  - `mergeShortlists(existing: SavedHome[], incoming: SavedHome[]): { merged: SavedHome[]; addedCount: number }`
  - `parseShortlistJson(raw: string): SavedHome[] | null`
  - `geocodeStockholmAddress(query: string, fetcher?: typeof fetch): Promise<{ lat: number; lng: number; displayName: string } | null>`

- [ ] **Step 1: Write failing tests in `src/lib/__tests__/shortlist.test.ts`**
  ```ts
  test('detectListingSource identifies Swedish rental platforms', () => {
    expect(detectListingSource('https://qasa.se/p2/en/home/123')).toBe('Qasa');
    expect(detectListingSource('https://bostad.blocket.se/p2/en/home/456')).toBe('Blocket Bostad');
    expect(detectListingSource('https://www.samtrygg.se/RentalObject/NewShow/1')).toBe('Samtrygg');
    expect(detectListingSource('https://www.hemnet.se/bostad/1')).toBe('Hemnet');
    expect(detectListingSource('https://example.com/flat')).toBe('Other');
  });

  test('encodeSharePayload / decodeSharePayload round-trips homes, commute limit, and office', () => {
    const hash = encodeSharePayload({ homes: SAMPLE_HOMES, maxCommuteMinutes: 25 });
    const decoded = decodeSharePayload(`#share=${hash}`);
    expect(decoded?.homes).toHaveLength(SAMPLE_HOMES.length);
    expect(decoded?.maxCommuteMinutes).toBe(25);
  });

  test('corrupt share hash or invalid JSON returns null without throwing (Review Focus #5)', () => {
    expect(decodeSharePayload('#share=not_valid_compressed_data!!!')).toBeNull();
    expect(parseShortlistJson('{bad json')).toBeNull();
    expect(parseShortlistJson('{"not": "an array"}')).toBeNull();
  });

  test('mergeShortlists deduplicates matching URLs without overwriting existing notes (Review Focus #5)', () => {
    const existing = [{ ...SAMPLE_HOMES[0], notes: 'My custom note' }];
    const incoming = [{ ...SAMPLE_HOMES[0], notes: 'Shared note' }, SAMPLE_HOMES[1]];
    const { merged, addedCount } = mergeShortlists(existing, incoming);
    expect(merged).toHaveLength(2);
    expect(addedCount).toBe(1);
    expect(merged[0].notes).toBe('My custom note');
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- --run src/lib/__tests__/shortlist.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/data/sampleHomes.ts` and `src/lib/shortlist.ts`**
  Use `lz-string`'s `compressToEncodedURIComponent` / `decompressFromEncodedURIComponent` with runtime schema validation so invalid hashes return `null`. Restrict Nominatim geocoding to Stockholm's bounding box (`viewbox=17.75,59.48,18.30,59.20&bounded=1`).

- [ ] **Step 4: Run tests to verify they pass**
  Run: `npm test -- --run src/lib/__tests__/shortlist.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add src/data/sampleHomes.ts src/lib/shortlist.ts src/lib/__tests__/shortlist.test.ts
  git commit -m "feat: add shortlist storage, url detection, nominatim geocoder, and safe share links"
  ```

---

### Task 6: Interactive Stockholm Map & Layer Controls

**Files:**
- Create: `src/components/StockholmMap.tsx`, `src/components/LayerControls.tsx`
- Test: `src/components/__tests__/LayerControls.test.tsx`

**Interfaces:**
- Consumes: `METRO_STATIONS`, `RED_LINE_BRANCHES`, `GREEN_LINE_BRANCHES` (`src/data/metro.ts`), `computeCommute`, `computeStationCatchZones`, `buildGoogleMapsTransitUrl` (`src/lib/commute.ts`), `NEIGHBORHOODS`, `buildQasaAreaUrl`, `buildBlocketAreaUrl` (`src/data/neighborhoods.ts`), `POI_CATEGORY_META`, `buildOsmUrl`, `buildGoogleMapsPlaceUrl` (`src/lib/overpass.ts`)
- Produces:
  - `<StockholmMap theme office maxCommuteMinutes activeCategories pois showNeighborhoods homes selectedHomeId pickMode onMapPick onSelectHome onSelectNeighborhood />`
  - `<LayerControls maxCommuteMinutes onMaxCommuteChange activeCategories onToggleCategory showNeighborhoods onToggleNeighborhoods office onResetOffice onStartPickOffice poiStatus />`

- [ ] **Step 1: Write failing tests in `src/components/__tests__/LayerControls.test.tsx`**
  Test that Primary toggles render ICA, Hemköp, Coop, Gyms, and Salons; Secondary toggles render Parks, Schools, Pharmacies, Clinics, Other Grocers, Pubs & Restaurants, Cinemas, Libraries, and Malls; changing the commute slider calls `onMaxCommuteChange`; toggling a category calls `onToggleCategory`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- --run src/components/__tests__/LayerControls.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/components/LayerControls.tsx` and `src/components/StockholmMap.tsx`**
  Switch CartoDB Positron (Light) and Dark Matter (Dark) tile layers reactively on `theme`. Draw SL Red (`#D71D24`) and SL Green (`#179D4D`) polylines and clickable station markers with rich popups (commute breakdown, Google Maps link, Qasa/Blocket links). Draw subtle circular catch-zones for reachable stations, neighborhood polygons colored by safety tier, POI markers with OSM + Google Maps links, office marker, and saved home pins. Support click-on-map pin placement for both adding a home and setting a custom office.

- [ ] **Step 4: Run tests to verify they pass**
  Run: `npm test -- --run src/components/__tests__/LayerControls.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add src/components/StockholmMap.tsx src/components/LayerControls.tsx src/components/__tests__/LayerControls.test.tsx
  git commit -m "feat: build interactive leaflet stockholm map and layer controls"
  ```

---

### Task 7: Neighborhood Guide, Personal Shortlist & Side-by-Side Compare

**Files:**
- Create: `src/components/AreasPanel.tsx`, `src/components/ShortlistPanel.tsx`, `src/components/CompareModal.tsx`
- Test: `src/components/__tests__/ShortlistCompare.test.tsx`

**Interfaces:**
- Consumes: `NEIGHBORHOODS`, `findNeighborhoodForPoint`, `buildQasaAreaUrl`, `buildBlocketAreaUrl`, `computeCommute`, `buildGoogleMapsTransitUrl`, `findNearestPoi`, `detectListingSource`, `geocodeStockholmAddress`
- Produces:
  - `<AreasPanel office maxCommuteMinutes selectedNeighborhoodId onSelectNeighborhood />`
  - `<ShortlistPanel homes office maxCommuteMinutes pois selectedHomeId compareIds onAddHome onUpdateHome onDeleteHome onSelectHome onToggleCompare onOpenCompare onClearSamples onLoadSamples onShare onExportJson onImportJson onStartPickHome pickedCoords />`
  - `<CompareModal isOpen onClose homes office maxCommuteMinutes pois />`

- [ ] **Step 1: Write failing tests in `src/components/__tests__/ShortlistCompare.test.tsx`**
  Test pasting a Qasa URL auto-detects `"Qasa"`, adding a home with map coordinates calls `onAddHome`, selecting 2 homes enables the Compare button, and `<CompareModal>` renders rent (SEK & SEK/sqm), walk + train split, nearest ICA/gym/salon, and safety citations for each selected home.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- --run src/components/__tests__/ShortlistCompare.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `AreasPanel.tsx`, `ShortlistPanel.tsx`, and `CompareModal.tsx`**
  Use Framer Motion (`AnimatePresence`, `motion.div`) for smooth list/modal transitions. Display winter-walk warnings clearly, clickable citation links on every safety rating, and "No curated area guide" + official links when `findNeighborhoodForPoint` returns `null`.

- [ ] **Step 4: Run tests to verify they pass**
  Run: `npm test -- --run src/components/__tests__/ShortlistCompare.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add src/components/AreasPanel.tsx src/components/ShortlistPanel.tsx src/components/CompareModal.tsx src/components/__tests__/ShortlistCompare.test.tsx
  git commit -m "feat: add neighborhood guide, personal shortlist, and side-by-side compare modal"
  ```

---

### Task 8: App Shell, Rental Sites Directory, Share Banner, Guided Tour & README

**Files:**
- Create: `src/components/TopBar.tsx`, `src/components/ResourcesModal.tsx`, `src/components/ShareBanner.tsx`, `src/components/GuidedTour.tsx`, `README.md`
- Modify: `src/App.tsx`
- Test: `src/__tests__/App.test.tsx`

**Interfaces:**
- Consumes: All components from Tasks 6–7, `RENTAL_SITES` & `OFFICIAL_CITATIONS` (`src/data/resources.ts`), `SAMPLE_HOMES`, `loadShortlist`, `saveShortlist`, `decodeSharePayload`, `encodeSharePayload`, `mergeShortlists`
- Produces: Complete runnable application in `src/App.tsx` and public GitHub Pages documentation in `README.md`.

- [ ] **Step 1: Write failing tests in `src/__tests__/App.test.tsx`**
  Test that the app renders with Nordic Daylight theme by default, toggling Light/Dark updates `document.documentElement.dataset.theme`, clicking **Guided Tour** opens Step 1 and navigates through Step 6, clicking **Rental Sites & Sources** lists Qasa/Blocket/Samtrygg/Bostadsförmedlingen/HomeQ and official citations, and loading with a valid `#share=...` hash displays `<ShareBanner>` with Merge/Replace/Dismiss without overwriting existing homes.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npm test -- --run src/__tests__/App.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `TopBar.tsx`, `ResourcesModal.tsx`, `ShareBanner.tsx`, `GuidedTour.tsx`, `App.tsx`, and `README.md`**
  Wrap `App` in `<MotionConfig reducedMotion="user">`. Add responsive desktop split-pane (map + tabbed sidebar for Explore/Layers, Areas, Shortlist) and mobile bottom-bar switcher. Write a clear, plain-English `README.md` with features, data citations, local run commands, and GitHub Pages publishing steps.

- [ ] **Step 4: Run full test suite and production build**
  Run: `npm test -- --run` and `npm run build`
  Expected: All unit & component tests pass; `dist/` builds with zero TypeScript or bundler errors.

- [ ] **Step 5: Commit**
  ```bash
  git add src/ README.md
  git commit -m "feat: complete app shell, guided tour, rental directory, theme toggle, and readme"
  ```
