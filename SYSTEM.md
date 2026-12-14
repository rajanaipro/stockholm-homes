# Stockholm Explorer — System Architecture

## Stack & Runtime

| Layer | Technology |
| --- | --- |
| **UI & Build** | React 19, TypeScript 5.7, Vite 6, Tailwind CSS 4, Framer Motion, Lucide Icons |
| **Mapping** | Leaflet + React-Leaflet on OpenStreetMap tiles (`tile.openstreetmap.org`); isolated `3d.html` entry uses MapLibre GL JS + Three.js (`three`) |
| **Local AI** | Chrome Built-in Gemini Nano (`LanguageModel`), fallback to Web Worker Hugging Face Transformers (`@huggingface/transformers`), fallback to deterministic retriever / regex |
| **Storage** | IndexedDB (`stockholm_explorer_data_v1`, 60-day TTL) + `localStorage` (`stockholm_homes_shortlist_v1`) |
| **Testing & Hosting** | Vitest + Testing Library (`20` test files, `109` tests), GitHub Pages via `.github/workflows/deploy.yml` |

## Canonical Data Models (`src/types.ts`)

- **`Neighborhood` (`91` entries):** `id`, `name`, `municipality`, `corridor`, `center`, `polygon`, `safetyTier`, `weatherCommute`, `rentRangeSek`, `servingStations`, `citations`.
- **`MetroStation` (`140` entries):** SL Red, Green, Blue, and Commuter Rail graph (`src/data/metro.ts`) + `stationDetails.ts`.
- **`PoiItem` (`26` categories):**
  - Groceries: `ica`, `hemkop`, `coop`, `other_grocer`
  - Daily life & stays: `gym`, `salon`, `park`, `mall`, `pub_restaurant`, `cinema`, `library`, `museum_historic`, `hotel`
  - Civic & emergency: `school`, `university`, `office_complex`, `pharmacy`, `clinic`, `police_station`, `fire_station`, `hospital`
  - Transit: `train_station`, `tram_stop`, `bus_stop`, `airport`, `ferry`
- **`SavedHome`:**
  - Identity: `id`, `title`, `customName`, `url`, `sourceSite`, `listingMode` (`rent` | `buy`)
  - Location: `address`, `lat`, `lng`, `locationSource` (`pin` | `url-coords` | `geocoded` | `transit-station` | `suburb-center` | `none`), `suburbId`, `municipality`, `safetyTier`, `closestTransitName`, `closestTransitLat`, `closestTransitLng`
  - Financials & Specs: `rentSek`, `askingPriceSek`, `operatingCostSek`, `sizeSqm`, `rooms`, `floor`, `hasElevator`, `hasBalcony`, `hasParking`, `parkingDetails`, `furnished`, `energyClass`, `petsAllowed`, `propertyType` (`Apartment` | `Townhouse` | `House` | `Room`), `contractType` (`First-hand` | `Second-hand` | `Owned` | `Unknown`), `moveInDate`, `leaseDuration`
  - Tracking: `status` (`New` | `Applied` | `Viewing` | `Favorite` | `Passed` | `Not available`), `notes`, `extractionSource`, `isSample`, `createdAt`, `updatedAt`.

## Core Pipelines

### 1. Smart Listing Extraction (`src/lib/listingExtractor.ts`)
- Fetches public listing markdown via keyless `https://r.jina.ai/<url>` (8s timeout, 20 RPM anonymous free tier; zero client API keys).
- **Anti-Bot & Dead-Link Guards:**
  - Detects `403`/`429` and anti-bot checkpoints (`pageFetchBlocked: true`) without bypassing them.
  - Detects `404`/`410` and Swedish/English removed-listing phrases (`pageNotFound: true`), discarding error/similar-homes text so stale suggestions are never parsed.
- **3-Tier Bilingual Extraction (AI runs only when real page text `>= 80` chars):**
  1. Silent Chrome Gemini Nano probe/load (7s timeout)
  2. Cached local Hugging Face model in Web Worker (10s timeout, only if already downloaded)
  3. Bilingual Swedish/English regex + URL slug/query parser (`parseNumber()` handles spaces, `\u00A0`, `\u202F`, commas, and excludes service fees/years; rental platforms stay `listingMode: 'rent'` even for `Bostadsrätt` sublets)
- **Location & Transit Link Cascade:**
  1. **1st preference:** Exact pin (`pin`, `url-coords`, or `geocoded`) — used as the Google Maps transit origin by `resolveTransitLinkOrigin()`.
  2. **2nd preference:** Closest SL station parsed from URL (`transit-station`) — used as the transit origin when no exact pin exists.
  3. **3rd fallback:** Suburb center (`suburb-center`).
- **Amenity Distance Lineage:** `ICA`, `Gym`, and `Salon` distances on shortlist cards are straight-line (`haversineKm`) distances from the saved `(lat, lng)` to cached OpenStreetMap POIs (via `findNearestPoi()`), not from Google Maps or the rental site.

### 2. Commute, Driving & 4-Season Weather (`commute.ts`, `driving.ts`, `weather.ts`)
- **Transit:** Shortest-path metro/commuter graph (`computeCommute`) + `4.5 km/h` walk pace (`1.25` detour) + per-interchange wait times + transit mode labels per leg (matching the top-right `~X min to/from T-Centralen` summary).
- **Weather Buffers:** Live Open-Meteo feed applies doubled severity walk buffers, mode-specific transit delays, and interchange wait extras (`computeCommuteWeatherDelay`).
- **Driving:** OSRM road table cached in IndexedDB (`fetchOsrmStockholmDriving`) with Haversine (`1.32` road detour) fallback and weather delays (`computeDrivingWeatherDelay`).
- **4-Season Tips:** `getSeasonalCommuteTip()` maps live temperature to `winter`, `spring`, `summer`, or `autumn` and combines it with station shelter type (`Underground`, `Open-Air`, `Mixed`).

### 3. Caching & Build-Time Sample Refresh
- `src/lib/dataCache.ts`: IndexedDB (`stockholm_explorer_data_v1`) caches all 26 POI categories, weather, OSRM road routing, safety snapshots, and legend knowledge for 60 days, with live ETA tracking in `AssistantPanel.tsx`.
- `src/lib/shortlist.ts`: `loadShortlist()` auto-upgrades stale `isSample: true` cards in `localStorage` to the 3 real samples while keeping user-added homes and empty shortlists untouched.
- `scripts/refresh-sample-homes.mjs`: Runs during `npm run build` (`node scripts/refresh-sample-homes.mjs && tsc -b && vite build`) to refresh the 3 real samples (**Samtrygg**, **Qasa**, **Residensportalen**) into `src/data/sampleHomes.ts` with verified fallbacks if offline or anti-bot blocked.

### 4. Ask AI Retrieval (`src/lib/assistantRetriever.ts`)
- Deterministic retriever searches suburbs, stations, cached POIs, cached OSRM driving times, safety/transit legends, and shortlisted homes.
- Emits grounded `facts`, `llmContext`, and map `actions` (`focusNeighborhoodIds`, `focusHomeIds`, `enablePoiCategories`, `flyTo`) with `Undo` support.

### 5. 3D Suburb Flyby (`3d.html`, `src/explorer3d/`)
- **Multi-Page Isolation:** `vite.config.ts` keeps `3d.html` separate from `index.html` (`0 KB` of 3D code in the main app).
- **Pre-Built Suburb Bundles (`public/3d/<id>.json`, `88` suburbs in `src/data/flybyManifest.ts`):** Built by `scripts/generate-all-3d-suburbs.mjs` and enriched by `scripts/enrich-3d-flyby-pois.mjs` (`npm run build:3d-pois`) with `featuredPois` covering 7 slots (`grocery`, `gym`, `salon`, `train_station`, `park`, `museum`, `culture`, falling back to `FALLBACK_POIS` / `METRO_STATIONS` or nearest within `8 km`).
- **Tour Weaving & Proximity Markers:** `buildFlybyStopsWithPois()` interleaves all active `featuredPois` plus up to `4` user-selected **Layers** POIs in geographic order, while `.poi-3d-badge` markers scale and fade smoothly by camera distance (`computePoiProximityStyle`).

## Security, Privacy & Verification Gates

- **Sanitization:** `sanitizeHttpUrl()` blocks `javascript:`/`data:` URLs; `buildShortlistPrintHtml()` and map `divIcon` labels HTML-escape all user-entered text.
- **No Secrets in Client:** All external services (OSM Overpass, Open-Meteo, OSRM, Nominatim, `r.jina.ai`) are public and keyless.
- **Pre-Deploy Gate:** Always run a security scan (secrets, PII, dependency vulnerabilities), `npm test -- --run`, and `npm run build` before pushing to GitHub or deploying to GitHub Pages.
