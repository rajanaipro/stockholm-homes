# Stockholm Explorer — Design System

## Visual Direction

Warm Nordic daylight in Light mode (`#faf9f6` paper canvas, `#1e5b88` fjord blue accent) and crisp Archipelago night in Dark mode (`#0f172a` slate canvas, `#38bdf8` sky accent). Interfaces favor calm spacing, high contrast, and clear spatial hierarchy.

## Color Tokens (`src/index.css`)

| Token | Light Mode | Dark Mode | Usage |
| --- | --- | --- | --- |
| `--bg-app` / `--bg-surface` | `#faf9f6` / `#ffffff` | `#0f172a` / `#1e293b` | Page canvas & cards |
| `--bg-muted` / `--border-subtle` | `#f1efea` / `#e2dfd7` | `#162033` / `#2d3b52` | Chips, pills, dividers |
| `--text-primary` / `--text-muted` | `#182026` / `#525d68` | `#f1f5f9` / `#94a3b8` | Headings & metadata |
| `--accent` | `#1e5b88` | `#38bdf8` | Primary buttons, active filters, links |
| `--safety-high` / `above` / `mixed` | `#179d4d` / `#1e5b88` / `#d9822b` | `#22c55e` / `#38bdf8` / `#f59e0b` | Perceived safety badges & polygons |
| `--sl-red` / `green` / `blue` / `commuter` | `#d71d24` / `#179d4d` / `#0079c2` / `#be185d` | `#ef4444` / `#22c55e` / `#38bdf8` / `#f472b6` | SL transit lines |

- **4-Season Weather Pill:** Driven by live temperature (`winter`, `spring`, `summer`, `autumn`). Minimized view displays current temperature, daily min/max, and a 1–2 word condition (`Cloudy`, `Snow`, etc.); expanded view shows full details and a **Refresh** button.
- **Map Spotlight Palette:** Checked shortlist homes cycle 5 high-contrast colors (`#D9822B`, `#2563EB`, `#7C3AED`, `#DB2777`, `#059669`), and `Not available` homes use muted slate (`#64748B`).

## Typography

- **Display / Headings:** `Plus Jakarta Sans`, `Inter`, system sans.
- **Body / Controls:** `Inter`, system sans; `.tabular-nums` on all rents, minutes, distances, and temperatures.
- **Filter & Weather Minimum:** `12px` minimum font size on top filters and weather controls for effortless reading.

## Layout & Navigation Rules

- **Top Bar:** Brand + exact subtitle (*"Stockholm explorer for residents, expats and visitors. This app is based on open data sources."*) on the left; consistent pill controls on the right (**Ask AI**, **Guided Tour**, **Rental Sites & Sources**, **EN / SV**, **Theme**, and **Weather** rightmost). No `"3 saved"` counter and no unnecessary dividers.
- **Filter Bar:**
  - Compact **Search** button on the left that expands into a floating popover when clicked.
  - Center AND filters (**Transit**, **Time**, **Drive**, **Interchanges**, **Municipality**, **Safety**, **POIs**), each with its own **Clear** button and cross-highlighting when another filter is active.
  - Red **Clear all** button at the far right.
- **Suburbs Panel:**
  - Header titled **Suburbs and Neighbor Compass**.
  - **Property Settings** sits above the bottom legend with an `i` icon tooltip (*"for rental sites only"*).
  - Suburb cards show municipality, rent range on a separate line below the name (`18,000–31,000 SEK/mo (1–3 rooms)`), **`to T-Centralen`** as the transit link, **`By car:`** alone as the driving link, and expandable **Rentals** (Qasa, Samtrygg, Residensportalen), **Social**, and **Sources** groups.
- **Shortlist Panel:**
  - URL input placeholder lists supported sites: `Paste listing URL (Samtrygg, Qasa, Residensportalen)...`.
  - Read-only extracted preview with **Edit details** toggle, **Retry** / **Refresh** actions, **View &lt;Suburb&gt; suburb card** button (no external citation clutter), unified **Map + Compare** checkbox, and an explicit **Save** button for **Home name (map label)** + **Notes**.
- **Resizable Panels:** Desktop drag handles for left (**Suburbs** / **Shortlist**) and right (**Ask AI** / **Rental Sites & Sources**) panels; bottom Map/Panel switcher on mobile.

## Map Visual Language

- **Low-Clutter Markers:** Smaller, subtle transit and POI icons across all 26 categories so map labels stay clear.
- **Checked Shortlist Homes Only:** Unchecked homes stay hidden. Each checked home renders a pulsing spotlight pin (`.home-spotlight-pulse`), floating custom-name pill, dashed walk-to-station line with walk-time tooltip, highlighted nearest SL station, and `500 m` walkability ring. Clicking a pin opens its popup without unchecking it.
- **Dark Map Tiles:** Pure CSS filter (`invert(1) hue-rotate(180deg)`) on standard OSM tiles.
- **3D Suburb Flyby (`3d.html`):** Features consistent **Google Earth 3D**, **Street View**, and **EN / SV** header controls, subtle proximity-fading `.poi-3d-badge` markers for the 7 local highlights and user-toggled **Layers**, and a top-right zoom/movement pad.

## Motion, Accessibility & Copy

- **Motion:** Framer Motion drawers/popovers (`AnimatePresence`) and a simplified bottom selection toast showing only selected suburb count (`X of Y suburbs selected`) with a **3-second** auto-hide. All animations honor `prefers-reduced-motion: reduce`.
- **Accessibility:** Keyboard `Escape` closes modals and drawers; interactive controls have explicit `aria-label` and `title` attributes; status and safety never rely on color alone.
- **Copy Style:** Plain Language (ISO 24495-1), ASD-STE100 Simplified Technical English, Easy Flesch-Kincaid reading level. User guidance (including the Guided Tour) avoids UI jargon like "tab" or "pill".
