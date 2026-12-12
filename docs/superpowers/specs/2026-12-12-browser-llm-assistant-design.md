# Design: Browser LLM Assistant, Enriched Stockholm Data & iPad/Mac Layout

**Date:** 2026-12-12  
**Status:** Draft (Pending Builder Check & User Approval)  
**Target Devices:** Google Chrome on iPad Mini, iPad Pro, MacBook, and MacBook Air  
**Hosting:** 100% static GitHub Pages (`https://rajanaipro.github.io/stockholm-homes/`)

---

## 1. Intent & Why

Users exploring Stockholm suburbs want to ask natural, specific questions—such as *"What exits and shops does Hornstull station have?"*, *"Which gyms near Alvik are open early?"*, or *"What parks and annual events are in Vasastan?"*—and immediately see both a clear, trustworthy answer and the map/area cards update to match.

Because the app is a free, static GitHub Pages site with no backend server, all neighborhood intelligence and the optional AI assistant must run entirely in the user's browser while staying fast and crash-free on iPad Mini Chrome.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Rich client-side Stockholm knowledge base:** Store granular station details (entrances/exits, platform shelter, elevators, in-station amenities), POI details (opening hours and highlights), and deeper suburb info (parks, annual events, local culture) directly in the client app, plus parse live OpenStreetMap `opening_hours` tags when available.
- **Instant grounded answers (0 MB):** Users can ask questions immediately on first load using a fast client-side retrieval engine that returns cited facts—even before downloading any AI model.
- **Opt-in in-browser LLM:** Users choose when to download and cache a small local AI model in the browser for natural-language summaries of the retrieved facts.
- **Dynamic map & area card sync:** Asking a question automatically updates the map (focuses matching suburb contours, flies to the station/suburb, turns on relevant POI categories) and updates/scrolls the matching Area card.
- **Slideable right-hand Assistant panel:** Docked to the right of the map with a drag handle on MacBook and iPad Pro landscape, and a smooth slide-over drawer on iPad Mini portrait (`744px`).
- **iPad & Mac Chrome polish:** Comfortable touch targets (`>= 44px`), clean layout at `744px` (iPad Mini portrait), `1024px–1366px` (iPad Pro), and `1280px–1728px` (MacBook Air/Pro).

### Non-Goals
- No backend server, no paid cloud LLM APIs, and no user accounts.
- No live real-time SL train departure boards or live business-hours scraping outside free OSM/Overpass tags.
- No bundling of 200+ MB model weights inside the GitHub Pages repository (weights download on demand from Hugging Face CDN and cache in browser storage).

### Anti-Goals (Failure Modes to Prevent)
- **Hallucinated exits or opening hours:** A tiny browser LLM must never invent station exits, train times, or shop hours. If a fact is not in the local dataset, the assistant must say so and show an official SL or Google Maps link.
- **iPad Mini tab crashes:** Never auto-load a 1B+ parameter model or run heavy inference on the main UI thread.
- **Squished map:** Never show both the Rental Sites right panel and the Assistant right panel at the same time; opening one cleanly closes the other.

---

## 3. Target Device Constraints

- **Chrome on iPad Mini & iPad Pro (iPadOS)** uses Apple's WebKit engine, not desktop Blink/V8. Per-tab RAM is tightly capped (~1–1.5 GB on iPad Mini, ~2–3 GB on iPad Pro), and WebGPU support varies by iPadOS version.
- **Chrome on MacBook & MacBook Air (macOS)** supports WebGPU with higher memory headroom.
- **Static hosting:** Must build with `vite build` to `dist/` with no custom server headers required (no mandatory `SharedArrayBuffer` / COOP+COEP headers, since GitHub Pages does not allow custom HTTP response headers; `Transformers.js` single-threaded WASM and WebGPU both work without COOP/COEP).

---

## 4. Approaches Considered

| Approach | How It Works | Trade-offs | Verdict |
|---|---|---|---|
| **1. Hybrid Local Retrieval + Opt-In `Transformers.js` v3 LLM** | Fast deterministic local search + map/area action engine works instantly (0 MB). User taps one button to download a device-matched quantized ONNX model in a Web Worker (`SmolLM2-360M-Instruct` ~200 MB auto-picked on iPad; `Qwen2.5-0.5B-Instruct` ~380 MB auto-picked on Mac with WebGPU) with safe WASM CPU fallback, plus a Delete Local Model option. | Works reliably on all 4 devices including iPad Mini; instant before download; zero model-picker clutter; zero hallucinated map actions. Small models give concise answers. | **Selected** |
| **2. `WebLLM` (WebGPU-only, 0.5B–1.5B)** | MLC WebGPU runtime with fast Mac token speeds. | No WASM CPU fallback; fails or crashes tabs on iPad Mini Chrome when WebGPU or RAM is constrained. | Rejected |
| **3. Pure Local Smart Search (No LLM)** | Fuzzy search + fixed answer templates only. | 0 MB download and zero crash risk, but does not fulfill the user's request for an in-browser LLM. | Rejected |

---

## 5. System Architecture

```
User Question (Slideable Right Panel)
        │
        ▼
┌──────────────────────────────────────────────────────────┐
│ 1. Deterministic Local Retriever & Action Engine         │
│    (src/lib/assistantRetriever.ts — runs on client, 0ms) │
│    - Detects suburbs, stations, POI types, & topics      │
│    - Pulls exact facts from enriched local datasets +    │
│      live commute math + live weather + fetched OSM POIs │
│    - Emits structured UI actions + grounded fact cards   │
└──────────────────┬───────────────────────┬───────────────┘
                   │                       │
     Immediate UI Sync              If Local AI is Enabled
                   │                       │
                   ▼                       ▼
┌────────────────────────────┐  ┌──────────────────────────────────┐
│ 2. Dynamic Map & Area Sync │  │ 3. Browser LLM Web Worker        │
│    - Focus suburb(s)       │  │    (src/workers/llmWorker.ts)    │
│    - Fly to station/area   │  │    - @huggingface/transformers   │
│    - Enable POI layers     │  │    - Opt-in download + Cache API │
│    - Scroll/highlight card │  │    - WebGPU -> WASM fallback     │
│    - Show Undo chip        │  │    - Summarizes ONLY retrieved   │
└────────────────────────────┘  │      facts (streaming tokens)    │
                                └──────────────────────────────────┘
```

---

## 6. Enriched Client-Side Datasets

### 6.1 Enriched Metro Station Details (`src/data/stationDetails.ts`)
Keyed by `MetroStation['id']`:
- **Full curated details (Design Call):** Cover all **48 stations** that serve our 32 suburbs plus central interchanges (`T-Centralen`, `Gamla stan`, `Slussen`, `Fridhemsplan`, `Gullmarsplan`, etc.) with verified:
  - `platformType`: `'underground' | 'open-air' | 'covered-surface' | 'mixed'`
  - `entrances`: string[] (e.g., `["Hornstulls torg (main mall exit)", "Bergsunds strand / Långholmsgatan"]`)
  - `accessibility`: string (e.g., `"Elevators and escalators at both exits; step-free platform access."`)
  - `amenities`: string[] (e.g., `["Pressbyrån", "Hornstull Galleria direct access", "SL ticket gate", "Bike racks"]`)
  - `transfers`: string[] (e.g., `["Buses 4, 54, 66, 77"]`)
  - `artOrHighlight`: string (notable Stockholm Tunnelbana art or architectural detail)
- **Outer Red/Green stations beyond the 32 suburbs:** Fall back gracefully to station line/branch/commute facts + an official SL station link (never invented exits).

### 6.2 Enriched POI Details (`src/data/fallbackPois.ts` & `src/lib/overpass.ts`)
Extend `PoiItem` in `src/types.ts` with optional fields (Design Call — keeps answers helpful without faking live hours):
- `openingHours?: string` — populated from **live Overpass `tags.opening_hours`** whenever OSM has it.
- `typicalHours?: string` — clearly labeled typical hours on curated POIs (e.g., `"Typical: Daily 07:00–22:00 (verify on site)"` for ICA/Hemköp/Coop, `"Typical: 24/7 member access"` for Fitness24Seven, `"Typical: 06:00–22:00"` for SATS/Nordic Wellness). The assistant always labels typical hours as typical and prefers live OSM `opening_hours` when present.
- `highlights?: string` (short practical note, e.g., `"Large full-service supermarket inside Liljeholmstorget Galleria"`).
- `address?: string` (parsed from OSM `addr:street` + `addr:housenumber` or curated).

### 6.3 Enriched Suburb Details (`src/data/neighborhoods.ts`)
Add optional structured fields on `Neighborhood` (or a companion `src/data/neighborhoodExtras.ts` merged at runtime to keep `neighborhoods.ts` readable):
- `parksAndNature`: string[] (named parks, trails, swimming spots)
- `annualEvents`: string[] (named recurring events/seasons in that suburb)
- `localTips`: string[] (practical local advice for newcomers/visitors)

All existing fields (`vibe`, `entertainmentAndDining`, `cultureAndHistory`, `shopping`, `weatherCommute`, `safetyNote`, `rentRangeSek`, `servingStations`) are also indexed by the retriever.

---

## 7. Deterministic Retriever & Dynamic Map/Area Sync

When a user submits a question (or taps a quick-ask chip):
1. **Entity & Intent Matching:**
   - Normalize text (case-insensitive, Swedish diacritics folded so `sodermalm` matches `Södermalm`, `hagersten` matches `Hägerstensåsen`, `hornsbergs` matches `Kristineberg`).
   - Match mentioned **suburbs** (1 or more), **metro stations** (1 or more), **POI categories** (groceries/ICA/Hemköp/Coop, gyms, salons, cafes/restaurants, parks, museums, libraries, malls, trains/trams/buses), and **topics** (station exits, platform shelter, amenities, commute time, weather, safety, rent, opening hours, culture/events).
   - If the user asks a follow-up without naming a place (e.g., *"What about gyms there?"* or *"Does it have an elevator?"*), inherit the last focused suburb/station from conversation context or currently selected map area.
2. **Dynamic UI Actions (`AssistantAction`):**
   - `focusNeighborhoodIds?: string[]` — updates `selectedNeighborhoodIds` (focuses those suburb contours on the map and switches/scrolls the left panel's **Areas** tab to the first matched suburb card when appropriate).
   - `flyTo?: { lat: number; lng: number; zoom?: number }` — pans/zooms the map to the matched station or suburb.
   - `enablePoiCategories?: PoiCategory[]` — turns on any requested POI layer(s) (e.g. `gym`, `park`, `ica`, `museum_historic`) so the user sees them immediately on the map.
   - **Action Feedback & Undo:** Each assistant reply displays small pills showing what changed (e.g., `Map: Hornstull · Layer: Gyms`) plus a one-tap **Undo view** button to restore the previous map selection.
3. **Grounded Answer Output:**
   - **Instant Mode (Default, before LLM download):** Renders a clean, structured, cited answer built directly from the retrieved facts (station exits, platform, amenities, POI hours, parks/events, live commute time to T-Centralen, and official SL/Google Maps links).
   - **Local AI Mode (When user enables & downloads model):** Streams a concise natural-language reply from the Web Worker grounded strictly in the retrieved context block, with the structured fact cards collapsed/expandable underneath for verification.

---

## 8. Opt-In Browser LLM Design

- **Library:** `@huggingface/transformers` (v3), loaded dynamically inside a dedicated Vite Web Worker (`src/workers/llmWorker.ts`) so the main bundle stays fast and the UI never freezes.
- **Automatic Device-Based Model Selection (Single Option — No Picker):**
  - The app automatically selects one model based on the user's device and browser capabilities (no model dropdown or choice shown to the user):
    - **iPad Mini / iPad Pro (iPadOS / touch tablets / no WebGPU):** `onnx-community/SmolLM2-360M-Instruct` (`dtype: 'q4'`, ~200 MB).
    - **MacBook / MacBook Air (macOS desktop with WebGPU):** `onnx-community/Qwen2.5-0.5B-Instruct` (`dtype: 'q4'`, ~380 MB).
- **Device Backend Strategy:**
  - Detect `navigator.gpu` inside the worker. Try `device: 'webgpu'` first; if unavailable or initialization fails (common on older iPadOS WebKit), automatically fall back to `device: 'wasm'` (single-threaded, no COOP/COEP required).
  - Show the active runtime badge (`WebGPU` or `CPU / WASM`) and a clear download progress bar (`%` + MB downloaded).
- **Enabled / Disabled State, First-Time Consent & Delete Option:**
  - Opening the Assistant panel NEVER downloads weights automatically.
  - When no model is downloaded, the Assistant header shows **`Local AI: Disabled`** with one device-matched **`Download Local AI (~200 MB)`** (iPad) or **`Download Local AI (~380 MB)`** (Mac) button.
  - Once downloaded and cached in the browser, the state switches to **`Local AI: Enabled (WebGPU / WASM)`** with an On/Off toggle and a **`Delete Local Model`** button that terminates the worker, clears the cached model from browser storage, and resets the state to **`Disabled`**.
- **Failure & Memory Safety:**
  - Enforce `max_new_tokens: 180` and a strict compact prompt (< 1,200 tokens) to keep KV-cache memory tiny on iPad Mini.
  - If the worker errors or terminates (e.g. WebKit memory pressure), automatically fall back to Instant Mode and show a calm non-blocking notice—never crash the page.

---

## 9. Slideable Right-Hand Assistant Panel & iPad/Mac Layout

### Desktop / MacBook / iPad Pro Landscape (`>= 1024px`)
```
┌─────────────────────────────────────────────────────────────────────────┐
│ TopBar: Logo | [Ask AI] | [Rental Sites] | Guided Tour | Theme          │
├──────────────────┬─┬───────────────────────────────┬─┬──────────────────┤
│ Left Sidebar     │⋮│ Interactive Stockholm Map     │⋮│ Assistant Panel  │
│ (Explore/Areas/  │ │ (Suburb contours, T-bana,     │ │ (Slideable right │
│  Shortlist)      │ │  POIs, dynamic focus)         │ │  drawer, 300–    │
│                  │ │                               │ │  520px, drag     │
│                  │ │                               │ │  handle resize)  │
└──────────────────┴─┴───────────────────────────────┴─┴──────────────────┘
```
- **TopBar stays uncluttered (Design Call):** Add only the `[Ask AI]` toggle button to `TopBar.tsx` (no duplicate global search bar in `TopBar`; area search stays inside `AreasPanel.tsx`) so the header fits comfortably on `744px` iPad Mini screens.
- **Mutual exclusion on the right:** Opening **Ask AI** closes **Rental Sites & Sources** (and vice versa) so the map always keeps generous screen width.
- **Drag-handle resize:** Matches the existing vertical drag handle pattern (`300px–520px`, persisted in `localStorage`).

### iPad Portrait (`744px–1023px`) & Compact Viewports (Design Call)
- **Left sidebar keeps existing `md:` (`768px`) behavior:** Below `768px` (including iPad Mini portrait at `744px`), users toggle between the Left Panel and the Map with the bottom switcher. From `768px` up (iPad Pro portrait `834px` and landscape), the left sidebar stays docked.
- **Right-hand panels slide over below `1024px` (`lg:`):** Both **Ask AI** and **Rental Sites & Sources** dock side-by-side at `>= 1024px` (MacBook, MacBook Air, iPad Pro landscape, iPad Mini landscape) and open as a smooth slide-over drawer (`w-[min(92vw,400px)]`) from the right below `1024px` so the map is never squeezed between two sidebars on portrait iPads.
- **Touch ergonomics:** Minimum `44px` tap height on primary buttons, quick-ask suggestion chips, and drawer close handles.

---

## 10. What Is Left to the Builder

- Exact Vite worker bundling configuration (`worker: { format: 'es' }`) and lazy-import chunk splitting so `@huggingface/transformers` does not slow down initial page load.
- Exact prompt template tuning and token-streaming throttle interval.
- Exact scroll-into-view highlight animation on the matched Area card in `AreasPanel.tsx`.
- Unit tests for the retriever, entity/diacritic matching, action generation, enriched data completeness, and Assistant UI fallback behavior (mocking the Web Worker in Vitest).
