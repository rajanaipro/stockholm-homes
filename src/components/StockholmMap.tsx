import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import {
  Circle,
  CircleMarker,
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
  BLUE_LINE_BRANCHES,
  COMMUTER_LINE_BRANCHES,
  GREEN_LINE_BRANCHES,
  METRO_STATION_MAP,
  METRO_STATIONS,
  RED_LINE_BRANCHES,
} from '../data/metro';
import { getStationDetail } from '../data/stationDetails';
import {
  buildQasaAreaUrl,
  buildResidensportalenAreaUrl,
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
import { useLanguage } from '../i18n/LanguageContext';
import {
  buildGoogleMapsPlaceUrl,
  buildOsmUrl,
  getPoiCategoryLabel,
  getPoiCategoryShortLabel,
  getPoiWebsiteUrl,
  getTypicalHoursForPoi,
  POI_CATEGORY_META,
} from '../lib/overpass';
import { getSafetyTierLabel, type LineFilter } from '../lib/areaFilters';
import { getMetroStationIcon, getPoiMarkerIcon } from '../lib/poiIcons';
import { getHomeDisplayName, resolveTransitLinkOrigin, sanitizeHttpUrl } from '../lib/shortlist';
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

const SPOTLIGHT_COLORS = ['#D9822B', '#2563EB', '#7C3AED', '#DB2777', '#059669'];
const UNAVAILABLE_COLOR = '#64748B';

function escapeMarkerHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createSelectedHomeSpotlightIcon(label: string, color: string, isUnavailable: boolean) {
  const safeLabel = escapeMarkerHtml(label);
  const bg = isUnavailable ? UNAVAILABLE_COLOR : color;
  const pulseHtml = isUnavailable
    ? ''
    : `<span class="home-spotlight-pulse" style="border:2.5px solid ${bg};background:${bg}26;"></span>`;

  return L.divIcon({
    className: 'custom-map-badge',
    html: `<div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
      ${pulseHtml}
      <div style="position:absolute;bottom:40px;left:50%;transform:translateX(-50%);white-space:nowrap;max-width:170px;overflow:hidden;text-overflow:ellipsis;background:${bg};color:#fff;font-weight:700;font-size:11px;line-height:1.2;padding:3px 8px;border-radius:9999px;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.28);pointer-events:none;">${safeLabel}</div>
      <div style="position:relative;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:${bg};color:#fff;font-weight:800;font-size:15px;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35);">${isUnavailable ? '×' : '★'}</div>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

const officeIcon = createDivBadgeIcon('#1E5B88', 'C', '#ffffff');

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

function MapSelectedHomesFit({
  homes,
  selectedHomeIds,
  office,
  maxCommuteMinutes,
}: {
  homes: SavedHome[];
  selectedHomeIds: string[];
  office: OfficeLocation;
  maxCommuteMinutes: number;
}) {
  const map = useMap();
  const selectionKey = selectedHomeIds.join('|');
  useEffect(() => {
    if (selectedHomeIds.length === 0) return;
    const selected = homes.filter(
      (h) => selectedHomeIds.includes(h.id) && Number.isFinite(h.lat) && Number.isFinite(h.lng)
    );
    if (selected.length === 0) return;

    const points: [number, number][] = selected.map((h) => [h.lat, h.lng]);
    if (selected.length <= 3) {
      for (const h of selected) {
        const commute = computeCommute(h, office, maxCommuteMinutes);
        if (!commute.isDirectWalk && commute.originStation) {
          points.push([commute.originStation.lat, commute.originStation.lng]);
        }
      }
    }
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, {
      padding: [64, 64],
      maxZoom: selected.length === 1 ? 15 : 14,
      animate: true,
    });
  }, [map, selectionKey, homes, office, maxCommuteMinutes, selectedHomeIds]);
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
  selectedHomeIds: string[];
  selectedNeighborhoodIds: string[];
  filteredNeighborhoodIds?: string[];
  hasActiveSuburbFilter?: boolean;
  activeLineFilter?: LineFilter;
  flyToTarget: LatLng | null;
  pickMode: 'none' | 'home' | 'office';
  onMapPick: (coords: LatLng) => void;
  onSelectHome?: (id: string) => void;
  onToggleNeighborhood: (hood: Neighborhood) => void;
  onClearSelectedNeighborhoods: () => void;
  onResetSuburbFilters?: () => void;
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
  selectedHomeIds,
  selectedNeighborhoodIds,
  filteredNeighborhoodIds,
  hasActiveSuburbFilter = false,
  activeLineFilter = 'all',
  flyToTarget,
  pickMode,
  onMapPick,
  onToggleNeighborhood,
  onClearSelectedNeighborhoods,
  onResetSuburbFilters,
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

  const bluePolylines = useMemo(
    () =>
      BLUE_LINE_BRANCHES.map((branch) =>
        branch
          .map((id) => METRO_STATION_MAP[id])
          .filter(Boolean)
          .map((s) => [s.lat, s.lng] as [number, number])
      ),
    []
  );

  const commuterPolylines = useMemo(
    () =>
      COMMUTER_LINE_BRANCHES.map((branch) =>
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

  const filteredNeighborhoods = useMemo(() => {
    if (!hasActiveSuburbFilter) return NEIGHBORHOODS;
    const allowed = new Set(filteredNeighborhoodIds ?? []);
    return NEIGHBORHOODS.filter((h) => allowed.has(h.id));
  }, [hasActiveSuburbFilter, filteredNeighborhoodIds]);

  const { lang, localizeNeighborhood, localizeStationDetail, t } = useLanguage();
  const activeFocusNeighborhoods = useMemo(() => {
    if (selectedNeighborhoods.length > 0) return selectedNeighborhoods;
    if (hasActiveSuburbFilter) return filteredNeighborhoods;
    return [];
  }, [selectedNeighborhoods, hasActiveSuburbFilter, filteredNeighborhoods]);

  const visibleNeighborhoods = useMemo(() => {
    if (selectedNeighborhoods.length > 0) return selectedNeighborhoods;
    if (hasActiveSuburbFilter) return filteredNeighborhoods;
    return NEIGHBORHOODS;
  }, [selectedNeighborhoods, hasActiveSuburbFilter, filteredNeighborhoods]);

  const visibleCatchZones = useMemo(() => {
    let zones = catchZones;
    if (activeLineFilter !== 'all') {
      zones = zones.filter((z) => z.station.lines.includes(activeLineFilter));
    }
    if (activeFocusNeighborhoods.length === 0 && !hasActiveSuburbFilter) return zones;
    const allowedStationNames = new Set(
      activeFocusNeighborhoods.flatMap((h) => h.servingStations.map((s) => s.toLowerCase()))
    );
    return zones.filter(
      (z) =>
        allowedStationNames.has(z.station.name.toLowerCase()) ||
        activeFocusNeighborhoods.some(
          (h) => pointInPolygon(z.station, h.polygon) || haversineKm(z.station, h.center) <= 1.0
        )
    );
  }, [catchZones, activeLineFilter, activeFocusNeighborhoods, hasActiveSuburbFilter]);

  const isTransitCategory = (cat: PoiCategory) =>
    cat === 'train_station' || cat === 'tram_stop' || cat === 'bus_stop' || cat === 'ferry';

  const visiblePois = useMemo(() => {
    const activeSet = new Set(activeCategories);
    if (activeFocusNeighborhoods.length === 0 && !hasActiveSuburbFilter) {
      return pois.filter((p) => activeSet.has(p.category));
    }
    if (activeFocusNeighborhoods.length === 0) {
      return [];
    }

    // When areas are selected or filtered, include transit stops inside/near active areas prominently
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
      activeFocusNeighborhoods.some(
        (h) => pointInPolygon(p, h.polygon) || haversineKm(p, h.center) <= 1.2
      )
    );
  }, [pois, activeCategories, activeFocusNeighborhoods, hasActiveSuburbFilter]);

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
            ? t('map.pickHomeBanner')
            : t('map.pickOfficeBanner')}
        </div>
      )}

      {(selectedNeighborhoodIds.length > 0 || hasActiveSuburbFilter) && pickMode === 'none' && (
        <div
          className="absolute top-3 right-3 z-[1000] flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold shadow-md border"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            borderColor: 'var(--accent)',
          }}
        >
          <span>
            {selectedNeighborhoodIds.length > 0
              ? t('map.focusedAreasCount', {
                  count: selectedNeighborhoodIds.length,
                  word:
                    selectedNeighborhoodIds.length === 1
                      ? t('map.areaSingular')
                      : t('map.areaPlural'),
                })
              : t('map.filteredAreasCount', {
                  count: visibleNeighborhoods.length,
                  word:
                    visibleNeighborhoods.length === 1
                      ? t('map.areaSingular')
                      : t('map.areaPlural'),
                })}
          </span>
          {selectedNeighborhoodIds.length > 0 ? (
            <button
              type="button"
              onClick={onClearSelectedNeighborhoods}
              className="underline cursor-pointer"
              style={{ color: 'var(--accent)' }}
            >
              {t('map.showAll')}
            </button>
          ) : (
            onResetSuburbFilters && (
              <button
                type="button"
                onClick={onResetSuburbFilters}
                className="underline cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                {t('map.resetFilters')}
              </button>
            )
          )}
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
        <MapBoundsFit selectedHoods={activeFocusNeighborhoods} />
        <MapSelectedHomesFit
          homes={homes}
          selectedHomeIds={selectedHomeIds}
          office={office}
          maxCommuteMinutes={maxCommuteMinutes}
        />
        <MapResizeSync />

        {/* Suburb Zone Contours (scoped to selected or filtered areas when active) */}
        {showNeighborhoods &&
          visibleNeighborhoods.map((rawHood) => {
            const hood = localizeNeighborhood(rawHood);
            const color = safetyColor(hood.safetyTier);
            const isSelected = selectedNeighborhoodIds.includes(hood.id);
            const areaPoiSummary = summarizeAreaPois(hood, pois);
            return (
              <Polygon
                key={hood.id}
                positions={hood.polygon}
                pathOptions={{
                  color,
                  weight: isSelected ? 2.8 : hasActiveSuburbFilter ? 2.2 : 1.2,
                  opacity: 0.9,
                  fillColor: color,
                  fillOpacity: isSelected ? 0.24 : hasActiveSuburbFilter ? 0.2 : 0.1,
                }}
                eventHandlers={{
                  click: () => onToggleNeighborhood(hood),
                }}
              >
                <Tooltip sticky>
                  <div className="text-xs font-semibold">{hood.name}</div>
                  <div className="text-[11px]">{getSafetyTierLabel(hood.safetyTier, lang)}</div>
                </Tooltip>
                <Popup>
                  <div className="space-y-1.5 min-w-[230px] text-xs">
                    <div className="font-bold text-sm">{hood.name}</div>
                    <div className="font-semibold" style={{ color }}>
                      {getSafetyTierLabel(hood.safetyTier, lang)}
                    </div>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {hood.safetyNote}
                    </p>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      <strong>
                        {t('areas.winterCommute')} ({hood.weatherCommute.label}):
                      </strong>{' '}
                      {hood.weatherCommute.tip}
                    </p>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      <strong>{t('areas.dining')}:</strong> {hood.entertainmentAndDining}
                    </p>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      <strong>{t('areas.culture')}:</strong> {hood.cultureAndHistory}
                    </p>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      <strong>{t('areas.shopping')}:</strong> {hood.shopping}
                    </p>
                    {areaPoiSummary.length > 0 && (
                      <div className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        <strong>{t('map.poisInArea')}</strong>{' '}
                        {areaPoiSummary
                          .map((p) => `${getPoiCategoryShortLabel(p.category, lang)} (${p.count})`)
                          .join(', ')}
                      </div>
                    )}
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {t('areas.typicalRent')}: {hood.rentRangeSek}
                    </div>
                    <div className="space-y-1 pt-1.5 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                          {t('areas.rentals')}:
                        </span>
                        <a
                          href={buildQasaAreaUrl(hood.searchAreaQuery, minRentSek, maxRentSek, lang)}
                          target="_blank"
                          rel="noreferrer"
                          className="underline font-semibold"
                          style={{ color: 'var(--accent)' }}
                        >
                          Qasa
                        </a>
                        <a
                          href={buildSamtryggAreaUrl(hood.searchAreaQuery, hood.center)}
                          target="_blank"
                          rel="noreferrer"
                          className="underline font-semibold"
                          style={{ color: 'var(--accent)' }}
                        >
                          Samtrygg
                        </a>
                        <a
                          href={buildResidensportalenAreaUrl(hood.searchAreaQuery)}
                          target="_blank"
                          rel="noreferrer"
                          className="underline font-semibold"
                          style={{ color: 'var(--accent)' }}
                        >
                          Residensportalen
                        </a>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                          {t('areas.sources')}:
                        </span>
                        {hood.citations
                          .filter((c) => !c.url.includes('qasa.se'))
                          .map((c) => (
                            <a
                              key={c.url}
                              href={c.url}
                              target="_blank"
                              rel="noreferrer"
                              className="underline"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {c.label.split('—')[0].trim()}
                            </a>
                          ))}
                      </div>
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

        {/* Red, Green & Blue Metro Lines (dimmed if another line is filtered) */}
        {redPolylines.map((coords, i) => (
          <Polyline
            key={`red-branch-${i}`}
            positions={coords}
            pathOptions={{
              color: '#D71D24',
              weight: activeLineFilter === 'red' ? 5.5 : activeLineFilter === 'all' ? 4.5 : 2.5,
              opacity: activeLineFilter === 'all' || activeLineFilter === 'red' ? 0.92 : 0.18,
            }}
          />
        ))}
        {greenPolylines.map((coords, i) => (
          <Polyline
            key={`green-branch-${i}`}
            positions={coords}
            pathOptions={{
              color: '#179D4D',
              weight: activeLineFilter === 'green' ? 5.5 : activeLineFilter === 'all' ? 4.5 : 2.5,
              opacity: activeLineFilter === 'all' || activeLineFilter === 'green' ? 0.92 : 0.18,
            }}
          />
        ))}
        {bluePolylines.map((coords, i) => (
          <Polyline
            key={`blue-branch-${i}`}
            positions={coords}
            pathOptions={{
              color: '#0079C2',
              weight: activeLineFilter === 'blue' ? 5.5 : activeLineFilter === 'all' ? 4.5 : 2.5,
              opacity: activeLineFilter === 'all' || activeLineFilter === 'blue' ? 0.92 : 0.18,
            }}
          />
        ))}
        {commuterPolylines.map((coords, i) => (
          <Polyline
            key={`commuter-branch-${i}`}
            positions={coords}
            pathOptions={{
              color: '#BE185D',
              weight: activeLineFilter === 'commuter' ? 5 : activeLineFilter === 'all' ? 3.5 : 2,
              opacity: activeLineFilter === 'all' || activeLineFilter === 'commuter' ? 0.86 : 0.16,
              dashArray: '8 5',
            }}
          />
        ))}

        {/* Metro Stations (Stockholm T-bana Logo Badges) */}
        {METRO_STATIONS.map((station) => {
          const isReachable = reachableStationIds.has(station.id);
          const matchesLine =
            activeLineFilter === 'all' || station.lines.includes(activeLineFilter);
          const matchesFocusArea =
            activeFocusNeighborhoods.length === 0 ||
            activeFocusNeighborhoods.some(
              (h) =>
                h.servingStations.some((s) => s.toLowerCase() === station.name.toLowerCase()) ||
                pointInPolygon(station, h.polygon) ||
                haversineKm(station, h.center) <= 1.0
            );
          const isHighlightedStation = matchesLine && matchesFocusArea;
          const lineKind: 'red' | 'green' | 'blue' | 'commuter' | 'interchange' =
            station.lines.length > 1
              ? 'interchange'
              : station.lines[0] === 'red'
                ? 'red'
                : station.lines[0] === 'blue'
                  ? 'blue'
                  : station.lines[0] === 'commuter'
                    ? 'commuter'
                    : 'green';
          const commute = computeCommute(station, office, maxCommuteMinutes);
          const rawStationDetail = getStationDetail(station);
          const stationDetail = rawStationDetail ? localizeStationDetail(rawStationDetail) : undefined;

          return (
            <Marker
              key={station.id}
              position={[station.lat, station.lng]}
              icon={getMetroStationIcon(lineKind, isHighlightedStation && isReachable)}
              zIndexOffset={
                isHighlightedStation
                  ? station.isInterchange
                    ? 650
                    : isReachable
                      ? 600
                      : 420
                  : 150
              }
            >
              <Tooltip direction="top" offset={[0, -6]}>
                <span className="font-semibold text-xs">{station.name}</span>
                <span className="text-[11px] ml-1.5">
                  {t('map.tooltipCommute', {
                    min: commute.totalMinutes,
                    hub: office.name === 'Centralen' ? 'T-Centralen' : office.name,
                  })}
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
                          backgroundColor:
                            b.startsWith('T13') || b.startsWith('T14')
                              ? '#D71D24'
                              : b.startsWith('T10') || b.startsWith('T11')
                                ? '#0079C2'
                                : b.startsWith('4')
                                  ? '#BE185D'
                                  : '#179D4D',
                        }}
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {commute.isDirectWalk ? (
                      <div>{t('map.directWalk', { min: commute.totalMinutes, hub: office.name })}</div>
                    ) : (
                      <>
                        <div>
                          {t('map.tbanaRoute', {
                            from: station.name,
                            to: commute.destStation?.name ?? '',
                          })}
                          <strong>{commute.trainMinutes} min</strong>
                          {commute.transferStation
                            ? t('shortlist.viaTransfer', { station: commute.transferStation.name })
                            : ''}
                        </div>
                        <div>
                          {commute.destStation?.name} → {office.name}:{' '}
                          <strong>{t('map.walkMinLabel', { min: commute.walkFromStationMinutes })}</strong>
                        </div>
                      </>
                    )}
                  </div>
                  {stationDetail && (
                    <div
                      className="text-[11px] space-y-0.5 pt-1 border-t"
                      style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div>
                        <strong>{t('map.exits')}</strong> {stationDetail.entrances.join(' · ')}
                      </div>
                      <div>
                        <strong>{t('map.amenities')}</strong> {stationDetail.amenities.slice(0, 3).join(', ')}
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1.5 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <a
                      href={buildGoogleMapsTransitUrl(station, office)}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-semibold"
                      style={{ color: 'var(--accent)' }}
                    >
                      {t('map.routeToOffice', { hub: office.name })}
                    </a>
                    <a
                      href={lang === 'sv' ? 'https://sl.se/' : 'https://sl.se/en'}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                      style={{ color: 'var(--accent)' }}
                    >
                      {t('map.slPlanner')}
                    </a>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={buildQasaAreaUrl(station.name, minRentSek, maxRentSek, lang)}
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
                    <a
                      href={buildResidensportalenAreaUrl(station.name)}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                      style={{ color: 'var(--accent)' }}
                    >
                      Residensportalen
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
          const websiteUrl = getPoiWebsiteUrl(poi, lang);
          const displayHours = poi.openingHours ?? getTypicalHoursForPoi(poi, lang) ?? poi.typicalHours;
          const isTransit = isTransitCategory(poi.category);
          const isProminentTransit =
            isTransit && (activeFocusNeighborhoods.length > 0 || hasActiveSuburbFilter);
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
                    {getPoiCategoryLabel(poi.category, lang)}
                  </div>
                  {poi.address && (
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {poi.address}
                    </div>
                  )}
                  {displayHours && (
                    <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      <strong>{t('map.openingHours')}</strong> {displayHours}
                    </div>
                  )}
                  {poi.highlights && (
                    <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      {poi.highlights}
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
                        {t('map.website')}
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
                {t('map.openInGoogleMaps')}
              </a>
            </div>
          </Popup>
        </Marker>

        {/* Saved Home Pins & Selected Spotlight Overlays (only checked homes appear on map) */}
        {homes.map((home) => {
          if (!Number.isFinite(home.lat) || !Number.isFinite(home.lng)) return null;
          const selectedIndex = selectedHomeIds.indexOf(home.id);
          if (selectedIndex < 0) return null;

          const commute = computeCommute(home, office, maxCommuteMinutes);
          const isUnavailable = home.status === 'Not available';
          const spotlightColor = isUnavailable
            ? UNAVAILABLE_COLOR
            : SPOTLIGHT_COLORS[selectedIndex % SPOTLIGHT_COLORS.length];
          const displayName = getHomeDisplayName(home);
          const markerIcon = createSelectedHomeSpotlightIcon(
            displayName,
            spotlightColor,
            isUnavailable
          );
          const transitOrigin = resolveTransitLinkOrigin(home, commute.originStation);

          return (
            <div key={home.id}>
              <Circle
                center={[home.lat, home.lng]}
                radius={500}
                interactive={false}
                pathOptions={{
                  color: spotlightColor,
                  weight: 1.5,
                  dashArray: '4 4',
                  fillColor: spotlightColor,
                  fillOpacity: 0.08,
                }}
              />
              {!commute.isDirectWalk && commute.originStation && (
                <>
                  <Polyline
                    positions={[
                      [home.lat, home.lng],
                      [commute.originStation.lat, commute.originStation.lng],
                    ]}
                    pathOptions={{
                      color: spotlightColor,
                      weight: 3,
                      dashArray: '6 6',
                      opacity: 0.9,
                    }}
                  >
                    <Tooltip sticky>
                      {t('map.walkToStation', {
                        min: commute.walkToStationMinutes,
                        station: commute.originStation.name,
                      })}
                    </Tooltip>
                  </Polyline>
                  <CircleMarker
                    center={[commute.originStation.lat, commute.originStation.lng]}
                    radius={9}
                    interactive={false}
                    pathOptions={{
                      color: spotlightColor,
                      weight: 2.5,
                      fillColor: spotlightColor,
                      fillOpacity: 0.2,
                    }}
                  />
                </>
              )}

              <Marker
                position={[home.lat, home.lng]}
                icon={markerIcon}
                zIndexOffset={1000 + selectedIndex}
              >
                <Popup>
                  <div className="space-y-1.5 min-w-[200px] text-xs">
                    <div className="flex items-center gap-1.5">
                      <div className="font-semibold text-sm">{displayName}</div>
                      {isUnavailable && (
                        <span
                          className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: 'rgba(100, 116, 139, 0.16)', color: '#64748B' }}
                        >
                          {t('shortlist.status.Not available')}
                        </span>
                      )}
                    </div>
                    <div style={{ color: 'var(--text-muted)' }}>{home.address}</div>
                    <div className="flex items-center gap-2 font-semibold tabular-nums">
                      <span>{t('shortlist.totalMin', { min: commute.totalMinutes })}</span>
                      {home.rentSek && <span>• {home.rentSek.toLocaleString()} {t('filters.rentCurrency')}</span>}
                    </div>
                    <div className="text-[11px] space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {commute.isDirectWalk ? (
                        <div>{t('shortlist.directWalk', { hub: office.name })} {commute.totalMinutes} min</div>
                      ) : (
                        <>
                          <div>
                            {t('compare.walkHomeToStation', {
                              station: commute.originStation?.name ?? '',
                              min: commute.walkToStationMinutes,
                            })}
                          </div>
                          <div>
                            {t('compare.trainToStation', {
                              station: commute.destStation?.name ?? '',
                              min: commute.trainMinutes,
                            })}
                          </div>
                          <div>
                            {t('compare.walkStationToOffice', {
                              station: commute.destStation?.name ?? '',
                              min: commute.walkFromStationMinutes,
                            })}
                          </div>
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
                          {t('map.openSite', { site: home.sourceSite })}
                        </a>
                      )}
                      {transitOrigin && (
                        <a
                          href={buildGoogleMapsTransitUrl(transitOrigin, office, lang)}
                          target="_blank"
                          rel="noreferrer"
                          className="underline font-medium"
                          style={{ color: 'var(--accent)' }}
                        >
                          {t('shortlist.verifyRoute')}
                        </a>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            </div>
          );
        })}
      </MapContainer>
    </div>
  );
}
