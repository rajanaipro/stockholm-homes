# Stockholm Explorer — Product Guide

> *"Stockholm explorer for residents, expats and visitors. This app is based on open data sources."*

Stockholm Explorer is a bilingual (`EN` / `SV`) web app for exploring all **91 Stockholm suburbs** and managing a personal home shortlist. It runs 100% in the browser with zero user accounts, zero backend servers, and zero API keys.

## Users & Core Jobs

| User | Primary Goal |
| --- | --- |
| **Expats & Relocators** | Compare suburbs by transit time, driving distance, rent range, perceived safety, and winter comfort. |
| **Active Renters / Buyers** | Import real listings from **Samtrygg**, **Qasa**, and **Residensportalen**, track notes and status, compare homes side by side, and export to Google Sheets or PDF. |
| **Residents & Visitors** | Explore nearby transit, groceries, parks, hotels, hospitals, police stations, fire stations, culture, and live weather tips. |

## Core Features

### 1. Suburbs & Neighbor Compass (91 Suburbs)
- **Single Unified Suburbs View:** Combines the map, filter bar, suburb cards, and Neighbor Compass (with **Property Settings** and the bottom safety/transit legend).
- **Bidirectional AND Filters with Faceted Cross-Highlighting:**
  - Filter by **Transit** lines, **Time to T-Centralen**, **By car** distance/time, **No. of Interchanges**, **Municipality**, **Perceived Safety**, and **Nearby POIs**.
  - Selecting one top filter automatically cross-highlights matching options in the other filters.
  - Selecting suburb cards highlights matching top filters; clearing suburbs clears all filters.
  - **Property Settings** (with an `i` tooltip noting *"for rental sites only"*) sets rent filters used when opening rental portals.
- **Rich Suburb Cards:** Show municipality, rent range on its own line (`SEK/mo`), weather-adjusted transit time (with **`to T-Centralen`** Google Maps link and interchange modes), car distance/time (with **`By car:`** Google Maps link), 4-season commute tip, and expandable **Rentals** (Qasa, Samtrygg, Residensportalen), **Social** (Instagram, YouTube), and **Sources** links.

### 2. Smart Shortlist Importer & Compare
- **URL-Only Smart Importer:** Paste a listing URL from **Samtrygg**, **Qasa**, or **Residensportalen**. The URL placeholder names these 3 supported sites in both English and Swedish.
- **Read-Only Preview + Edit Details:** Displays extracted specs (rent/asking price, size, rooms, floor, elevator, balcony, parking, furnishing, move-in date, closest transit, and perceived safety badge) with an **Edit details** toggle.
- **Always-Editable Name, Status & Notes:** Give any home a custom **Home name (map label)** and **Notes**, with an explicit **Save** button (`Spara` in Swedish) on each saved card.
- **Retry & Refresh + Dead-Link Handling:**
  - Click **Retry** if extraction hits a temporary error, or **Refresh** on a saved card to re-check the URL.
  - If a listing link is removed or returns `404`/`410`, all saved fields stay intact and status switches to **`Not available`** (`Ej tillgänglig`).
- **Unified Map + Compare Checkbox:** Checking a listing shows it on the map and selects it for side-by-side **Compare**; unchecking hides it from the map.
- **Suburb Card Link:** Each shortlist card replaces external safety/portal citation clutter with a direct **View &lt;Suburb&gt; suburb card** button.
- **Exports & Sharing:** Export via **Google Sheets (CSV + TSV clipboard)**, **PDF Download**, **JSON Backup**, or a compressed `#share=` link.

### 3. Ask AI (`Local AI and Data`)
- Searches cached suburb, station, 26-category POI, OSRM driving, weather, safety-legend, and **shortlisted-home** data in English and Swedish.
- Cross-references shortlisted homes against cached nearby POIs, commutes, safety, and your saved notes.
- Syncs matched suburbs or shortlisted homes directly onto the map (and updates top filters), with one-click **Undo**.
- Displays live ETA progress when downloading local AI models or refreshing cached map data.

### 4. 3D Suburb Flyby (`3d.html`)
- **88 Built Suburbs:** Each supported suburb card includes a **3D Flyby** link opening a standalone interactive 3D tour (`3d.html`).
- **7 Local Highlights per Area:** Every built flyby visits one local **grocery store**, **gym**, **salon**, **train station**, **park**, **museum**, and **culture** spot alongside the suburb's base viewpoints, with a **Tour Highlights (7)** switch in **Layers**.
- **Single-Run Guided Camera & Free Explore:** Plays smoothly at building height (`0.5×`–`2×`), pauses automatically when **Layers** opens, stops cleanly after one run (`Tour complete`), and supports keyboard/button movement (`WASD` / Arrows / `Q` & `E`), **Satellite** / **Nordic Map**, **4 seasons**, and **Google Earth 3D** / **Street View** links.

### 5. Bilingual EN/SV & 9-Step Guided Tour
- Full English and Swedish UI, suburb guides, safety labels, 4-season tips, and exports.
- Interactive 9-step Guided Tour written in plain, jargon-free language (including **3D Suburb Flyby**).

## Trust, DEI & Open-Data Principles

- **Verified Open Sources:** SL, Stockholms stad (`Trygghetsmätningen`), Polisen, Brå, OpenStreetMap (Overpass), Open-Meteo, and OSRM.
- **DEI-Friendly Perceived Safety Tiers:**
  - **Consistently Calm** (`high`): Areas without vulnerable-area listing where survey and reported crime data show low disorder.
  - **Active Urban & Transit** (`above-average`): Busy central hubs where higher reported incidents reflect foot traffic rather than neighborhood instability.
  - **Mixed / Context-Dependent** (`mixed`): Areas with localized safety challenges or listed zones where conditions vary by block and time of day.
- **Honest Fallbacks:** Never invent or guess listing fields when a site blocks automated reading or returns no data; degrade cleanly to manual entry.

## Non-Goals

- No user accounts, cloud storage, or backend servers.
- No bypassing CAPTCHAs, logins, or anti-bot checkpoints.
- No paid or key-gated APIs embedded in client-side code.
