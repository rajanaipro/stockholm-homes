import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  Marker,
  Popup,
  setWorkerUrl,
} from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import {
  Compass,
  ExternalLink,
  Loader2,
  Map as MapIcon,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Satellite,
  Sun,
} from 'lucide-react';
import { FALLBACK_POIS } from '../data/fallbackPois';
import { AVAILABLE_3D_FLYBY_IDS } from '../data/flybyManifest';
import { METRO_STATIONS } from '../data/metro';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import { TRANSLATIONS } from '../i18n/translations';
import { loadAllCachedPois, loadCachedWeather } from '../lib/dataCache';
import {
  buildOsmUrl,
  fetchPoisWithFallback,
  getPoiCategoryLabel,
  POI_CATEGORY_META,
} from '../lib/overpass';
import { buildGoogleStreetViewUrl, getHomeDisplayName, loadShortlist } from '../lib/shortlist';
import { fetchStockholmWeather } from '../lib/weather';
import type { Language, PoiCategory, PoiItem, SavedHome } from '../types';
import { CameraMovePad } from './CameraMovePad';
import { registerStockholmFacadeTextures } from './facadeTextures';
import { FlybyController, type FlybyMode, type FlybySpeed } from './flybyController';
import { FreeMoveController } from './freeMoveController';
import type {
  FeaturedFlybyPoi,
  GroundMode,
  Scene3DLayers,
  SeasonMode,
  Suburb3DBundle,
} from './flybyTypes';
import {
  buildBuildingsGeoJson,
  buildFlybyStopsWithPois,
  buildGoogleEarth3dUrl,
  computePoiProximityStyle,
  filterPoisForBounds,
  getFeaturedSlotLabel,
  getSeason3DPalette,
  haversineMeters,
  inferSeasonFromWeather,
  isWebGlAvailable,
  parsePoiCategoriesParam,
} from './flybyUtils';
import { Layers3DOverlay } from './Layers3DOverlay';
import { ThreeOverlayLayer } from './ThreeOverlayLayer';

const OPENFREEMAP_LIBERTY_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const AWS_TERRARIUM_TILES =
  'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const ESRI_SATELLITE_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

const SPEED_OPTIONS: FlybySpeed[] = [0.5, 1, 1.5, 2];

if (typeof window !== 'undefined') {
  setWorkerUrl(new URL(maplibreWorkerUrl, window.location.href).href);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function createPoiSvgElement(category: PoiCategory): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '11');
  svg.setAttribute('height', '11');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.4');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const addPath = (d: string) => {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  };

  if (
    category === 'ica' ||
    category === 'hemkop' ||
    category === 'coop' ||
    category === 'other_grocer' ||
    category === 'mall'
  ) {
    addPath('M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z');
    addPath('M3 6h18');
    addPath('M16 10a4 4 0 0 1-8 0');
  } else if (category === 'gym') {
    addPath('m6.5 6.5 11 11');
    addPath('m21 21-1-1');
    addPath('m3 3 1 1');
    addPath('m18 22 4-4');
    addPath('m2 6 4-4');
  } else if (category === 'park') {
    addPath('m12 3-5 7h3l-4 7h12l-4-7h3Z');
    addPath('M12 17v4');
  } else if (category === 'pub_restaurant') {
    addPath('M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2');
    addPath('M7 2v20');
    addPath('M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7');
  } else if (category === 'train_station' || category === 'tram_stop' || category === 'bus_stop') {
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('width', '16');
    rect.setAttribute('height', '16');
    rect.setAttribute('x', '4');
    rect.setAttribute('y', '3');
    rect.setAttribute('rx', '2');
    svg.appendChild(rect);
    addPath('M4 11h16');
    addPath('m8 19-2 3');
    addPath('m18 22-2-3');
  } else if (category === 'pharmacy' || category === 'clinic' || category === 'hospital') {
    addPath('M12 5v14');
    addPath('M5 12h14');
  } else if (category === 'salon') {
    const c1 = document.createElementNS(SVG_NS, 'circle');
    c1.setAttribute('cx', '6');
    c1.setAttribute('cy', '6');
    c1.setAttribute('r', '3');
    svg.appendChild(c1);
    const c2 = document.createElementNS(SVG_NS, 'circle');
    c2.setAttribute('cx', '6');
    c2.setAttribute('cy', '18');
    c2.setAttribute('r', '3');
    svg.appendChild(c2);
    addPath('M20 4 8.12 15.88');
    addPath('M14.47 14.48 20 20');
    addPath('M8.12 8.12 12 12');
  } else if (category === 'museum_historic') {
    addPath('M3 21h18');
    addPath('M5 21V9');
    addPath('M10 21V9');
    addPath('M14 21V9');
    addPath('M19 21V9');
    addPath('M2 9h20L12 3 2 9Z');
  } else if (category === 'library') {
    addPath('M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z');
    addPath('M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z');
  } else if (category === 'cinema') {
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('width', '18');
    rect.setAttribute('height', '18');
    rect.setAttribute('x', '3');
    rect.setAttribute('y', '3');
    rect.setAttribute('rx', '2');
    svg.appendChild(rect);
    addPath('M7 3v18');
    addPath('M17 3v18');
    addPath('M3 12h18');
  } else {
    addPath('M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z');
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', '12');
    c.setAttribute('cy', '10');
    c.setAttribute('r', '3');
    svg.appendChild(c);
  }
  return svg;
}

function getInitialParams() {
  const params = new URLSearchParams(window.location.search);
  const suburb = params.get('suburb') || 'sodermalm';
  const rawLang = params.get('lang') || window.localStorage.getItem('stockholm_explorer_lang');
  const lang: Language = rawLang === 'sv' ? 'sv' : 'en';
  const rawTheme = params.get('theme') || window.localStorage.getItem('stockholm_theme');
  const theme: 'light' | 'dark' = rawTheme === 'dark' ? 'dark' : 'light';
  const initialPois = parsePoiCategoriesParam(params.get('pois'));
  return { suburb, lang, theme, initialPois };
}

export function Explorer3DApp() {
  const initial = useMemo(() => getInitialParams(), []);
  const [lang, setLang] = useState<Language>(initial.lang);
  const [theme, setTheme] = useState<'light' | 'dark'>(initial.theme);
  const [groundMode, setGroundMode] = useState<GroundMode>('satellite');
  const [season, setSeason] = useState<SeasonMode>('summer');
  const [bundle, setBundle] = useState<Suburb3DBundle | null>(null);
  const [bundleError, setBundleError] = useState(false);
  const [loadingScene, setLoadingScene] = useState(true);
  const [webglOk] = useState(() => isWebGlAvailable());

  const [playMode, setPlayMode] = useState<FlybyMode>('playing');
  const [speed, setSpeed] = useState<FlybySpeed>(1);
  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [layersOpen, setLayersOpen] = useState(false);

  const [layers, setLayers] = useState<Scene3DLayers>({
    highlights: true,
    buildings: true,
    trees: true,
    stations: true,
    shortlist: true,
    boundary: true,
  });

  const [activeCategories, setActiveCategories] = useState<PoiCategory[]>(initial.initialPois);
  const [allPois, setAllPois] = useState<PoiItem[]>(FALLBACK_POIS);
  const [poiStatus, setPoiStatus] = useState<'idle' | 'loading' | 'ready'>('idle');
  const [savedHomes] = useState<SavedHome[]>(() => loadShortlist());

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const threeLayerRef = useRef<ThreeOverlayLayer | null>(null);
  const controllerRef = useRef<FlybyController | null>(null);
  const freeMoveRef = useRef<FreeMoveController | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const poiMarkersRef = useRef<Array<{ poi: PoiItem; badgeEl: HTMLButtonElement; labelEl: HTMLSpanElement }>>([]);
  const wasPlayingBeforeLayersRef = useRef(false);

  const tr = useCallback(
    (key: keyof (typeof TRANSLATIONS)['en']) => {
      return TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;
    },
    [lang]
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
  }, [theme, lang]);

  const neighborhood = useMemo(
    () =>
      NEIGHBORHOODS.find((n) => n.id === initial.suburb) ??
      NEIGHBORHOODS.find((n) => n.id === 'sodermalm')!,
    [initial.suburb]
  );

  useEffect(() => {
    document.title = `${neighborhood.name} — ${tr('flyby3d.title')} | Stockholm Explorer`;
  }, [neighborhood.name, tr]);

  // Load 3D bundle, weather season, and cached POIs
  useEffect(() => {
    let cancelled = false;

    if (!AVAILABLE_3D_FLYBY_IDS.has(neighborhood.id)) {
      setBundleError(true);
      setLoadingScene(false);
    } else {
      fetch(`./3d/${encodeURIComponent(neighborhood.id)}.json`)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json() as Promise<Suburb3DBundle>;
        })
        .then((data) => {
          if (!cancelled) setBundle(data);
        })
        .catch(() => {
          if (!cancelled) {
            setBundleError(true);
            setLoadingScene(false);
          }
        });
    }

    loadCachedWeather()
      .then((cached) => cached ?? fetchStockholmWeather())
      .then((w) => {
        if (!cancelled && w) {
          setSeason(inferSeasonFromWeather(w));
        }
      })
      .catch(() => {});

    loadAllCachedPois(lang)
      .then((cached) => {
        if (cancelled || cached.length === 0) return;
        setAllPois((prev) => {
          const map = new Map<string, PoiItem>();
          for (const p of prev) map.set(p.id, p);
          for (const p of cached) map.set(p.id, p);
          return Array.from(map.values());
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [neighborhood.id, lang]);

  // Fetch uncached POI categories when toggled on
  useEffect(() => {
    if (activeCategories.length === 0) return;
    let cancelled = false;
    setPoiStatus('loading');
    fetchPoisWithFallback(activeCategories)
      .then((res) => {
        if (cancelled) return;
        setAllPois((prev) => {
          const map = new Map<string, PoiItem>();
          for (const p of prev) map.set(p.id, p);
          for (const p of res.pois) map.set(p.id, p);
          return Array.from(map.values());
        });
        setPoiStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setPoiStatus('ready');
      });
    return () => {
      cancelled = true;
    };
  }, [activeCategories]);

  // Initialize MapLibre + Terrain + Esri Satellite + Facade Textures + Shadows + Three.js Overlay
  useEffect(() => {
    if (!webglOk || !bundle || !mapContainerRef.current) return;

    const firstStop = bundle.stops[0];
    const map = new MapLibreMap({
      container: mapContainerRef.current,
      style: OPENFREEMAP_LIBERTY_STYLE,
      center: firstStop ? firstStop.center : bundle.center,
      zoom: firstStop ? firstStop.zoom : 16.3,
      pitch: firstStop ? firstStop.pitch : 71,
      bearing: firstStop ? firstStop.bearing : 145,
      minZoom: 12,
      maxZoom: 19.5,
      maxPitch: 82,
      scrollZoom: true,
      doubleClickZoom: true,
      touchZoomRotate: true,
    });
    mapRef.current = map;

    let lastProximityMs = 0;

    const updatePoiProximity = () => {
      const c = map.getCenter();
      const camCenter: [number, number] = [c.lng, c.lat];
      for (const item of poiMarkersRef.current) {
        const dist = haversineMeters(camCenter, [item.poi.lng, item.poi.lat]);
        const style = computePoiProximityStyle(dist);
        item.badgeEl.style.transform = `scale(${style.scale})`;
        item.badgeEl.style.opacity = String(style.opacity);
        item.badgeEl.style.pointerEvents = style.opacity > 0.08 ? 'auto' : 'none';
        item.labelEl.style.opacity = String(style.labelOpacity);
      }
    };

    const scheduleProximityUpdate = () => {
      const now = performance.now();
      if (now - lastProximityMs < 80) return;
      lastProximityMs = now;
      updatePoiProximity();
    };

    map.on('move', scheduleProximityUpdate);

    map.on('style.load', () => {
      // 1. Real 3D terrain hills via AWS Terrarium
      if (!map.getSource('aws-terrarium')) {
        map.addSource('aws-terrarium', {
          type: 'raster-dem',
          tiles: [AWS_TERRARIUM_TILES],
          tileSize: 256,
          encoding: 'terrarium',
          maxzoom: 15,
        });
      }
      map.setTerrain({ source: 'aws-terrarium', exaggeration: 1.0 });

      // 2. Sky & directional golden-hour Nordic sunlight
      const palette = getSeason3DPalette(season);
      map.setSky({
        'sky-color': palette.skyColor,
        'sky-horizon-blend': 0.5,
        'horizon-color': palette.horizonColor,
        'horizon-fog-blend': 0.65,
        'fog-color': palette.fogColor,
        'fog-ground-blend': palette.fogBlend,
      });
      map.setLight({
        anchor: 'viewport',
        color: palette.sunColor,
        intensity: 0.55,
        position: [1.35, 195, 36],
      });

      // 3. Register procedural Stockholm architectural facade textures (windows + cornices)
      registerStockholmFacadeTextures(map, season);

      // 4. Esri Aerial Satellite ground draped under labels
      const styleLayers = (map.getStyle().layers ?? []) as Array<{
        id: string;
        type: string;
        layout?: Record<string, unknown>;
      }>;
      const firstLabelLayer = styleLayers.find(
        (l) => l.type === 'symbol' && l.layout && 'text-field' in l.layout
      )?.id;

      for (const layer of styleLayers) {
        if (layer.type === 'fill-extrusion') {
          map.setLayoutProperty(layer.id, 'visibility', 'none');
        }
      }

      if (!map.getSource('esri-satellite')) {
        map.addSource('esri-satellite', {
          type: 'raster',
          tiles: [ESRI_SATELLITE_TILES],
          tileSize: 256,
          maxzoom: 19,
          attribution: 'Esri, Maxar, Earthstar Geographics',
        });
      }
      if (!map.getLayer('esri-satellite-layer')) {
        map.addLayer(
          {
            id: 'esri-satellite-layer',
            type: 'raster',
            source: 'esri-satellite',
            layout: {
              visibility: groundMode === 'satellite' ? 'visible' : 'none',
            },
            paint: {
              'raster-opacity': 0.94,
              'raster-saturation': season === 'winter' ? -0.35 : 0.06,
            },
          },
          firstLabelLayer
        );
      }

      // 5. Suburb boundary ring
      const boundaryCoords = neighborhood.polygon.map(([lat, lng]) => [lng, lat]);
      map.addSource('suburb-boundary', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: boundaryCoords },
        },
      });
      map.addLayer(
        {
          id: 'suburb-boundary-line',
          type: 'line',
          source: 'suburb-boundary',
          layout: {
            visibility: layers.boundary ? 'visible' : 'none',
          },
          paint: {
            'line-color': '#38BDF8',
            'line-width': 2.5,
            'line-dasharray': [3, 2],
            'line-opacity': 0.88,
          },
        },
        firstLabelLayer
      );

      // 6. Cast Building Sun Shadows + Textured Colored Stockholm 3D Buildings
      map.addSource('sodermalm-buildings', {
        type: 'geojson',
        data: buildBuildingsGeoJson(bundle, season),
      });

      map.addLayer(
        {
          id: 'sodermalm-building-shadows',
          type: 'fill',
          source: 'sodermalm-buildings',
          minzoom: 13.5,
          layout: {
            visibility: layers.buildings ? 'visible' : 'none',
          },
          paint: {
            'fill-color': '#0f172a',
            'fill-opacity': 0.24,
            'fill-translate': [6, 9],
          },
        },
        firstLabelLayer
      );

      map.addLayer(
        {
          id: 'sodermalm-buildings-3d',
          type: 'fill-extrusion',
          source: 'sodermalm-buildings',
          minzoom: 13,
          layout: {
            visibility: layers.buildings ? 'visible' : 'none',
          },
          paint: {
            'fill-extrusion-color': ['get', 'facadeColor'],
            'fill-extrusion-pattern': ['get', 'facadePattern'],
            'fill-extrusion-height': ['get', 'eaveHeight'],
            'fill-extrusion-base': ['get', 'baseHeight'],
            'fill-extrusion-opacity': 0.96,
            'fill-extrusion-vertical-gradient': true,
          },
        },
        firstLabelLayer
      );

      map.addLayer(
        {
          id: 'sodermalm-flat-roofs',
          type: 'fill-extrusion',
          source: 'sodermalm-buildings',
          minzoom: 13,
          layout: {
            visibility: layers.buildings ? 'visible' : 'none',
          },
          paint: {
            'fill-extrusion-color': ['get', 'roofColor'],
            'fill-extrusion-base': ['-', ['get', 'eaveHeight'], 0.12],
            'fill-extrusion-height': ['+', ['get', 'eaveHeight'], 0.12],
            'fill-extrusion-opacity': 0.98,
          },
        },
        firstLabelLayer
      );

      // 7. Three.js Exact-Fit Pitched Roofs & Lush Multi-Cluster 3D Trees
      const threeLayer = new ThreeOverlayLayer(bundle, season);
      threeLayerRef.current = threeLayer;
      map.addLayer(threeLayer, firstLabelLayer);
      threeLayer.setVisibility({ buildings: layers.buildings, trees: layers.trees });

      map.once('idle', () => {
        setLoadingScene(false);
        threeLayer.syncTerrainElevations(map);
        updatePoiProximity();
      });

      window.setTimeout(() => setLoadingScene(false), 4500);

      // 8. Start continuous building-height flyby controller
      const initialStops = buildFlybyStopsWithPois(bundle.stops, visiblePois, lang);
      const ctrl = new FlybyController(map, initialStops, {
        onStopChange: (idx) => setActiveStopIndex(idx),
        onModeChange: (m) => setPlayMode(m),
      });
      controllerRef.current = ctrl;
      ctrl.play();

      const freeMove = new FreeMoveController(map, () => {
        controllerRef.current?.stopForFreeExplore();
      });
      freeMove.setSpeed(speed);
      freeMove.setEnabled(!layersOpen);
      freeMoveRef.current = freeMove;
    });

    return () => {
      map.off('move', scheduleProximityUpdate);
      freeMoveRef.current?.destroy();
      freeMoveRef.current = null;
      controllerRef.current?.destroy();
      controllerRef.current = null;
      threeLayerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundle, webglOk]);

  // Sync Ground Mode (Satellite vs Nordic Map)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (map.getLayer('esri-satellite-layer')) {
      map.setLayoutProperty(
        'esri-satellite-layer',
        'visibility',
        groundMode === 'satellite' ? 'visible' : 'none'
      );
    }
  }, [groundMode]);

  // Sync Season (Sky, Fog, Facade warm windows, Roofs, 3D Trees)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !bundle || !map.isStyleLoaded()) return;
    const palette = getSeason3DPalette(season);
    map.setSky({
      'sky-color': palette.skyColor,
      'sky-horizon-blend': 0.5,
      'horizon-color': palette.horizonColor,
      'horizon-fog-blend': 0.65,
      'fog-color': palette.fogColor,
      'fog-ground-blend': palette.fogBlend,
    });
    map.setLight({
      anchor: 'viewport',
      color: palette.sunColor,
      intensity: 0.55,
      position: [1.35, 195, 36],
    });
    registerStockholmFacadeTextures(map, season);
    if (map.getLayer('esri-satellite-layer')) {
      map.setPaintProperty(
        'esri-satellite-layer',
        'raster-saturation',
        season === 'winter' ? -0.35 : 0.06
      );
    }
    threeLayerRef.current?.setSeason(season);
  }, [season, bundle]);

  // Sync Scene Layer Visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (map.getLayer('sodermalm-buildings-3d')) {
      map.setLayoutProperty(
        'sodermalm-buildings-3d',
        'visibility',
        layers.buildings ? 'visible' : 'none'
      );
    }
    if (map.getLayer('sodermalm-flat-roofs')) {
      map.setLayoutProperty(
        'sodermalm-flat-roofs',
        'visibility',
        layers.buildings ? 'visible' : 'none'
      );
    }
    if (map.getLayer('sodermalm-building-shadows')) {
      map.setLayoutProperty(
        'sodermalm-building-shadows',
        'visibility',
        layers.buildings ? 'visible' : 'none'
      );
    }
    if (map.getLayer('suburb-boundary-line')) {
      map.setLayoutProperty(
        'suburb-boundary-line',
        'visibility',
        layers.boundary ? 'visible' : 'none'
      );
    }
    threeLayerRef.current?.setVisibility({
      buildings: layers.buildings,
      trees: layers.trees,
    });
  }, [layers]);

  // Filter active POIs inside suburb bbox
  const visiblePois = useMemo(() => {
    if (!bundle) return [];
    return filterPoisForBounds(allPois, bundle.bbox, activeCategories);
  }, [allPois, bundle, activeCategories]);

  // Built-in 7 local tour highlights when enabled
  const activeFeaturedPois = useMemo<FeaturedFlybyPoi[]>(() => {
    if (!layers.highlights || !bundle?.featuredPois) return [];
    return bundle.featuredPois;
  }, [layers.highlights, bundle]);

  // Deduplicated POIs shown as subtle 3D badges (featured highlights + user-toggled layers)
  const displayedPois = useMemo<Array<PoiItem | FeaturedFlybyPoi>>(() => {
    const result: Array<PoiItem | FeaturedFlybyPoi> = [...activeFeaturedPois];
    for (const poi of visiblePois) {
      const dup = result.some(
        (existing) =>
          existing.id === poi.id ||
          haversineMeters([existing.lng, existing.lat], [poi.lng, poi.lat]) < 25
      );
      if (!dup) result.push(poi);
    }
    return result;
  }, [activeFeaturedPois, visiblePois]);

  // Weave tour highlights and selected POIs into the flyby tour
  const effectiveStops = useMemo(() => {
    if (!bundle) return [];
    return buildFlybyStopsWithPois(bundle.stops, visiblePois, lang, activeFeaturedPois);
  }, [bundle, visiblePois, lang, activeFeaturedPois]);

  useEffect(() => {
    if (effectiveStops.length === 0) return;
    controllerRef.current?.setStops(effectiveStops);
  }, [effectiveStops]);

  // Render SL Stations, Shortlisted Homes, and POI Icon+Name Badges with Gradual Grow/Fade
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !bundle) return;

    for (const m of markersRef.current) m.remove();
    markersRef.current = [];
    poiMarkersRef.current = [];

    const [west, south, east, north] = bundle.bbox;
    const inBox = (lat: number, lng: number) =>
      lng >= west - 0.004 && lng <= east + 0.004 && lat >= south - 0.004 && lat <= north + 0.004;

    if (layers.stations) {
      const stations = METRO_STATIONS.filter((s) => inBox(s.lat, s.lng));
      for (const st of stations) {
        const el = document.createElement('div');
        el.className =
          'px-2 py-0.5 rounded-full text-[10px] font-bold shadow-md border whitespace-nowrap select-none';
        el.style.backgroundColor = 'var(--bg-surface)';
        el.style.borderColor = 'var(--accent)';
        el.style.color = 'var(--text-primary)';
        el.textContent = `T ${st.name}`;
        const marker = new Marker({ element: el, anchor: 'bottom' })
          .setLngLat([st.lng, st.lat])
          .addTo(map);
        markersRef.current.push(marker);
      }
    }

    if (layers.shortlist) {
      const localHomes = savedHomes.filter(
        (h) => Number.isFinite(h.lat) && Number.isFinite(h.lng) && inBox(h.lat, h.lng)
      );
      for (const h of localHomes) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className =
          'px-2 py-0.5 rounded-full text-[10px] font-bold shadow-lg border cursor-pointer whitespace-nowrap';
        el.style.backgroundColor = 'var(--accent)';
        el.style.borderColor = '#ffffff';
        el.style.color = '#ffffff';
        el.textContent = getHomeDisplayName(h);
        const popup = new Popup({ offset: 14 }).setHTML(
          `<div style="font-size:12px;line-height:1.4"><strong>${escapeHtml(
            getHomeDisplayName(h)
          )}</strong><br/><span style="opacity:0.75">${escapeHtml(h.address)}</span></div>`
        );
        const marker = new Marker({ element: el, anchor: 'bottom' })
          .setLngLat([h.lng, h.lat])
          .setPopup(popup)
          .addTo(map);
        markersRef.current.push(marker);
      }
    }

    const camCenter = map.getCenter();
    const camLngLat: [number, number] = [camCenter.lng, camCenter.lat];

    for (const poi of displayedPois) {
      const meta = POI_CATEGORY_META[poi.category];
      const anchorEl = document.createElement('div');
      anchorEl.className = 'poi-3d-anchor';

      const badgeEl = document.createElement('button');
      badgeEl.type = 'button';
      badgeEl.title = poi.name;
      badgeEl.className = 'poi-3d-badge';

      const iconCircle = document.createElement('span');
      iconCircle.className = 'poi-3d-icon';
      iconCircle.style.backgroundColor = meta.color;
      iconCircle.appendChild(createPoiSvgElement(poi.category));

      const labelEl = document.createElement('span');
      labelEl.className = 'poi-3d-label';
      labelEl.textContent = poi.name;

      badgeEl.appendChild(iconCircle);
      badgeEl.appendChild(labelEl);
      anchorEl.appendChild(badgeEl);

      const dist = haversineMeters(camLngLat, [poi.lng, poi.lat]);
      const prox = computePoiProximityStyle(dist);
      badgeEl.style.transform = `scale(${prox.scale})`;
      badgeEl.style.opacity = String(prox.opacity);
      badgeEl.style.pointerEvents = prox.opacity > 0.08 ? 'auto' : 'none';
      labelEl.style.opacity = String(prox.labelOpacity);

      const catLabel = getPoiCategoryLabel(poi.category, lang);
      const subtitleText =
        'slot' in poi
          ? `${getFeaturedSlotLabel(poi.slot, lang)} · ${catLabel}`
          : catLabel;
      const hoursHtml = poi.openingHours
        ? `<div style="margin-top:2px;font-size:11px;opacity:0.8">${escapeHtml(poi.openingHours)}</div>`
        : '';
      const popup = new Popup({ offset: 12 }).setHTML(
        `<div style="font-size:12px;line-height:1.4">
          <strong>${escapeHtml(poi.name)}</strong>
          <div style="font-size:11px;opacity:0.75">${escapeHtml(subtitleText)}</div>
          ${hoursHtml}
          <a href="${escapeHtml(buildOsmUrl(poi))}" target="_blank" rel="noreferrer" style="display:inline-block;margin-top:4px;font-size:11px;text-decoration:underline;color:var(--accent)">OpenStreetMap ↗</a>
        </div>`
      );
      const marker = new Marker({ element: anchorEl, anchor: 'center' })
        .setLngLat([poi.lng, poi.lat])
        .setPopup(popup)
        .addTo(map);
      markersRef.current.push(marker);
      poiMarkersRef.current.push({ poi, badgeEl, labelEl });
    }

    return () => {
      for (const m of markersRef.current) m.remove();
      markersRef.current = [];
      poiMarkersRef.current = [];
    };
  }, [bundle, layers.stations, layers.shortlist, savedHomes, displayedPois, lang]);

  // Pause flyby when Layers opens, and resume automatically when Layers closes
  const handleLayersOpenChange = (nextOpen: boolean) => {
    setLayersOpen(nextOpen);
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (nextOpen) {
      if (ctrl.getMode() === 'playing') {
        wasPlayingBeforeLayersRef.current = true;
        ctrl.pause();
      } else {
        wasPlayingBeforeLayersRef.current = false;
      }
    } else if (wasPlayingBeforeLayersRef.current) {
      wasPlayingBeforeLayersRef.current = false;
      ctrl.play();
    }
  };

  const handleSpeedChange = (nextSpeed: FlybySpeed) => {
    setSpeed(nextSpeed);
    controllerRef.current?.setSpeed(nextSpeed);
    freeMoveRef.current?.setSpeed(nextSpeed);
  };

  useEffect(() => {
    freeMoveRef.current?.setEnabled(!layersOpen);
  }, [layersOpen]);

  const handleZoom = (delta: 1 | -1) => {
    if (controllerRef.current) {
      controllerRef.current.adjustZoomOffset(delta * 0.75);
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    if (delta > 0) map.zoomIn({ duration: 320 });
    else map.zoomOut({ duration: 320 });
  };

  const handleLangChange = (nextLang: Language) => {
    setLang(nextLang);
    try {
      window.localStorage.setItem('stockholm_explorer_lang', nextLang);
    } catch {
      // ignore storage errors
    }
  };

  const activeStop = effectiveStops[activeStopIndex] ?? bundle?.stops[activeStopIndex] ?? null;

  const toggleCategory = (cat: PoiCategory) => {
    setActiveCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleSceneLayer = (key: keyof Scene3DLayers) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!webglOk || bundleError) {
    return (
      <div className="h-screen flex items-center justify-center p-6">
        <div
          className="max-w-md w-full rounded-2xl border p-6 space-y-4 shadow-xl"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <h1 className="text-base font-bold">
              {neighborhood.name} · {tr('flyby3d.title')}
            </h1>
          </div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {tr('flyby3d.webglFallback').replace('{{name}}', neighborhood.name)}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={buildGoogleEarth3dUrl(neighborhood.center.lat, neighborhood.center.lng)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {tr('flyby3d.googleEarth')}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={buildGoogleStreetViewUrl(neighborhood.center)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {tr('shortlist.streetView')}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Top Header */}
      <header
        className="absolute top-0 left-0 right-0 z-20 h-13 border-b px-3 sm:px-4 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
            {neighborhood.name} · {tr('flyby3d.title')}
          </h1>
          {bundle && (
            <span
              className="hidden lg:inline text-[11px] tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              ({bundle.stats.buildingCount.toLocaleString()} {tr('flyby3d.buildingsCount')})
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {/* Satellite vs Nordic Map */}
          <div
            className="inline-flex rounded-lg border p-0.5"
            style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => setGroundMode('satellite')}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer"
              style={{
                backgroundColor: groundMode === 'satellite' ? 'var(--accent)' : 'transparent',
                color: groundMode === 'satellite' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              <Satellite className="w-3 h-3" />
              <span className="hidden sm:inline">{tr('flyby3d.satellite')}</span>
            </button>
            <button
              type="button"
              onClick={() => setGroundMode('nordic')}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer"
              style={{
                backgroundColor: groundMode === 'nordic' ? 'var(--accent)' : 'transparent',
                color: groundMode === 'nordic' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              <MapIcon className="w-3 h-3" />
              <span className="hidden sm:inline">{tr('flyby3d.nordicMap')}</span>
            </button>
          </div>

          {/* Season selector */}
          <select
            aria-label={tr('flyby3d.seasonLabel')}
            value={season}
            onChange={(e) => setSeason(e.target.value as SeasonMode)}
            className="rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="spring">{tr('flyby3d.seasonSpring')}</option>
            <option value="summer">{tr('flyby3d.seasonSummer')}</option>
            <option value="autumn">{tr('flyby3d.seasonAutumn')}</option>
            <option value="winter">{tr('flyby3d.seasonWinter')}</option>
          </select>

          {/* Language toggle (EN | SV) */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex h-8 rounded-lg border p-0.5"
            style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}
          >
            {(['en', 'sv'] as const).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleLangChange(code)}
                  className="px-2 rounded-md text-[11px] font-bold uppercase cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    color: active ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  {code.toUpperCase()}
                </button>
              );
            })}
          </div>

          {/* Theme toggle */}
          <button
            type="button"
            aria-label={tr('flyby3d.toggleTheme')}
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border cursor-pointer transition-colors hover:border-[var(--accent)]"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>

          <a
            href={buildGoogleEarth3dUrl(neighborhood.center.lat, neighborhood.center.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors hover:border-[var(--accent)]"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {tr('flyby3d.googleEarth')}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <a
            href={buildGoogleStreetViewUrl(neighborhood.center)}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors hover:border-[var(--accent)]"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {tr('shortlist.streetView')}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      {/* 3D Map Canvas */}
      <div ref={mapContainerRef} className="h-full w-full" />

      {/* Floating Layers Control */}
      <Layers3DOverlay
        lang={lang}
        open={layersOpen}
        onOpenChange={handleLayersOpenChange}
        layers={layers}
        onToggleLayer={toggleSceneLayer}
        activeCategories={activeCategories}
        onToggleCategory={toggleCategory}
        onClearCategories={() => setActiveCategories([])}
        poiStatus={poiStatus}
        visiblePoiCount={visiblePois.length}
        labels={{
          layersTitle: tr('mapControls.layers'),
          sceneLayers: tr('flyby3d.sceneLayers'),
          highlights: tr('flyby3d.layerHighlights'),
          buildings: tr('flyby3d.layerBuildings'),
          trees: tr('flyby3d.layerTrees'),
          stations: tr('flyby3d.layerStations'),
          shortlist: tr('flyby3d.layerShortlist'),
          boundary: tr('flyby3d.layerBoundary'),
          primaryPois: tr('flyby3d.primaryPois'),
          morePois: tr('flyby3d.morePois'),
          clearAll: tr('flyby3d.clearPois'),
          loadingPois: tr('flyby3d.loadingPois'),
          showingCount: tr('flyby3d.showingPoisCount').replace('{{name}}', neighborhood.name),
        }}
      />

      {/* Top-Right Zoom & Game-Style Move Pad */}
      <CameraMovePad
        onZoom={handleZoom}
        onActionChange={(action, active) => freeMoveRef.current?.setInput(action, active)}
        onActionNudge={(action) => freeMoveRef.current?.nudge(action)}
        labels={{
          zoomIn: tr('flyby3d.zoomIn'),
          zoomOut: tr('flyby3d.zoomOut'),
          moveForward: tr('flyby3d.moveForward'),
          moveBack: tr('flyby3d.moveBack'),
          moveLeft: tr('flyby3d.moveLeft'),
          moveRight: tr('flyby3d.moveRight'),
          turnLeft: tr('flyby3d.turnLeft'),
          turnRight: tr('flyby3d.turnRight'),
          moveHint: tr('flyby3d.moveHint'),
        }}
      />

      {/* Loading ETA Banner */}
      {loadingScene && (
        <div
          role="status"
          className="absolute top-16 right-36 z-20 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--accent)',
            color: 'var(--text-primary)',
          }}
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: 'var(--accent)' }} />
          <span>{tr('flyby3d.loadingEta')}</span>
        </div>
      )}

      {/* Bottom Flyby Controls + Larger Stage Description */}
      {bundle && (
        <div className="absolute bottom-4 left-3 right-3 z-20 flex flex-col items-center pointer-events-none">
          <div
            className="pointer-events-auto w-full max-w-3xl rounded-2xl border px-4 sm:px-5 py-3.5 shadow-2xl backdrop-blur-md space-y-2.5"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bg-surface) 93%, transparent)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {activeStop && (
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                    >
                      {activeStopIndex + 1} / {effectiveStops.length}
                    </span>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight truncate">
                      {lang === 'sv' ? activeStop.titleSv : activeStop.titleEn}
                    </h2>
                  </div>
                  <p
                    className="text-sm sm:text-[15px] mt-1 leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {lang === 'sv' ? activeStop.captionSv : activeStop.captionEn}
                  </p>
                </div>
                <span
                  className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: playMode === 'free' ? 'var(--warning-soft)' : 'var(--bg-muted)',
                    color: playMode === 'free' ? 'var(--warning)' : 'var(--text-muted)',
                  }}
                >
                  {layersOpen && wasPlayingBeforeLayersRef.current
                    ? tr('flyby3d.layersPausedHint')
                    : playMode === 'free'
                      ? tr('flyby3d.freeExplore')
                      : playMode === 'finished'
                        ? tr('flyby3d.tourFinished')
                        : playMode === 'playing'
                          ? tr('flyby3d.flying')
                          : tr('flyby3d.paused')}
                </span>
              </div>
            )}

            <div
              className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (playMode === 'playing') {
                      controllerRef.current?.pause();
                    } else {
                      controllerRef.current?.play();
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  {playMode === 'playing' ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      {tr('flyby3d.pause')}
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      {tr('flyby3d.play')}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => controllerRef.current?.replay()}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {tr('flyby3d.replay')}
                </button>

                {/* Speed Control */}
                <div
                  className="inline-flex items-center gap-0.5 rounded-lg border p-0.5 ml-1"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  aria-label={tr('flyby3d.speed')}
                >
                  <span
                    className="px-1.5 text-[10px] font-semibold"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {tr('flyby3d.speed')}
                  </span>
                  {SPEED_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={speed === opt}
                      onClick={() => handleSpeedChange(opt)}
                      className="rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums cursor-pointer transition-colors"
                      style={{
                        backgroundColor: speed === opt ? 'var(--accent)' : 'transparent',
                        color: speed === opt ? '#ffffff' : 'var(--text-secondary)',
                      }}
                    >
                      {opt}×
                    </button>
                  ))}
                </div>
                {/* Zoom In / Out in Control Bar */}
                <div
                  className="inline-flex items-center gap-0.5 rounded-lg border p-0.5 ml-1"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleZoom(1)}
                    title={tr('flyby3d.zoomIn')}
                    aria-label={tr('flyby3d.zoomIn')}
                    className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold cursor-pointer hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Plus className="w-3 h-3" />
                    <span className="hidden sm:inline">{tr('flyby3d.zoomIn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleZoom(-1)}
                    title={tr('flyby3d.zoomOut')}
                    aria-label={tr('flyby3d.zoomOut')}
                    className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold cursor-pointer hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Minus className="w-3 h-3" />
                    <span className="hidden sm:inline">{tr('flyby3d.zoomOut')}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {effectiveStops.map((stop, idx) => (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => controllerRef.current?.goToStop(idx, false)}
                    title={lang === 'sv' ? stop.titleSv : stop.titleEn}
                    className="w-6 h-6 rounded-full text-[11px] font-bold tabular-nums border cursor-pointer transition-colors"
                    style={{
                      backgroundColor: idx === activeStopIndex ? 'var(--accent)' : 'var(--bg-muted)',
                      borderColor: idx === activeStopIndex ? 'var(--accent)' : 'var(--border-subtle)',
                      color: idx === activeStopIndex ? '#ffffff' : 'var(--text-secondary)',
                    }}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[10px] text-center" style={{ color: 'var(--text-muted)' }}>
              {tr('flyby3d.attribution')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
