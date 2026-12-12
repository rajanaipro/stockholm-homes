# Stockholm Homes Explorer

An interactive, open-source Stockholm relocation map built for finding rental apartments, houses, and townhouses within a 30-minute commute of **Centralen (T-Centralen)** — or any custom Stockholm workplace pin.

It runs 100% in your browser with **zero API keys and zero backend servers**, so you can publish it directly to **GitHub Pages** for anyone moving to Stockholm to use.

## Key Features

- **Red & Green Tunnelbana Map:** Full Red (T13, T14) and Green (T17, T18, T19) metro lines and stations with clickable popups, ride times, and direct Google Maps, Qasa, and Blocket links.
- **Winter-Ready 30-Minute Commute Engine:** Adjust your max commute (15–45 min), see walking catch-zones around reachable stations, and view the split between walking time and train time (using a 4.5 km/h winter walking pace, flagging walks over 10 minutes).
- **14 Toggleable Map Layers:**
  - *Daily Essentials:* **ICA**, **Hemköp**, **Coop**, **Gyms**, and **Salons**
  - *Lifestyle & Services:* **Parks & Waterfronts**, **Schools & Preschools**, **Pharmacies (Apotek)**, **Clinics (Vårdcentral)**, **Other Grocers (Willys, Lidl, City Gross)**, **Pubs & Restaurants**, **Cinemas**, **Libraries**, and **Malls**
  - Powered by live OpenStreetMap Overpass queries with a curated Stockholm backup so the map never appears empty.
- **Cited Neighborhood Safety & Rent Guide:** 20+ Stockholm areas with vibes, indicative monthly SEK rent ranges, and safety summaries grounded in official public data with direct citation links.
- **Personal Shortlist, Side-by-Side Compare & Safe Sharing:** Paste links from Qasa, Blocket Bostad, Samtrygg, Hemnet, or any rental site, place homes by address or map click, compare 2–4 homes side by side, export/import JSON, or share via a compressed `#share=...` link (with safe Merge/Replace options).
- **Stockholm Rental Sites Directory:** Curated links to Qasa, Blocket Bostad, Samtrygg, Bostadsförmedlingen, HomeQ, Wåhlin Fastigheter, Residensportalen, Renthia, and Hemnet.
- **Nordic Daylight / Archipelago Night Themes, Framer Motion & Guided Tour:** Switch between Light and Dark themes (UI + map tiles together) and launch the 6-step Guided Tour anytime.

## Official Data Sources & Citations

- [SL — Stockholm Public Transport](https://sl.se/en)
- [Stockholms stad — Trygghetsmätningen](https://start.stockholm/om-stockholms-stad/stockholmarnas-fokus/trygghet/trygghetsmatningen/)
- [Swedish Police — Utsatta områden](https://polisen.se/om-polisen/polisens-arbete/utsatta-omraden/)
- [Brå — Swedish National Council for Crime Prevention](https://bra.se/bra-in-english/home.html)
- [OpenStreetMap](https://www.openstreetmap.org/)

## Local Development

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test -- --run
npm run build
```

## Publish to GitHub Pages

1. Push this repository to GitHub on the `main` branch.
2. In your repository settings, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The included workflow at `.github/workflows/deploy.yml` automatically tests, builds, and deploys the static app to `https://<your-username>.github.io/<repo-name>/`.
