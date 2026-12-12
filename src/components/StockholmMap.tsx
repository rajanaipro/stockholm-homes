import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import {
  Circle,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  GREEN_LINE_BRANCHES,
  METRO_STATION_MAP,
  METRO_STATIONS,
  RED_LINE_BRANCHES,
} from '../data/metro';
import {
  buildQasaAreaUrl,
  buildSamtryggAreaUrl,
  NEIGHBORHOODS,
} from '../data/neighborhoods';
import { FALLBACK_POIS } from '../data/fallbackPois';
import {
  buildGoogleMapsTransitUrl,
  computeCommute,
  computeStationCatchZones,
  haversineKm,
} from '../lib/commute';
import { pointInPolygon, summarizeAreaPois } from '../lib/geo';
import {
  buildGoogleMapsPlaceUrl,
  buildOsmUrl,
  getPoiWebsiteUrl,
  POI_CATEGORY_META,
} from '../lib/overpass';
import { getMetroStationIcon, getPoiMarkerIcon } from '../lib/poiIcons';
import { sanitizeHttpUrl } from '../lib/shortlist';
import type {
  LatLng,
  Neighborhood,
  OfficeLocation,
  PoiCategory,
  PoiItem,
  SavedHome,
  ThemeMode,
} from '../types';

const OSM_STANDARD_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function createDivBadgeIcon(bg: string, label: string, ring = '#ffffff') {
  return L.divIcon({
    className: 'custom-map-badge',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${bg};color:#fff;font-weight:700;font-size:12px;border:2.5px solid ${ring};box-shadow:0 2px 6px rgba(0,0,0,0.3);">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

const officeIcon = createDivBadgeIcon('#1E5B88', 'C', '#ffffff');
const homeIcon = createDivBadgeIcon('#0F766E', 'H', '#ffffff');
const selectedHomeIcon = createDivBadgeIcon('#D9822B', '★', '#ffffff');

function MapClickHandler({
  pickMode,
  onMapPick,
}: {
  pickMode: 'none' | 'home' | 'office';
  onMapPick: (coords: LatLng) => void;
}) {
  useMapEvents({
    click(e) {
      if (pickMode !== 'none') {
        onMapPick({ lat: Number(e.latlng.lat.toFixed(5)), lng: Number(e.latlng.lng.toFixed(5)) });
      }
    },
  });
  return null;
}

function MapFlyTo({ target }: { target: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) {
      map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 13), { duration: 0.6 });
    }
  }, [map, target]);
  return null;
}

function MapBoundsFit({ selectedHoods }: { selectedHoods: Neighborhood[] }) {
  const map = useMap();
  useEffect(() => {
    if (selectedHoods.length === 0) return;
    const allPoints = selectedHoods.flatMap((h) => h.polygon);
    if (allPoints.length === 0) return;
    const bounds = L.latLngBounds(allPoints);
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14, animate: true });
  }, [map, selectedHoods]);
  return null;
}

function MapResizeSync() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);
  return null;
}

export interface StockholmMapProps {
  theme: ThemeMode;
  office: OfficeLocation;
  maxCommuteMinutes: number;
  minRentSek: number;
  maxRentSek: number;
  activeCategories: PoiCategory[];
  pois: PoiItem[];
  showNeighborhoods: boolean;
  showCatchZones: boolean;
  homes: SavedHome[];
  selectedHomeId: string | null;
  selectedNeighborhoodIds: string[];
  flyToTarget: LatLng | null;
  pickMode: 'none' | 'home' | 'office';
  onMapPick: (coords: LatLng) => void;
  onSelectHome: (id: string) => void;
  onToggleNeighborhood: (hood: Neighborhood) => void;
  onClearSelectedNeighborhoods: () => void;
}

function safetyColor(tier: Neighborhood['safetyTier']): string {
  if (tier === 'high') return '#179D4D';
  if (tier === 'above-average') return '#1E5B88';
  return '#D9822B';
}

export function StockholmMap({
  theme,
  office,
  maxCommuteMinutes,
  minRentSek,
  maxRentSek,
  activeCategories,
  pois,
  showNeighborhoods,
  showCatchZones,
  homes,
  selectedHomeId,
  selectedNeighborhoodIds,
  flyToTarget,
  pickMode,
  onMapPick,
  onSelectHome,
  onToggleNeighborhood,
  onClearSelectedNeighborhoods,
}: StockholmMapProps) {
  const catchZones = useMemo(
    () => computeStationCatchZones(office, maxCommuteMinutes),
    [office, maxCommuteMinutes]
  );

  const reachableStationIds = useMemo(
    () => new Set(catchZones.map((z) => z.station.id)),
    [catchZones]
  );

  const redPolylines = useMemo(
    () =>
      RED_LINE_BRANCHES.map((branch) =>
        branch
          .map((id) => METRO_STATION_MAP[id])
          .filter(Boolean)
          .map((s) => [s.lat, s.lng] as [number, number])
      ),
    []
  );

  const greenPolylines = useMemo(
    () =>
      GREEN_LINE_BRANCHES.map((branch) =>
        branch
          .map((id) => METRO_STATION_MAP[id])
          .filter(Boolean)
          .map((s) => [s.lat, s.lng] as [number, number])
      ),
    []
  );

  const selectedNeighborhoods = useMemo(
    () => NEIGHBORHOODS.filter((h) => selectedNeighborhoodIds.includes(h.id)),
    [selectedNeighborhoodIds]
  );

  const visibleNeighborhoods = useMemo(
    () => (selectedNeighborhoods.length > 0 ? selectedNeighborhoods : NEIGHBORHOODS),
    [selectedNeighborhoods]
  );

  const visibleCatchZones = useMemo(() => {
    if (selectedNeighborhoods.length === 0) return catchZones;
    const allowedStationNames = new Set(
      selectedNeighborhoods.flatMap((h) => h.servingStations.map((s) => s.toLowerCase()))
    );
    return catchZones.filter(
      (z) =>
        allowedStationNames.has(z.station.name.toLowerCase()) ||
        selectedNeighborhoods.some(
          (h) => pointInPolygon(z.station, h.polygon) || haversineKm(z.station, h.center) <= 1.0
        )
    );
  }, [catchZones, selectedNeighborhoods]);

  const isTransitCategory = (cat: PoiCategory) =>
    cat === 'train_station' || cat === 'tram_stop' || cat === 'bus_stop';

  const visiblePois = useMemo(() => {
    const activeSet = new Set(activeCategories);
    if (selectedNeighborhoods.length === 0) {
      return pois.filter((p) => activeSet.has(p.category));
    }

    // When areas are selected, always include train, tram, and bus stops inside/near selected areas prominently
    const pool: PoiItem[] = pois.filter(
      (p) => activeSet.has(p.category) || isTransitCategory(p.category)
    );
    for (const fb of FALLBACK_POIS) {
      if (
        isTransitCategory(fb.category) &&
        !pool.some((p) => p.category === fb.category && haversineKm(p, fb) < 0.06)
      ) {
        pool.push(fb);
      }
    }

    return pool.filter((p) =>
      selectedNeighborhoods.some(
        (h) => pointInPolygon(p, h.polygon) || haversineKm(p, h.center) <= 1.2
      )
    );
  }, [pois, activeCategories, selectedNeighborhoods]);

  return (
    <div className="relative w-full h-full" data-tour="map-canvas">
      {pickMode !== 'none' && (
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] px-4 py-2 rounded-full text-xs font-semibold shadow-lg border"
          style={{
            backgroundColor: 'var(--accent)',
            color: '#ffffff',
            borderColor: 'rgba(255,255,255,0.25)',
          }}
        >
          {pickMode === 'home'
            ? 'Click anywhere on the map to place the home pin'
            : 'Click anywhere on the map to move the office pin'}
        </div>
      )}

      {selectedNeighborhoodIds.length > 0 && pickMode === 'none' && (
        <div
          className="absolute top-3 right-3 z-[1000] flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold shadow-md border"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            borderColor: 'var(--accent)',
          }}
        >
          <span>
            {selectedNeighborhoodIds.length}{' '}
            {selectedNeighborhoodIds.length === 1 ? 'area' : 'areas'} focused
          </span>
          <button
            type="button"
            onClick={onClearSelectedNeighborhoods}
            className="underline cursor-pointer"
            style={{ color: 'var(--accent)' }}
          >
            Show all
          </button>
        </div>
      )}

      <MapContainer
        center={[59.326, 18.045]}
        zoom={12}
        className="w-full h-full"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url={OSM_STANDARD_TILES}
        />

        <MapClickHandler pickMode={pickMode} onMapPick={onMapPick} />
        <MapFlyTo target={flyToTarget} />
        <MapBoundsFit selectedHoods={selectedNeighborhoods} />
        <MapResizeSync />

        {/* Neighborhood Safety Polygons (only selected areas when focused) */}
        {showNeighborhoods &&
          visibleNeighborhoods.map((hood) => {
            const color = safetyColor(hood.safetyTier);
            const isSelected = selectedNeighborhoodIds.includes(hood.id);
            const areaPoiSummary = summarizeAreaPois(hood, pois);
            return (
              <Polygon
                key={hood.id}
                positions={hood.polygon}
                pathOptions={{
                  color,
                  weight: isSelected ? 2.8 : 1.2,
                  opacity: 0.9,
                  fillColor: color,
                  fillOpacity: isSelected ? 0.24 : 0.1,
                }}
                eventHandlers={{
                  click: () => onToggleNeighborhood(hood),
                }}
              >
                <Tooltip sticky>
                  <div className="text-xs font-semibold">{hood.name}</div>
                  <div className="text-[11px]">{hood.safetyLabel}</div>
                </Tooltip>
                <Popup>
                  <div className="space-y-1.5 min-w-[230px] text-xs">
                    <div className="font-bold text-sm">{hood.name}</div>
                    <div className="font-semibold" style={{ color }}>
                      Safety: {hood.safetyLabel}
                    </div>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      <strong>Rationale:</strong> {hood.safetyNote}
                    </p>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      <strong>Dining &amp; Entertainment:</strong> {hood.entertainmentAndDining}
                    </p>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      <strong>Museums &amp; History:</strong> {hood.cultureAndHistory}
                    </p>
                    {areaPoiSummary.length > 0 && (
                      <div className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        <strong>POIs in area:</strong>{' '}
                        {areaPoiSummary.map((p) => `${p.label} (${p.count})`).join(', ')}
                      </div>
                    )}
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Typical rent: {hood.rentRangeSek}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                      {hood.citations.map((c) => (
                        <a
                          key={c.url}
                          href={c.url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline text-[11px] font-medium"
                          style={{ color: 'var(--accent)' }}
                        >
                          {c.label}
                        </a>
                      ))}
                    </div>
                  </div>
                </Popup>
              </Polygon>
            );
          })}

        {/* Commute Catch Zones (scoped to selected areas when focused) */}
        {showCatchZones &&
          visibleCatchZones.map((zone) => (
            <Circle
              key={`zone-${zone.station.id}`}
              center={[zone.station.lat, zone.station.lng]}
              radius={zone.radiusMeters}
              pathOptions={{
                color: theme === 'dark' ? '#38BDF8' : '#1E5B88',
                weight: 1,
                opacity: 0.35,
                fillColor: theme === 'dark' ? '#38BDF8' : '#1E5B88',
                fillOpacity: 0.08,
              }}
            />
          ))}

        {/* Red & Green Metro Lines */}
        {redPolylines.map((coords, i) => (
          <Polyline
            key={`red-branch-${i}`}
            positions={coords}
            pathOptions={{ color: '#D71D24', weight: 4.5, opacity: 0.9 }}
          />
        ))}
        {greenPolylines.map((coords, i) => (
          <Polyline
            key={`green-branch-${i}`}
            positions={coords}
            pathOptions={{ color: '#179D4D', weight: 4.5, opacity: 0.9 }}
          />
        ))}

        {/* Metro Stations (Stockholm T-bana Logo Badges) */}
        {METRO_STATIONS.map((station) => {
          const isReachable = reachableStationIds.has(station.id);
          const lineKind: 'red' | 'green' | 'interchange' =
            station.lines.length > 1
              ? 'interchange'
              : station.lines[0] === 'red'
                ? 'red'
                : 'green';
          const commute = computeCommute(station, office, maxCommuteMinutes);

          return (
            <Marker
              key={station.id}
              position={[station.lat, station.lng]}
              icon={getMetroStationIcon(lineKind, isReachable)}
              zIndexOffset={station.isInterchange ? 650 : isReachable ? 580 : 320}
            >
              <Tooltip direction="top" offset={[0, -6]}>
                <span className="font-semibold text-xs">{station.name}</span>
                <span className="text-[11px] ml-1.5">
                  (~{commute.totalMinutes}m to office)
                </span>
              </Tooltip>
              <Popup>
                <div className="space-y-2 min-w-[210px] text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm">{station.name}</strong>
                    <span className="font-semibold tabular-nums">
                      {commute.totalMinutes} min
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {station.branches.map((b) => (
                      <span
                        key={b}
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                        style={{
                          backgroundColor: b.startsWith('T13') || b.startsWith('T14') ? '#D71D24' : '#179D4D',
                        }}
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {commute.isDirectWalk ? (
                      <div>Direct walk: ~{commute.totalMinutes} min to {office.name}</div>
                    ) : (
                      <>
                        <div>
                          T-bana {station.name} → {commute.destStation?.name}:{' '}
                          <strong>{commute.trainMinutes} min</strong>
                          {commute.transferStation ? ` (via ${commute.transferStation.name})` : ''}
                        </div>
                        <div>
                          {commute.destStation?.name} → {office.name}:{' '}
                          <strong>{commute.walkFromStationMinutes} min walk</strong>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1.5 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <a
                      href={buildGoogleMapsTransitUrl(station, office)}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-semibold"
                      style={{ color: 'var(--accent)' }}
                    >
                      Route to {office.name}
                    </a>
                    <a
                      href="https://sl.se/en"
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                      style={{ color: 'var(--accent)' }}
                    >
                      SL Planner (EN)
                    </a>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={buildQasaAreaUrl(station.name, minRentSek, maxRentSek)}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                      style={{ color: 'var(--accent)' }}
                    >
                      Qasa: {station.name}
                    </a>
                    <a
                      href={buildSamtryggAreaUrl(station.name, station)}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                      style={{ color: 'var(--accent)' }}
                    >
                      Samtrygg: {station.name}
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Active POI Markers (Visual Logo/Icon Badges; Train/Tram/Bus Prominent in Focused Areas) */}
        {visiblePois.map((poi) => {
          const meta = POI_CATEGORY_META[poi.category];
          const websiteUrl = getPoiWebsiteUrl(poi);
          const isTransit = isTransitCategory(poi.category);
          const isProminentTransit = isTransit && selectedNeighborhoods.length > 0;
          return (
            <Marker
              key={poi.id}
              position={[poi.lat, poi.lng]}
              icon={getPoiMarkerIcon(poi.category, isProminentTransit)}
              zIndexOffset={isTransit ? (isProminentTransit ? 500 : 250) : 0}
            >
              {isProminentTransit && (
                <Tooltip direction="top" offset={[0, -14]}>
                  <span className="font-semibold text-xs">{poi.name}</span>
                </Tooltip>
              )}
              <Popup>
                <div className="space-y-1.5 min-w-[190px] text-xs">
                  <div className="font-semibold text-sm">{poi.name}</div>
                  <div
                    className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold"
                    style={{ backgroundColor: `${meta.color}20`, color: meta.color }}
                  >
                    {meta.label}
                  </div>
                  {poi.address && (
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {poi.address}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2.5 pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    {websiteUrl && (
                      <a
                        href={websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline font-semibold"
                        style={{ color: 'var(--accent)' }}
                      >
                        Website (EN)
                      </a>
                    )}
                    <a
                      href={buildOsmUrl(poi)}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                      style={{ color: 'var(--accent)' }}
                    >
                      OpenStreetMap
                    </a>
                    <a
                      href={buildGoogleMapsPlaceUrl(poi)}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                      style={{ color: 'var(--accent)' }}
                    >
                      Google Maps
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Office Marker */}
        <Marker position={[office.lat, office.lng]} icon={officeIcon}>
          <Popup>
            <div className="space-y-1 text-xs">
              <strong className="text-sm">{office.name}</strong>
              <p style={{ color: 'var(--text-secondary)' }}>{office.address}</p>
              <a
                href={`https://www.google.com/maps/search/?api=1&hl=en&query=${encodeURIComponent(office.address)}`}
                target="_blank"
                rel="noreferrer"
                className="underline font-medium"
                style={{ color: 'var(--accent)' }}
              >
                Open in Google Maps
              </a>
            </div>
          </Popup>
        </Marker>

        {/* Saved Home Pins */}
        {homes.map((home) => {
          const commute = computeCommute(home, office, maxCommuteMinutes);
          const isSelected = home.id === selectedHomeId;
          return (
            <Marker
              key={home.id}
              position={[home.lat, home.lng]}
              icon={isSelected ? selectedHomeIcon : homeIcon}
              eventHandlers={{ click: () => onSelectHome(home.id) }}
            >
              <Popup>
                <div className="space-y-1.5 min-w-[200px] text-xs">
                  <div className="font-semibold text-sm">{home.title}</div>
                  <div style={{ color: 'var(--text-muted)' }}>{home.address}</div>
                  <div className="flex items-center gap-2 font-semibold tabular-nums">
                    <span>{commute.totalMinutes} min total</span>
                    {home.rentSek && <span>• {home.rentSek.toLocaleString()} SEK</span>}
                  </div>
                  <div className="text-[11px] space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {commute.isDirectWalk ? (
                      <div>Direct walk to {office.name}: {commute.totalMinutes} min</div>
                    ) : (
                      <>
                        <div>Home → {commute.originStation?.name}: {commute.walkToStationMinutes}m walk</div>
                        <div>T-bana → {commute.destStation?.name}: {commute.trainMinutes}m</div>
                        <div>{commute.destStation?.name} → Office: {commute.walkFromStationMinutes}m walk</div>
                      </>
                    )}
                  </div>
                  <div className="flex gap-3 pt-1">
                    {sanitizeHttpUrl(home.url) && (
                      <a
                        href={sanitizeHttpUrl(home.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="underline font-medium"
                        style={{ color: 'var(--accent)' }}
                      >
                        Open {home.sourceSite}
                      </a>
                    )}
                    <a
                      href={buildGoogleMapsTransitUrl(home, office)}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                      style={{ color: 'var(--accent)' }}
                    >
                      Verify route
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
