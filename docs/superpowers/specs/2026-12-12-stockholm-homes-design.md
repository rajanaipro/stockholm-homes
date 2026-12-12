# Stockholm Homes Explorer — Design Document

**Date:** 2026-12-12  
**Status:** Approved

---

## 1. Intent and Why

Moving to Stockholm means choosing a home in a city you do not yet know well. Rental listings are spread across many sites, and listing pages rarely show how a home fits daily life: how long the commute takes in winter, whether it sits on the right metro line, if an ICA grocery store, gym, and salon are close by, or how safe the area feels.

This app gives newcomers moving to Stockholm one interactive map to explore neighborhoods, check 30-minute commutes, save rental links found anywhere, and compare top homes side by side. It is also built to publish cleanly to GitHub Pages so anyone moving to Stockholm can open and use it for free.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Show Stockholm's **Red (T13, T14)** and **Green (T17, T18, T19)** metro (*Tunnelbana*) lines and stations on an interactive map.
- Anchor commute calculations on **Centralen (T-Centralen, Centralplan 15, 111 20 Stockholm)**, with a clear **30-minute commute target** (adjustable).
- Split commute estimates into **walk time + train time** so users can spot long winter walks.
- Show toggleable map layers for **ICA**, **Hemköp**, and **Coop** grocery stores, **gyms**, and **salons**, plus optional lifestyle & essentials layers (**parks/waterfronts**, **schools/preschools**, **pharmacies**, **clinics**, **other grocers** like Willys, Lidl, and City Gross, **pubs & restaurants**, **cinemas**, **libraries**, and **malls**).
- Show **neighborhood guides** with official-source **safety ratings**, area vibe, and typical monthly rent ranges (SEK), always with **clickable citation links**.
- Let users **save rental listings** pasted from any external site (Qasa, Blocket Bostad, Samtrygg, etc.), add notes/status, **compare homes side by side**, and **share/export** their shortlist.
- Provide a **Stockholm Rental Sites & Resources directory** with direct links to all major rental platforms and official city/transit sources.
- Include a **Guided Tour button** that walks new visitors through the map, commute filter, layers, neighborhood guides, and shortlist step by step, plus smooth UI animations powered by **Framer Motion**.
- Publish as a **100% static web app on GitHub Pages** with zero paid API keys or backend servers.

### Non-Goals (v1)
- Scraping or auto-importing live rental listings from Qasa, Blocket, or other rental sites.
- User accounts, login screens, or real-time multi-device cloud database sync.
- Bus, commuter rail (*Pendeltåg*), or Blue metro line routing as primary map layers (users can verify multimodal routes via one-click Google Maps and SL links).

### Anti-Goals (What Would Make This Fail)
- **Fake or uncited safety scores:** Every safety rating must state its source and link to official public data (Stockholm City *Trygghetsmätningen* and Swedish Police *utsatta områden*). Never invent street-level crime numbers.
- **Empty or broken map on load:** If a public API (like OpenStreetMap Overpass) is slow or rate-limited, the map must still work smoothly using bundled Stockholm fallback data.
- **API-key or billing barriers:** Anyone opening the GitHub Pages link must be able to use every feature right away without creating accounts or entering keys.

---

## 3. Constraints

- **Hosting:** Must build to static files (`dist/`) and deploy to GitHub Pages via GitHub Actions, using a relative base path so it works at `https://<user>.github.io/<repo>/`.
- **Cost:** $0 to run and host. Uses OpenStreetMap tiles, OpenStreetMap Overpass/Nominatim APIs (with polite rate limiting and bundled fallbacks), and browser `localStorage`.
- **Privacy:** Saved homes and notes stay in the user's browser unless the user explicitly clicks Share (URL link) or Export (JSON file).
- **Citations:** Every data claim (safety ratings, rent ranges, transit times, map places) must include a visible, clickable link to its source or external reference.

---

## 4. Approaches Considered

### Approach 1: Free OpenStreetMap Static Web App (Selected)
- **How it works:** React + TypeScript + Vite static app with Leaflet and OpenStreetMap. Bundles Stockholm Red/Green metro lines, SL station-to-T-Centralen travel times, curated neighborhood safety/rent guides (with source links), and fallback POI data. Queries OpenStreetMap Overpass for live ICA stores, gyms, salons, and other essentials. Stores saved homes in `localStorage` with JSON export/import and URL-hash sharing. Adds one-click "Verify live route in Google Maps" links on every home and station.
- **Trade-offs:** Free, zero API keys, works on GitHub Pages out of the box. Commute times use SL metro timetables plus walking estimates rather than live bus/traffic routing, and OSM can occasionally miss a brand-new salon.

### Approach 2: Google Maps Web App
- **How it works:** Same UI powered by Google Maps JS, Places API, and Directions/Transit API.
- **Trade-offs:** Exact live multimodal transit and freshest business listings, but requires a Google Cloud billing account and API key, making public GitHub Pages hosting risky due to usage charges.

### Approach 3: OpenStreetMap App + Live Cloud Sync Backend
- **How it works:** Same map as Approach 1, backed by a hosted database (e.g., Supabase) for real-time shared shortlists across devices.
- **Trade-offs:** Better for simultaneous multi-device editing, but adds backend setup, hosting limits, and breaks the pure static GitHub Pages goal.

**Why Approach 1 was selected:** The user chose Approach 1 specifically so the entire app can be published to GitHub / GitHub Pages for anyone to use with zero setup or cost.

---

## 5. Core Features and Behavior

### 5.1 Interactive Map & Commute Explorer
- **Office Marker & Routing Graph:** Fixed default pin at **Centralen (T-Centralen, Centralplan 15, 111 20 Stockholm)** (`59.331, 18.0593`). Users on GitHub Pages can also set a custom Stockholm workplace pin. Commute times use a lightweight Red + Green line station-to-station graph (adjacent station ride times from SL timetables + a 3-minute transfer penalty at interchange stations like T-Centralen, Slussen, and Gamla Stan), plus a direct-walk check when walking straight to the destination is faster than taking the metro.
- **Metro Lines:**
  - **Red Line (T13, T14):** Full station list and polylines (Ropsten / Mörby centrum ↔ T-Centralen ↔ Fruängen / Norsborg).
  - **Green Line (T17, T18, T19):** Full station list and polylines (Åkeshov / Alvik / Hässelby strand ↔ T-Centralen ↔ Skarpnäck / Farsta strand / Hagsätra).
  - Clicking any station opens a popup showing: line badge(s), ride time to the office station, total time to the office, whether it fits the commute limit, a Google Maps transit link, and quick Qasa/Blocket search links for that area.
- **30-Minute Commute Filter:**
  - Default max commute: **30 minutes** (user-adjustable slider from 15 to 45 minutes).
  - Visualizes reachable stations and circular walking catch-zones around stations that keep total door-to-office time within the selected limit.
  - **Winter-Ready Commute Breakdown:** Displays `Walk to station` + `T-bana ride` + `Walk to office` = `Total`. Walking estimates use straight-line distance × `1.25` (pedestrian detour factor) at a conservative winter pace (`4.5 km/h`, ~13.3 min/km), and flag walks over 10 minutes with a "Long winter walk" indicator. Because Stockholm has islands and bridges, estimates are labeled clearly with a one-click **"Verify live route in Google Maps"** link.
- **Toggleable Map Layers:**
  - **Primary toggles (featured prominently):**
    - ICA Grocery Stores (ICA Nära, Supermarket, Kvantum, Maxi)
    - Hemköp Grocery Stores
    - Coop / Stora Coop Grocery Stores
    - Gyms & Fitness Centers
    - Salons (Hair & Beauty)
  - **Optional essentials & lifestyle toggles:**
    - Parks & Waterfronts
    - Schools & Preschools (*Förskolor*)
    - Pharmacies (*Apotek*)
    - Clinics (*Vårdcentral*)
    - Other Grocers (Willys, Willys Hemma, Lidl, City Gross)
    - Pubs & Restaurants
    - Cinemas (*Biografer*)
    - Libraries (*Bibliotek*)
    - Malls & Shopping Centers (*Gallerior / Köpcentrum*)
  - Each POI popup shows its name, category, distance to selected home (if one is selected), and direct links to **OpenStreetMap** and **Google Maps**.

### 5.2 Neighborhood Safety, Vibe & Rent Guide
- Covers major Stockholm neighborhoods along the Red and Green lines within ~30–35 minutes of T-Centralen (about 20 distinct areas across inner city, south, west, and north), represented as clean GeoJSON polygons for map display and point-in-polygon matching when a home is saved.
- Toggleable **Neighborhood Layer** on the map (color-coded by safety tier or commute fit) plus a browsable **Areas** panel.
- Each neighborhood profile includes:
  - **Safety rating & summary:** Clear qualitative tier (e.g., *High perceived safety*, *Above average*, *Mixed — check local blocks*) with direct clickable citation links. Areas inside **Stockholms stad** cite Stockholm City's *Trygghetsmätningen* and the Swedish Police's *utsatta områden* list. Neighboring municipalities on the Red/Green lines (such as Danderyd/Mörby, Solna, Huddinge, or Botkyrka) cite Swedish Police *utsatta områden* status and Brå data, with a clear note that they lie outside Stockholms stad's survey. Pins dropped outside all curated polygons show "No curated area guide for this spot" plus direct links to official safety sources rather than inventing a score.
  - **Area vibe:** Short plain-English description (e.g., quiet residential, family-friendly, leafy waterfront, urban cafes).
  - **Typical monthly rent range (SEK):** Indicative 1–3 room range (clearly marked as estimates with source links).
  - **Transit summary:** Serving Red/Green stations and typical door-to-office minutes.
  - **One-click area search links:** Opens Qasa and Blocket Bostad filtered to that area.

### 5.3 Personal Shortlist & Side-by-Side Comparison
- **Add a Home:**
  - Paste any external listing URL (auto-detects site label such as Qasa, Blocket Bostad, Samtrygg, Hemnet, Bostadsförmedlingen, HomeQ, or Other).
  - Enter an address (geocoded via free OpenStreetMap Nominatim restricted to Stockholm) **or** click directly on the map to drop a pin.
  - Optional details: Title, monthly rent (SEK), size (sqm), rooms, type (*Apartment*, *House*, *Townhouse*), contract (*First-hand*, *Second-hand*, *Unknown*), status (*New*, *Applied*, *Viewing*, *Favorite*, *Passed*), and pros/cons notes.
- **Automatic Home Scoring:**
  - Computes nearest Red/Green station, winter-ready commute breakdown, 30-min pass/fail badge, distance to nearest ICA, gym, and salon, and matched neighborhood safety info.
  - Includes one-click **"Open Listing"** and **"Verify Route in Google Maps"** links.
- **Side-by-Side Compare View:**
  - Pick 2 to 4 saved homes to compare in a clean table across rent (SEK & SEK/sqm), size, type, contract, total commute, walk vs. train split, nearest ICA/gym/salon, neighborhood safety rating, status, and notes.
- **Sharing & Sample Data:**
  - Persists automatically in browser `localStorage`.
  - **Share Link:** Encodes the shortlist (plus the selected commute limit and custom office pin, if changed) into a shareable URL hash (`#share=...`) so a partner or family member can open the exact same view on GitHub Pages. Opening a share link never silently overwrites existing saved homes: it shows a top banner letting the recipient choose **Merge into my list** (deduplicating matching URLs/coordinates), **Replace my list**, or **Dismiss**.
  - **Export / Import JSON:** Download or load a backup file.
  - **First-Visit Experience:** Starts with 3 clearly marked sample homes that can be cleared in one click so public visitors on GitHub Pages can test the shortlist and comparison right away.

### 5.4 Stockholm Rental Sites & Official Citations Directory
- Accessible from the top bar ("Rental Sites & Sources").
- **Stockholm Rental Sites** (each with direct link + 1-line note on first-hand vs. second-hand):
  - [Qasa](https://qasa.se/en) — Second-hand & sublet rentals with deposit protection
  - [Blocket Bostad](https://bostad.blocket.se/en) — Sweden's largest second-hand rental marketplace (powered by Qasa)
  - [Samtrygg](https://www.samtrygg.se/en) — Verified second-hand rentals with viewing & payment protection
  - [Bostadsförmedlingen i Stockholm](https://bostad.stockholm.se/en) — Official municipal first-hand housing queue
  - [HomeQ](https://www.homeq.se/) — Private landlords' first-hand rental marketplace
  - [Wåhlin Fastigheter](https://wahlinfastigheter.se/) — Private Stockholm landlord with daily lottery/queue listings
  - [Residensportalen](https://www.residensportalen.com/) — Corporate & expat rentals in Stockholm
  - [Renthia](https://renthia.com/) — Furnished & unfurnished rentals for expats
  - [Hemnet](https://www.hemnet.se/) — Property sales portal (useful for researching neighborhoods and buildings)
- **Official Transit, Safety & Map Citations:**
  - [SL — Stockholm Public Transport](https://sl.se/en)
  - [Stockholm City — Trygghetsmätningen (Safety Survey)](https://start.stockholm/om-stockholms-stad/stockholmarnas-fokus/trygghet/trygghetsmatningen/)
  - [Swedish Police — Utsatta områden](https://polisen.se/om-polisen/polisens-arbete/utsatta-omraden/)
  - [Brå — Swedish National Council for Crime Prevention](https://bra.se/bra-in-english/home.html)
  - [OpenStreetMap](https://www.openstreetmap.org/)

### 5.5 Visual Theme, Guided Tour & Motion Polish
- **Nordic Daylight + Archipelago Night Themes (Light / Dark Toggle):**
  - Default **Nordic Daylight (Light)**: Warm birch off-white (`#FAF9F6`) and soft stone (`#F1EFEA`) surfaces, dark slate ink (`#182026`), Baltic blue (`#1E5B88`) primary accents, warm amber (`#D9822B`) winter-walk alerts, and light CartoDB Positron map tiles.
  - **Archipelago Night (Dark)**: Deep navy-slate (`#0F172A` / `#1E293B`) surfaces, frost-white text, soft ice-blue (`#38BDF8`) accents, and dark CartoDB Dark Matter map tiles.
  - Official **SL Red (`#D71D24`)** and **SL Green (`#179D4D`)** are reserved for metro lines and station badges in both themes.
  - A Light/Dark theme toggle in the top bar switches both UI surfaces and map tiles smoothly and persists the choice in `localStorage`.
- **Guided Tour Button:** Always accessible in the top bar ("Guided Tour"). Clicking it launches a 6-step interactive spotlight walkthrough with Next, Back, Skip, and progress indicators covering:
  1. **Commute target & Google Stockholm office pin** (adjusting the 30-minute slider and winter-walk warning).
  2. **Red & Green metro lines** (clicking stations for ride times and area links).
  3. **Map layers** (toggling ICA stores, gyms, salons, and optional essentials).
  4. **Neighborhood safety & rent guide** (reading cited safety ratings and opening area searches).
  5. **Personal shortlist & compare view** (pasting listing URLs, adding notes, comparing homes side by side, and sharing via link/JSON).
  6. **Rental Sites & Sources directory** (jumping to Qasa, Blocket Bostad, Samtrygg, Bostadsförmedlingen, and official citations).
- **Framer Motion Animations:** Uses `framer-motion` for smooth, subtle transitions across sidebars, modals, drawers, tab switches, comparison cards, and guided tour steps, while honoring the user's `prefers-reduced-motion` system setting.

---

## 6. Decisions Made as Proposals (Check While Reading)

1. **Tech Stack:** React + TypeScript + Vite + Tailwind CSS + Leaflet (`leaflet` / `react-leaflet`) + Framer Motion (`framer-motion`). Standard, lightweight, and deploys cleanly to GitHub Pages.
2. **Default Destination + Full Red/Green Station Graph:** Defaults to Centralen (T-Centralen), and uses a lightweight Red + Green station graph (with 3-minute interchange transfers and direct-walk fallback) so any GitHub Pages user can also set their own Stockholm workplace pin.
3. **Walking Estimates & Catch-Zones:** Uses straight-line distance × `1.25` detour factor at `4.5 km/h` (winter pace) with circular station catch-zones, flagging walks over 10 minutes, and pairing every home/station with a one-click Google Maps route link for exact bridge/water checks.
4. **Areas Outside Stockholms Stad:** Areas outside Stockholms stad (like Danderyd or Huddinge) cite Swedish Police and Brå public data with a clear note; pins outside curated zones never get an invented score.
5. **Safe Share Links:** Opening a `#share=...` link prompts to **Merge** or **Replace** instead of overwriting existing saved homes, and includes the commute limit and custom office pin.
6. **First-Visit Sample Data:** Starts with 3 clearly labeled sample homes (one each on Red South, Green West, and Inner City) with a one-click "Clear samples" button so GitHub Pages visitors immediately see how the shortlist and comparison work.

---

## 7. Left to the Builder

- Exact visual theme, typography, color palette, and responsive layout (desktop split-pane + mobile bottom sheet/drawer).
- Leaflet tile style (e.g., CartoDB Positron or standard OSM tiles) and marker clustering for dense areas.
- Overpass API query structure, client-side caching, and graceful fallback to bundled Stockholm POI data.
- URL-hash encoding/compression for the Share Link feature.
- GitHub Actions workflow (`.github/workflows/deploy.yml`) and `README.md` deployment instructions.
- Automated unit tests for commute math, URL parsing, share-link encoding/decoding, and shortlist storage.
