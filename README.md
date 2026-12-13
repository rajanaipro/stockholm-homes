# Stockholm Explorer

*Stockholm explorer for residents, expats and visitors. This app is based on open data sources.*

It runs 100% in your browser with **zero user accounts, zero API keys, and zero backend servers**, so it publishes directly to **GitHub Pages** for anyone exploring or relocating to Stockholm.

## Documentation

- [PRODUCT.md](./PRODUCT.md) — Users, core workflows, DEI safety framing, and non-goals
- [SYSTEM.md](./SYSTEM.md) — Data models, extraction pipeline, weather/commute math, caching, and security gates
- [DESIGN.md](./DESIGN.md) — Color tokens, typography, layout rules, map visual language, motion, and copy standards

## Key Features

- **91 Stockholm Suburbs & Neighbor Compass:** Bidirectional AND filters (Transit, Time to T-Centralen, Driving distance/time, No. of Interchanges, Municipality, Perceived Safety, Nearby POIs) with faceted cross-highlighting.
- **140 SL Stations & Weather-Adjusted Commutes:** Red, Green, Blue, and Commuter Rail lines with interchange modes, transfer waits, 4-season tips, and live Open-Meteo weather buffers.
- **26 Toggleable Map Layers:** Groceries (`ICA`, `Hemköp`, `Coop`, `Other`), `Gyms`, `Salons`, `Parks`, `Schools`, `Universities`, `Offices`, `Pharmacies`, `Clinics`, `Restaurants`, `Cinemas`, `Libraries`, `Malls`, `Museums`, `Hotels`, `Police Stations`, `Fire Stations`, `Hospitals`, and transit stops — cached for 60 days in IndexedDB.
- **Smart Shortlist Importer & Compare:** Extract listing details from **Samtrygg**, **Qasa**, or **Residensportalen** URLs, set custom map labels and notes with **Save**, toggle checked homes onto the map spotlight, compare side by side, and export to **Google Sheets (CSV/TSV)**, **PDF**, **JSON**, or `#share=` links.
- **Ask AI (`Local AI and Data`):** Search cached suburb, station, POI, driving, weather, safety-legend, and shortlisted-home data in English or Swedish using Chrome Gemini Nano, local Hugging Face models, or instant deterministic retrieval.
- **Bilingual EN/SV, Themes & 8-Step Guided Tour:** Switch seamlessly between English and Swedish and between Nordic Daylight and Archipelago Night themes.

## Official Data Sources

- [SL — Stockholm Public Transport](https://sl.se/en)
- [Stockholms stad — Trygghetsmätningen](https://start.stockholm/om-stockholms-stad/stockholmarnas-fokus/trygghet/trygghetsmatningen/)
- [Swedish Police — Utsatta områden](https://polisen.se/om-polisen/polisens-arbete/utsatta-omraden/)
- [Brå — Swedish National Council for Crime Prevention](https://bra.se/bra-in-english/home.html)
- [OpenStreetMap](https://www.openstreetmap.org/) · [Open-Meteo](https://open-meteo.com/) · [OSRM](https://project-osrm.org/)

## Local Development

```bash
npm install
npm run dev
```

Run tests and production build (which also refreshes the 3 real sample listings):

```bash
npm test -- --run
npm run build
```

## Publish to GitHub Pages

1. Run a security scan, `npm test -- --run`, and `npm run build`.
2. Push to `main` on GitHub.
3. The workflow at `.github/workflows/deploy.yml` builds and deploys the static app to GitHub Pages.
