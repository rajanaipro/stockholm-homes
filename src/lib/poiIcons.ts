import L from 'leaflet';
import type { PoiCategory } from '../types';
import { POI_CATEGORY_META } from './overpass';

// Compact 14x14 SVG glyphs (white stroke/fill) for crisp map icon badges
const POI_SVG_GLYPHS: Record<PoiCategory, string> = {
  ica: `<text x="7" y="10.5" text-anchor="middle" font-size="7.2" font-weight="800" fill="#fff" font-family="Inter,sans-serif">ICA</text>`,
  hemkop: `<text x="7" y="10.5" text-anchor="middle" font-size="8.5" font-weight="800" fill="#fff" font-family="Inter,sans-serif">H</text>`,
  coop: `<text x="7" y="10.5" text-anchor="middle" font-size="6.5" font-weight="800" fill="#fff" font-family="Inter,sans-serif">Coop</text>`,
  gym: `<path d="M2 5v4M4 4v6M4 7h6M10 4v6M12 5v4" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none"/>`,
  salon: `<circle cx="4.5" cy="4.5" r="1.6" stroke="#fff" stroke-width="1.3" fill="none"/><circle cx="4.5" cy="9.5" r="1.6" stroke="#fff" stroke-width="1.3" fill="none"/><path d="M6 5.5l5.5 4M6 8.5l5.5-4" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`,
  park: `<path d="M7 2L3.5 7h2.2L3 11h8L8.3 7h2.2L7 2zM7 11v2" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`,
  school: `<path d="M1.5 6L7 3l5.5 3L7 9 1.5 6zM3.5 7.5v2.8c0 .8 1.6 1.5 3.5 1.5s3.5-.7 3.5-1.5V7.5" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" fill="none"/>`,
  university: `<path d="M2 5.5L7 2.5l5 3H2zM3.5 5.5v4.5M7 5.5v4.5M10.5 5.5v4.5M2 10.5h10" stroke="#fff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  office_complex: `<rect x="2.5" y="2.5" width="9" height="9.5" rx="1" stroke="#fff" stroke-width="1.2" fill="none"/><path d="M5 5h1M8 5h1M5 7.5h1M8 7.5h1M6 12v-2h2v2" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`,
  pharmacy: `<path d="M7 3v8M3 7h8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
  clinic: `<rect x="2.5" y="3.5" width="9" height="8" rx="1.2" stroke="#fff" stroke-width="1.2" fill="none"/><path d="M7 5.5v4M5 7.5h4" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`,
  other_grocer: `<path d="M2 3h2l1.2 5.5h5.8l1-4H4.5" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="6" cy="11.2" r="1" fill="#fff"/><circle cx="10.2" cy="11.2" r="1" fill="#fff"/>`,
  pub_restaurant: `<path d="M4.5 2.5v4M3 2.5v2.2c0 1 1.5 1.3 1.5 1.3s1.5-.3 1.5-1.3V2.5M4.5 6.5v5M9.5 2.5v9M9.5 2.5c1.5 0 2 1.2 2 2.8s-.5 2.2-2 2.2" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none"/>`,
  cinema: `<rect x="2" y="3" width="10" height="8" rx="1.2" stroke="#fff" stroke-width="1.2" fill="none"/><path d="M2 5.5h10M4.5 3l1.2 2.5M8.3 3l1.2 2.5" stroke="#fff" stroke-width="1.1"/>`,
  library: `<path d="M2 3.5c2 0 3.8.5 5 1.5 1.2-1 3-1.5 5-1.5v7.5c-2 0-3.8.5-5 1.5-1.2-1-3-1.5-5-1.5V3.5zM7 5v7.5" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" fill="none"/>`,
  mall: `<path d="M3 5.5h8l-.6 6H3.6L3 5.5zM5 5.5V4.2a2 2 0 0 1 4 0v1.3" stroke="#fff" stroke-width="1.3" stroke-linejoin="round" fill="none"/>`,
  museum_historic: `<path d="M2 5L7 2l5 3H2zM3.5 5v5M7 5v5M10.5 5v5M2 10.5h10M1.5 12h11" stroke="#fff" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  hotel: `<path d="M2 4v7M2 8.5h10M12 6.5V11M2 6.5h4.5a1.5 1.5 0 0 1 1.5 1.5v.5M7 6.5h3.5A1.5 1.5 0 0 1 12 8" stroke="#fff" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  police_station: `<path d="M7 1.8L2.5 3.6v3.5c0 2.7 1.9 4.7 4.5 5.3 2.6-.6 4.5-2.6 4.5-5.3V3.6L7 1.8z" stroke="#fff" stroke-width="1.25" stroke-linejoin="round" fill="none"/><path d="M7 4.8v4.2M5.2 6.8h3.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`,
  fire_station: `<path d="M7.3 1.8c.4 2.1-1.3 3.1-1.3 4.8 0 .8.6 1.4 1.3 1.4.9 0 1.4-.9 1.3-2 1.6 1 2.4 2.4 2.4 4a4 4 0 0 1-8 0c0-2.6 1.8-4.8 4.3-8.2z" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" fill="none"/>`,
  hospital: `<rect x="2.2" y="2.2" width="9.6" height="9.6" rx="2" stroke="#fff" stroke-width="1.2" fill="none"/><path d="M7 4.4v5.2M4.4 7h5.2" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`,
  train_station: `<rect x="3" y="2" width="8" height="8" rx="2" stroke="#fff" stroke-width="1.3" fill="none"/><path d="M3 6h8M4.5 10.5l-1 1.8M9.5 10.5l1 1.8" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/><circle cx="5.2" cy="8" r="0.8" fill="#fff"/><circle cx="8.8" cy="8" r="0.8" fill="#fff"/>`,
  tram_stop: `<path d="M5 1.5h4M7 1.5v1.3" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/><rect x="3" y="2.8" width="8" height="7.4" rx="1.6" stroke="#fff" stroke-width="1.3" fill="none"/><path d="M3 6.5h8M4.8 10.4l-1 1.8M9.2 10.4l1 1.8" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`,
  bus_stop: `<rect x="2.5" y="2.5" width="9" height="7.5" rx="1.5" stroke="#fff" stroke-width="1.3" fill="none"/><path d="M2.5 6.3h9M4.5 10.2v1.6M9.5 10.2v1.6" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/><circle cx="4.8" cy="8.2" r="0.8" fill="#fff"/><circle cx="9.2" cy="8.2" r="0.8" fill="#fff"/>`,
  airport: `<path d="M7 1.5v9M7 4.2l4.5 2.5v1.2L7 6.3 2.5 7.9V6.7L7 4.2zM5.2 10.5L7 9.4l1.8 1.1" stroke="#fff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  ferry: `<path d="M3 8l1-3.5h6L11 8M5.5 4.5V2.8h3v1.7M2 10.2c1.2.8 2.4.8 3.5 0 1 .8 2 .8 3 0 1.1.8 2.3.8 3.5 0M2.5 8h9l-1 2.2h-7L2.5 8z" stroke="#fff" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
};

const iconCache = new Map<string, L.DivIcon>();

export function getMetroStationIcon(
  lineKind: 'red' | 'green' | 'blue' | 'commuter' | 'interchange',
  reachable: boolean
): L.DivIcon {
  const key = `metro:${lineKind}:${reachable ? 'ok' : 'far'}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const borderColor =
    lineKind === 'interchange'
      ? '#182026'
      : lineKind === 'red'
        ? '#D71D24'
        : lineKind === 'blue'
          ? '#0079C2'
          : lineKind === 'commuter'
            ? '#BE185D'
            : '#179D4D';
  const glyph = lineKind === 'commuter' ? 'J' : 'T';
  const size = lineKind === 'interchange' ? 16 : reachable ? 13 : 11;
  const fontSize = lineKind === 'interchange' ? 8.5 : reachable ? 7.5 : 6.5;
  const opacity = reachable ? 0.86 : 0.58;

  const icon = L.divIcon({
    className: 'metro-t-marker',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:#ffffff;color:${borderColor};border:1.5px solid ${borderColor};box-shadow:0 1px 2px rgba(0,0,0,0.18);font-family:Inter,sans-serif;font-weight:900;font-size:${fontSize}px;opacity:${opacity};">${glyph}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2)],
  });

  iconCache.set(key, icon);
  return icon;
}

export function getPoiMarkerIcon(category: PoiCategory, prominent = false): L.DivIcon {
  if (
    category === 'train_station' ||
    category === 'tram_stop' ||
    category === 'bus_stop' ||
    category === 'ferry'
  ) {
    const key = `${category}:${prominent ? 'lg' : 'sm'}`;
    const cached = iconCache.get(key);
    if (cached) return cached;

    const palette =
      category === 'train_station'
        ? { bg: '#BE185D', badge: 'J', ring: 'rgba(190,24,93,0.32)', label: 'Commuter Train (J)' }
        : category === 'tram_stop'
          ? { bg: '#D97706', badge: 'L', ring: 'rgba(217,119,6,0.32)', label: 'Tram / Tvärbanan (L)' }
          : category === 'ferry'
            ? { bg: '#0D9488', badge: 'F', ring: 'rgba(13,148,136,0.32)', label: 'SL Ferry / Pier (F)' }
            : { bg: '#0284C7', badge: 'B', ring: 'rgba(2,132,199,0.32)', label: 'SL Bus (B)' };

    const height = prominent ? 17 : 14;
    const width = prominent ? 26 : 22;
    const svgSize = prominent ? 9 : 7.5;
    const fontSize = prominent ? 8 : 7;
    const opacity = prominent ? 0.92 : 0.78;
    const shadow = prominent
      ? `0 0 0 1.5px ${palette.ring}, 0 1px 3px rgba(0,0,0,0.2)`
      : `0 1px 2px rgba(0,0,0,0.16)`;

    const glyph = POI_SVG_GLYPHS[category];

    const icon = L.divIcon({
      className: 'poi-logo-marker',
      html: `<div style="display:flex;align-items:center;justify-content:center;gap:2px;width:${width}px;height:${height}px;border-radius:9999px;background:${palette.bg};color:#fff;border:1px solid rgba(255,255,255,0.85);box-shadow:${shadow};opacity:${opacity};font-family:Inter,sans-serif;font-weight:800;font-size:${fontSize}px;" title="${palette.label}"><svg width="${svgSize}" height="${svgSize}" viewBox="0 0 14 14" aria-hidden="true">${glyph}</svg><span>${palette.badge}</span></div>`,
      iconSize: [width, height],
      iconAnchor: [width / 2, height / 2],
      popupAnchor: [0, -(height / 2)],
    });

    iconCache.set(key, icon);
    return icon;
  }

  const key = `${category}:${prominent ? 'lg' : 'sm'}`;
  const existing = iconCache.get(key);
  if (existing) return existing;

  const meta = POI_CATEGORY_META[category];
  const glyph = POI_SVG_GLYPHS[category];
  const size = prominent ? 18 : 14;
  const svgSize = prominent ? 10.5 : 8.5;
  const opacity = prominent ? 0.92 : 0.78;
  const ring = prominent
    ? '0 0 0 1.5px rgba(2,132,199,0.22), 0 1px 3px rgba(0,0,0,0.2)'
    : '0 1px 2px rgba(0,0,0,0.16)';
  const icon = L.divIcon({
    className: 'poi-logo-marker',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:4px;background:${meta.color};border:1px solid rgba(255,255,255,0.85);box-shadow:${ring};opacity:${opacity};" title="${meta.label}"><svg width="${svgSize}" height="${svgSize}" viewBox="0 0 14 14" aria-hidden="true">${glyph}</svg></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2)],
  });

  iconCache.set(key, icon);
  return icon;
}
