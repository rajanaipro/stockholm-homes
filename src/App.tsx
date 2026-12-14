import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { Bookmark, GripVertical, Layers, Map as MapIcon, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { CENTRALEN_DESTINATION } from './data/metro';
import { DEFAULT_MAX_RENT_SEK, DEFAULT_MIN_RENT_SEK, NEIGHBORHOODS } from './data/neighborhoods';
import { FALLBACK_POIS } from './data/fallbackPois';
import { SAMPLE_HOMES } from './data/sampleHomes';
import {
  cacheAllStockholmData,
  clearPoiCache,
  fetchPoisWithFallback,
  type CacheAllProgress,
} from './lib/overpass';
import {
  buildLegendKnowledgeSnapshot,
  clearAllDataCache,
  loadAllCachedPois,
  loadCachedRoadRouting,
  loadCachedSafetyData,
  loadStartupCacheBundle,
  saveCachedLegendData,
  type DataCacheMeta,
} from './lib/dataCache';
import { fetchStockholmWeather } from './lib/weather';
import { getSuburbDrivingInfo } from './lib/driving';
import { useLanguage } from './i18n/LanguageContext';
import {
  decodeSharePayload,
  encodeSharePayload,
  exportShortlistJson,
  loadShortlist,
  mergeShortlists,
  parseShortlistJson,
  saveShortlist,
} from './lib/shortlist';
import { AreasPanel } from './components/AreasPanel';
import { MapControlsOverlay, type MapControlPopoverId } from './components/MapControlsOverlay';
import { ShareBanner } from './components/ShareBanner';
import { ShortlistPanel } from './components/ShortlistPanel';
import { StockholmMap } from './components/StockholmMap';
import { SuburbFilterBar } from './components/SuburbFilterBar';
import { TopBar } from './components/TopBar';

const AssistantPanel = lazy(() =>
  import('./components/AssistantPanel').then((m) => ({ default: m.AssistantPanel }))
);
const CompareModal = lazy(() =>
  import('./components/CompareModal').then((m) => ({ default: m.CompareModal }))
);
const GuidedTour = lazy(() =>
  import('./components/GuidedTour').then((m) => ({ default: m.GuidedTour }))
);
const ResourcesModal = lazy(() =>
  import('./components/ResourcesModal').then((m) => ({ default: m.ResourcesModal }))
);
import {
  computeFilterFacets,
  filterNeighborhoods,
  getDirectToCentralenInfo,
  getDriveBandForKm,
  getInterchangeFilterForCount,
  getTimeBandForMinutes,
  POI_FILTER_GROUPS,
  type CentralenTimeBandId,
  type CorridorOption,
  type DriveDistanceBandId,
  type InterchangeFilterId,
  type LineFilter,
  type PoiFilterGroupId,
} from './lib/areaFilters';
import {
  DEFAULT_MAX_COMMUTE_MINUTES,
  type AssistantAction,
  type LatLng,
  type LegendKnowledgeSnapshot,
  type LiveStockholmWeather,
  type Neighborhood,
  type OfficeLocation,
  type PoiCategory,
  type PoiItem,
  type RoadRoutingSnapshot,
  type SafetyRefreshSnapshot,
  type SafetyTier,
  type SavedHome,
  type SharePayload,
  type ThemeMode,
} from './types';

const THEME_STORAGE_KEY = 'stockholm_homes_theme_v1';

function loadInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export default function App() {
  const { lang, t } = useLanguage();
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [office, setOffice] = useState<OfficeLocation>(CENTRALEN_DESTINATION);
  const [maxCommuteMinutes, setMaxCommuteMinutes] = useState(DEFAULT_MAX_COMMUTE_MINUTES);
  const [minRentSek, setMinRentSek] = useState(DEFAULT_MIN_RENT_SEK);
  const [maxRentSek, setMaxRentSek] = useState(DEFAULT_MAX_RENT_SEK);
  const [areaSearch, setAreaSearch] = useState('');
  const [selectedCorridors, setSelectedCorridors] = useState<CorridorOption[]>([]);
  const [selectedMunicipalities, setSelectedMunicipalities] = useState<string[]>([]);
  const [selectedTimeBands, setSelectedTimeBands] = useState<CentralenTimeBandId[]>([]);
  const [selectedDriveBands, setSelectedDriveBands] = useState<DriveDistanceBandId[]>([]);
  const [selectedPoiGroups, setSelectedPoiGroups] = useState<PoiFilterGroupId[]>([]);
  const [selectedPoiCategories, setSelectedPoiCategories] = useState<PoiCategory[]>([]);
  const [selectedSafetyTiers, setSelectedSafetyTiers] = useState<SafetyTier[]>([]);
  const [selectedInterchanges, setSelectedInterchanges] = useState<InterchangeFilterId[]>([]);

  const [activeCategories, setActiveCategories] = useState<PoiCategory[]>([]);
  const [pois, setPois] = useState<PoiItem[]>([]);
  const [poiStatus, setPoiStatus] = useState<'idle' | 'loading' | 'ready'>('ready');
  const [usedFallback, setUsedFallback] = useState(false);

  const [showNeighborhoods, setShowNeighborhoods] = useState(true);
  const [showCatchZones, setShowCatchZones] = useState(true);

  const [homes, setHomes] = useState<SavedHome[]>(() => loadShortlist());
  const [selectedHomeIds, setSelectedHomeIds] = useState<string[]>([]);
  const [selectedNeighborhoodIds, setSelectedNeighborhoodIds] = useState<string[]>([]);
  const [flyToTarget, setFlyToTarget] = useState<LatLng | null>(null);

  const [activeTab, setActiveTab] = useState<'areas' | 'shortlist'>('areas');
  const [openMapPopover, setOpenMapPopover] = useState<MapControlPopoverId | null>(null);
  const [mobileView, setMobileView] = useState<'map' | 'panel'>('map');
  const [pickMode, setPickMode] = useState<'none' | 'home' | 'office'>('none');
  const [pickedCoords, setPickedCoords] = useState<LatLng | null>(null);

  const [compareOpen, setCompareOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [resourcesMounted, setResourcesMounted] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantMounted, setAssistantMounted] = useState(false);
  const [llmEnabled, setLlmEnabled] = useState(false);
  const [highlightedNeighborhoodId, setHighlightedNeighborhoodId] = useState<string | null>(null);
  const [liveWeather, setLiveWeather] = useState<LiveStockholmWeather | null>(null);
  const [isRefreshingWeather, setIsRefreshingWeather] = useState(false);
  const [cachedAllPois, setCachedAllPois] = useState<PoiItem[]>([]);
  const [dataCacheMeta, setDataCacheMeta] = useState<DataCacheMeta | null>(null);
  const [safetySnapshot, setSafetySnapshot] = useState<SafetyRefreshSnapshot | null>(null);
  const [roadSnapshot, setRoadSnapshot] = useState<RoadRoutingSnapshot | null>(null);
  const [legendSnapshot, setLegendSnapshot] = useState<LegendKnowledgeSnapshot | null>(() =>
    buildLegendKnowledgeSnapshot()
  );
  const [isCachingAll, setIsCachingAll] = useState(false);
  const [cacheProgress, setCacheProgress] = useState<CacheAllProgress | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    selectedNeighborhoodIds: string[];
    selectedHomeIds: string[];
    activeCategories: PoiCategory[];
    activeTab: 'areas' | 'shortlist';
    highlightedNeighborhoodId: string | null;
  } | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [toast, setToast] = useState<{ id: number; message: string; durationMs: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchStockholmWeather().then((w) => {
      if (!cancelled) setLiveWeather(w);
    });
    loadStartupCacheBundle().then((bundle) => {
      if (cancelled) return;
      if (bundle.meta) setDataCacheMeta(bundle.meta);
      if (bundle.safety) setSafetySnapshot(bundle.safety);
      if (bundle.roads) setRoadSnapshot(bundle.roads);
      if (bundle.legend) {
        setLegendSnapshot(bundle.legend);
      } else {
        const freshLegend = buildLegendKnowledgeSnapshot();
        setLegendSnapshot(freshLegend);
        void saveCachedLegendData(freshLegend);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRefreshWeather() {
    if (isRefreshingWeather) return;
    setIsRefreshingWeather(true);
    try {
      const fresh = await fetchStockholmWeather();
      if (fresh) setLiveWeather(fresh);
    } finally {
      setIsRefreshingWeather(false);
    }
  }

  const poisRequestedRef = useRef(false);
  useEffect(() => {
    if (assistantOpen) setAssistantMounted(true);
    if (resourcesOpen) setResourcesMounted(true);
  }, [assistantOpen, resourcesOpen]);

  useEffect(() => {
    if (assistantOpen || activeCategories.length > 0) {
      poisRequestedRef.current = true;
    }
    if (!poisRequestedRef.current) return;
    let cancelled = false;
    loadAllCachedPois(lang).then((cached) => {
      if (!cancelled && cached.length > 0) setCachedAllPois(cached);
    });
    return () => {
      cancelled = true;
    };
  }, [lang, assistantOpen, activeCategories.length]);

  const cacheAbortRef = useRef<AbortController | null>(null);

  async function handleCacheAllData(forceRefresh = false) {
    if (isCachingAll) return;
    const controller = new AbortController();
    cacheAbortRef.current = controller;
    setIsCachingAll(true);
    setCacheProgress({
      completed: 0,
      total: 31,
      currentCategory: 'ica',
      stageLabel: 'Starting polite multi-source sync…',
    });
    try {
      const meta = await cacheAllStockholmData(
        (p) => setCacheProgress(p),
        fetch,
        {
          signal: controller.signal,
          forceRefresh,
          lang,
          onIncrementalPois: (partial) => setCachedAllPois(partial),
        }
      );
      if (controller.signal.aborted) {
        const saved = await loadAllCachedPois(lang);
        if (saved.length > 0) setCachedAllPois(saved);
        showToast('Caching paused — already-saved data is kept for resume.');
        return;
      }
      const all = await loadAllCachedPois(lang);
      setCachedAllPois(all);
      setDataCacheMeta(meta);
      const snap = await loadCachedSafetyData();
      setSafetySnapshot(snap);
      const roads = await loadCachedRoadRouting();
      setRoadSnapshot(roads);
      const refreshed = await fetchPoisWithFallback(activeCategories);
      setPois(refreshed.pois);
      setUsedFallback(refreshed.usedFallback);
      showToast(
        `Cached ${meta.totalPois.toLocaleString()} POIs + Crime & Safety (OSM, Wikipedia, SL, Polisen & Brå) across ${meta.suburbsCount} suburbs.`
      );
    } finally {
      cacheAbortRef.current = null;
      setIsCachingAll(false);
      setCacheProgress(null);
    }
  }

  function handleCancelCacheAll() {
    cacheAbortRef.current?.abort();
  }

  async function handleClearDataCache() {
    await clearAllDataCache();
    clearPoiCache();
    setCachedAllPois([]);
    setDataCacheMeta(null);
    setSafetySnapshot(null);
    setRoadSnapshot(null);
    showToast('Cleared local POI & safety cache.');
  }

  const allKnownPois = useMemo(() => {
    const map = new Map<string, PoiItem>();
    for (const p of FALLBACK_POIS) map.set(p.id, p);
    for (const p of cachedAllPois) map.set(p.id, p);
    for (const p of pois) map.set(p.id, p);
    return Array.from(map.values());
  }, [pois, cachedAllPois]);

  const [leftWidth, setLeftWidth] = useState(400);
  const [rightWidth, setRightWidth] = useState(380);
  const draggingRef = useRef<'left' | 'right' | null>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      if (draggingRef.current === 'left') {
        setLeftWidth(Math.min(620, Math.max(280, Math.round(e.clientX))));
      } else if (draggingRef.current === 'right') {
        const next = Math.round(window.innerWidth - e.clientX);
        setRightWidth(Math.min(640, Math.max(300, next)));
      }
    };
    const onPointerUp = () => {
      draggingRef.current = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  function startDrag(side: 'left' | 'right') {
    draggingRef.current = side;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  const [incomingShare, setIncomingShare] = useState<SharePayload | null>(() =>
    decodeSharePayload(window.location.hash)
  );

  // Sync theme to document root
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist shortlist
  useEffect(() => {
    saveShortlist(homes);
  }, [homes]);

  // Fetch POIs for active categories (with bundled Stockholm fallback)
  useEffect(() => {
    let cancelled = false;
    if (activeCategories.length === 0) {
      setPois([]);
      setPoiStatus('idle');
      return;
    }
    setPoiStatus('loading');
    fetchPoisWithFallback(activeCategories).then((res) => {
      if (cancelled) return;
      setPois(res.pois);
      setUsedFallback(res.usedFallback);
      setPoiStatus('ready');
    });
    return () => {
      cancelled = true;
    };
  }, [activeCategories]);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didInitFiltersRef = useRef(false);

  function showToast(msg: string, durationMs = 3000) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now() + Math.random(), message: msg, durationMs });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }

  useEffect(() => {
    if (!didInitFiltersRef.current) {
      didInitFiltersRef.current = true;
      return;
    }
    const summary =
      selectedNeighborhoodIds.length > 0
        ? lang === 'sv'
          ? `${selectedNeighborhoodIds.length} av ${NEIGHBORHOODS.length} stadsdelar valda`
          : `${selectedNeighborhoodIds.length} of ${NEIGHBORHOODS.length} suburbs selected`
        : lang === 'sv'
          ? `${filteredAreas.length} av ${NEIGHBORHOODS.length} stadsdelar`
          : `${filteredAreas.length} of ${NEIGHBORHOODS.length} suburbs`;
    showToast(summary, 3000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    areaSearch,
    selectedCorridors,
    selectedMunicipalities,
    selectedTimeBands,
    selectedDriveBands,
    selectedPoiGroups,
    selectedPoiCategories,
    selectedSafetyTiers,
    selectedInterchanges,
    selectedNeighborhoodIds,
  ]);

  function handleToggleCategory(cat: PoiCategory) {
    setActiveCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  function handleMapPick(coords: LatLng) {
    if (pickMode === 'office') {
      setOffice({
        name: 'Custom Stockholm Office',
        address: `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
        lat: coords.lat,
        lng: coords.lng,
        isDefault: false,
      });
      setPickMode('none');
      showToast('Office pin moved. Commute times updated.');
    } else if (pickMode === 'home') {
      setPickedCoords(coords);
      setPickMode('none');
      setActiveTab('shortlist');
      setMobileView('panel');
      showToast('Home pin placed — finish details and click Save Home.');
    }
  }

  function handleSelectHome(id: string) {
    setSelectedHomeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleClearSuburbsAndFilters() {
    setSelectedNeighborhoodIds([]);
    setAreaSearch('');
    setSelectedCorridors([]);
    setSelectedMunicipalities([]);
    setSelectedTimeBands([]);
    setSelectedDriveBands([]);
    setSelectedPoiGroups([]);
    setSelectedPoiCategories([]);
    setSelectedSafetyTiers([]);
    setSelectedInterchanges([]);
  }

  function handleClearAllFilters() {
    handleClearSuburbsAndFilters();
    setMinRentSek(DEFAULT_MIN_RENT_SEK);
    setMaxRentSek(DEFAULT_MAX_RENT_SEK);
  }

  function handleToggleNeighborhood(hood: Neighborhood, _source?: 'card' | 'compass') {
    const exists = selectedNeighborhoodIds.includes(hood.id);
    const nextIds = exists
      ? selectedNeighborhoodIds.filter((id) => id !== hood.id)
      : [...selectedNeighborhoodIds, hood.id];
    if (exists && nextIds.length === 0) {
      handleClearSuburbsAndFilters();
      return;
    }
    setSelectedNeighborhoodIds(nextIds);
    if (!exists) {
      setFlyToTarget({ lat: hood.center.lat, lng: hood.center.lng });
    }

    const selectedHoods = NEIGHBORHOODS.filter((h) => nextIds.includes(h.id));
    if (selectedHoods.length >= 2) {
      setSelectedCorridors(Array.from(new Set(selectedHoods.map((h) => h.corridor))));
      setSelectedMunicipalities(Array.from(new Set(selectedHoods.map((h) => h.municipality))));
      setSelectedTimeBands(
        Array.from(
          new Set(
            selectedHoods.map((h) =>
              getTimeBandForMinutes(getDirectToCentralenInfo(h).totalMinutes)
            )
          )
        )
      );
      setSelectedDriveBands(
        Array.from(
          new Set(
            selectedHoods.map((h) =>
              getDriveBandForKm(getSuburbDrivingInfo(h, office, roadSnapshot).distanceKm)
            )
          )
        )
      );
      setSelectedSafetyTiers(Array.from(new Set(selectedHoods.map((h) => h.safetyTier))));
      setSelectedInterchanges(
        Array.from(
          new Set(
            selectedHoods.map((h) =>
              getInterchangeFilterForCount(getDirectToCentralenInfo(h).transfersCount)
            )
          )
        )
      );
      if (areaSearch.trim()) {
        setAreaSearch('');
      }
    } else if (selectedHoods.length === 1) {
      const single = selectedHoods[0];
      if (selectedCorridors.length > 0 && !selectedCorridors.includes(single.corridor)) {
        setSelectedCorridors([...selectedCorridors, single.corridor]);
      }
      if (
        selectedMunicipalities.length > 0 &&
        !selectedMunicipalities.includes(single.municipality)
      ) {
        setSelectedMunicipalities([...selectedMunicipalities, single.municipality]);
      }
      if (selectedTimeBands.length > 0) {
        const band = getTimeBandForMinutes(getDirectToCentralenInfo(single).totalMinutes);
        if (!selectedTimeBands.includes(band)) {
          setSelectedTimeBands([...selectedTimeBands, band]);
        }
      }
      if (selectedDriveBands.length > 0) {
        const driveBand = getDriveBandForKm(
          getSuburbDrivingInfo(single, office, roadSnapshot).distanceKm
        );
        if (!selectedDriveBands.includes(driveBand)) {
          setSelectedDriveBands([...selectedDriveBands, driveBand]);
        }
      }
      if (
        selectedSafetyTiers.length > 0 &&
        !selectedSafetyTiers.includes(single.safetyTier)
      ) {
        setSelectedSafetyTiers([...selectedSafetyTiers, single.safetyTier]);
      }
      if (selectedInterchanges.length > 0) {
        const interchangeId = getInterchangeFilterForCount(
          getDirectToCentralenInfo(single).transfersCount
        );
        if (!selectedInterchanges.includes(interchangeId)) {
          setSelectedInterchanges([...selectedInterchanges, interchangeId]);
        }
      }
    }
  }

  const toggleNeighborhoodRef = useRef(handleToggleNeighborhood);
  toggleNeighborhoodRef.current = handleToggleNeighborhood;
  const stableToggleNeighborhood = useCallback(
    (hood: Neighborhood, source?: 'card' | 'compass') => {
      toggleNeighborhoodRef.current(hood, source);
    },
    []
  );

  function handleShare() {
    const encoded = encodeSharePayload({
      homes,
      maxCommuteMinutes,
      office: office.isDefault ? undefined : office,
    });
    const shareUrl = `${window.location.origin}${window.location.pathname}#share=${encoded}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).then(
        () => showToast('Share link copied to clipboard!'),
        () => showToast('Share link added to address bar.')
      );
    } else {
      showToast('Share link added to address bar.');
    }
    window.history.replaceState(null, '', `#share=${encoded}`);
  }

  function handleExportJson() {
    const json = exportShortlistJson(homes);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stockholm-homes-shortlist.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Shortlist exported as JSON.');
  }

  function handleImportJson(raw: string) {
    const parsed = parseShortlistJson(raw);
    if (!parsed) {
      showToast('Could not read that JSON file. Your saved list is unchanged.');
      return;
    }
    const { merged, addedCount } = mergeShortlists(homes, parsed);
    setHomes(merged);
    showToast(`Imported ${addedCount} new ${addedCount === 1 ? 'home' : 'homes'}.`);
  }

  function clearShareHash() {
    setIncomingShare(null);
    window.history.replaceState(null, '', window.location.pathname);
  }

  const comparedHomes = useMemo(
    () => homes.filter((h) => selectedHomeIds.includes(h.id)).slice(0, 4),
    [homes, selectedHomeIds]
  );

  const derivedLineFilter: LineFilter =
    selectedCorridors.length > 0 && selectedCorridors.every((c) => c.startsWith('Red'))
      ? 'red'
      : selectedCorridors.length > 0 && selectedCorridors.every((c) => c.startsWith('Green'))
        ? 'green'
        : selectedCorridors.length === 1 && selectedCorridors[0] === 'Blue Line'
          ? 'blue'
          : 'all';

  const filteredAreas = useMemo(
    () =>
      filterNeighborhoods({
        search: areaSearch,
        selectedCorridors,
        selectedMunicipalities,
        lineFilter: 'all',
        selectedTimeBands,
        selectedDriveBands,
        selectedPoiGroups,
        selectedPoiCategories,
        selectedSafetyTiers,
        selectedInterchanges,
        pois: allKnownPois,
        roadSnapshot,
        office,
        maxCommuteMinutes,
      }),
    [
      areaSearch,
      selectedCorridors,
      selectedMunicipalities,
      selectedTimeBands,
      selectedDriveBands,
      selectedPoiGroups,
      selectedPoiCategories,
      selectedSafetyTiers,
      selectedInterchanges,
      allKnownPois,
      roadSnapshot,
      office,
      maxCommuteMinutes,
    ]
  );

  useEffect(() => {
    const visibleIds = new Set(filteredAreas.map((item) => item.hood.id));
    setSelectedNeighborhoodIds((prev) => {
      const next = prev.filter((id) => visibleIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [filteredAreas]);

  const hasActiveSuburbFilter = Boolean(
    areaSearch.trim() ||
      selectedCorridors.length > 0 ||
      selectedMunicipalities.length > 0 ||
      selectedTimeBands.length > 0 ||
      selectedDriveBands.length > 0 ||
      selectedPoiGroups.length > 0 ||
      selectedPoiCategories.length > 0 ||
      selectedSafetyTiers.length > 0 ||
      selectedInterchanges.length > 0
  );

  const filteredNeighborhoodIds = useMemo(
    () => filteredAreas.map((f) => f.hood.id),
    [filteredAreas]
  );

  const availableFacets = useMemo(() => {
    if (selectedNeighborhoodIds.length > 0 && !hasActiveSuburbFilter) {
      const focusedItems = filteredAreas.filter((item) =>
        selectedNeighborhoodIds.includes(item.hood.id)
      );
      return focusedItems.length > 0 ? computeFilterFacets(focusedItems) : null;
    }
    return hasActiveSuburbFilter ? computeFilterFacets(filteredAreas) : null;
  }, [hasActiveSuburbFilter, filteredAreas, selectedNeighborhoodIds]);

  function handleResetSuburbFilters() {
    setAreaSearch('');
    setSelectedCorridors([]);
    setSelectedMunicipalities([]);
    setSelectedTimeBands([]);
    setSelectedDriveBands([]);
    setSelectedPoiGroups([]);
    setSelectedPoiCategories([]);
    setSelectedSafetyTiers([]);
    setSelectedInterchanges([]);
  }

  function handleToggleMunicipality(municipality: string) {
    setSelectedMunicipalities((prev) =>
      prev.includes(municipality) ? prev.filter((m) => m !== municipality) : [...prev, municipality]
    );
    if (activeTab !== 'areas') setActiveTab('areas');
  }

  function handleClearMunicipalities() {
    setSelectedMunicipalities([]);
    if (activeTab !== 'areas') setActiveTab('areas');
  }

  function handleToggleDriveBand(band: DriveDistanceBandId) {
    setSelectedDriveBands((prev) =>
      prev.includes(band) ? prev.filter((b) => b !== band) : [...prev, band]
    );
    if (activeTab !== 'areas') setActiveTab('areas');
  }

  function handleClearDriveBands() {
    setSelectedDriveBands([]);
    if (activeTab !== 'areas') setActiveTab('areas');
  }

  function handleToggleCorridor(corridor: CorridorOption) {
    setSelectedCorridors((prev) =>
      prev.includes(corridor) ? prev.filter((c) => c !== corridor) : [...prev, corridor]
    );
    if (activeTab !== 'areas') setActiveTab('areas');
  }

  function handleClearCorridors() {
    setSelectedCorridors([]);
    if (activeTab !== 'areas') setActiveTab('areas');
  }

  function handleToggleTimeBand(band: CentralenTimeBandId) {
    setSelectedTimeBands((prev) =>
      prev.includes(band) ? prev.filter((b) => b !== band) : [...prev, band]
    );
    if (activeTab !== 'areas') setActiveTab('areas');
  }

  function handleClearTimeBands() {
    setSelectedTimeBands([]);
    if (activeTab !== 'areas') setActiveTab('areas');
  }

  function handleTogglePoiGroup(groupId: PoiFilterGroupId) {
    setSelectedPoiGroups((prev) => {
      const exists = prev.includes(groupId);
      const next = exists ? prev.filter((id) => id !== groupId) : [...prev, groupId];
      if (!exists) {
        const group = POI_FILTER_GROUPS.find((g) => g.id === groupId);
        if (group) {
          setActiveCategories((cats) => Array.from(new Set([...cats, ...group.categories])));
        }
      }
      return next;
    });
    if (activeTab !== 'areas') setActiveTab('areas');
  }

  function handleTogglePoiCategory(cat: PoiCategory) {
    setSelectedPoiCategories((prev) => {
      const exists = prev.includes(cat);
      const next = exists ? prev.filter((c) => c !== cat) : [...prev, cat];
      if (!exists) {
        setActiveCategories((cats) => (cats.includes(cat) ? cats : [...cats, cat]));
      }
      return next;
    });
    if (activeTab !== 'areas') setActiveTab('areas');
  }

  function handleApplyAssistantActions(actions: AssistantAction) {
    setUndoSnapshot({
      selectedNeighborhoodIds,
      selectedHomeIds,
      activeCategories,
      activeTab,
      highlightedNeighborhoodId,
    });

    if (actions.focusHomeIds && actions.focusHomeIds.length > 0) {
      setSelectedHomeIds(actions.focusHomeIds);
      setActiveTab('shortlist');
    }
    if (actions.focusNeighborhoodIds && actions.focusNeighborhoodIds.length > 0) {
      handleResetSuburbFilters();
      setSelectedNeighborhoodIds(actions.focusNeighborhoodIds);
      setActiveTab('areas');
      const targetId = actions.highlightNeighborhoodId ?? actions.focusNeighborhoodIds[0];
      if (highlightedNeighborhoodId === targetId) {
        setHighlightedNeighborhoodId(null);
        setTimeout(() => setHighlightedNeighborhoodId(targetId), 0);
      } else {
        setHighlightedNeighborhoodId(targetId);
      }
    }
    if (actions.enablePoiCategories && actions.enablePoiCategories.length > 0) {
      setActiveCategories((prev) =>
        Array.from(new Set([...prev, ...actions.enablePoiCategories!]))
      );
    }
    if (actions.flyTo) {
      setFlyToTarget({ lat: actions.flyTo.lat, lng: actions.flyTo.lng });
    }
  }

  function handleUndoAssistantView() {
    if (!undoSnapshot) return;
    setSelectedNeighborhoodIds(undoSnapshot.selectedNeighborhoodIds);
    setSelectedHomeIds(undoSnapshot.selectedHomeIds);
    setActiveCategories(undoSnapshot.activeCategories);
    setActiveTab(undoSnapshot.activeTab);
    setHighlightedNeighborhoodId(undoSnapshot.highlightedNeighborhoodId);
    setUndoSnapshot(null);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-screen flex flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg-app)' }}>
        <TopBar
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onStartTour={() => {
            setTourStep(0);
            setActiveTab('areas');
            setOpenMapPopover(null);
            setTourOpen(true);
          }}
          onOpenResources={() => {
            setAssistantOpen(false);
            setResourcesMounted(true);
            setResourcesOpen((open) => !open);
          }}
          onToggleAssistant={() => {
            setResourcesOpen(false);
            setAssistantMounted(true);
            setAssistantOpen((open) => !open);
          }}
          assistantOpen={assistantOpen}
          resourcesOpen={resourcesOpen}
          tourOpen={tourOpen}
          llmEnabled={llmEnabled}
          liveWeather={liveWeather}
          onRefreshWeather={() => void handleRefreshWeather()}
          isRefreshingWeather={isRefreshingWeather}
        />

        <ShareBanner
          payload={incomingShare}
          onMerge={() => {
            if (!incomingShare) return;
            const { merged, addedCount } = mergeShortlists(homes, incomingShare.homes);
            setHomes(merged);
            if (incomingShare.maxCommuteMinutes) {
              setMaxCommuteMinutes(incomingShare.maxCommuteMinutes);
            }
            if (incomingShare.office) setOffice(incomingShare.office);
            clearShareHash();
            setActiveTab('shortlist');
            showToast(`Merged ${addedCount} shared ${addedCount === 1 ? 'home' : 'homes'}.`);
          }}
          onReplace={() => {
            if (!incomingShare) return;
            setHomes(incomingShare.homes);
            setSelectedHomeIds([]);
            if (incomingShare.maxCommuteMinutes) {
              setMaxCommuteMinutes(incomingShare.maxCommuteMinutes);
            }
            if (incomingShare.office) setOffice(incomingShare.office);
            clearShareHash();
            setActiveTab('shortlist');
            showToast('Replaced shortlist with shared homes.');
          }}
          onDismiss={clearShareHash}
        />

        <SuburbFilterBar
          search={areaSearch}
          onSearchChange={(val) => {
            setAreaSearch(val);
            if (activeTab !== 'areas') setActiveTab('areas');
          }}
          selectedCorridors={selectedCorridors}
          onToggleCorridor={handleToggleCorridor}
          onClearCorridors={handleClearCorridors}
          selectedMunicipalities={selectedMunicipalities}
          onToggleMunicipality={handleToggleMunicipality}
          onClearMunicipalities={handleClearMunicipalities}
          selectedTimeBands={selectedTimeBands}
          onToggleTimeBand={handleToggleTimeBand}
          onClearTimeBands={handleClearTimeBands}
          selectedDriveBands={selectedDriveBands}
          onToggleDriveBand={handleToggleDriveBand}
          onClearDriveBands={handleClearDriveBands}
          selectedPoiGroups={selectedPoiGroups}
          onTogglePoiGroup={handleTogglePoiGroup}
          onClearPoiGroups={() => setSelectedPoiGroups([])}
          selectedPoiCategories={selectedPoiCategories}
          onTogglePoiCategory={handleTogglePoiCategory}
          onClearPoiCategories={() => setSelectedPoiCategories([])}
          selectedSafetyTiers={selectedSafetyTiers}
          onToggleSafetyTier={(tier) => {
            setSelectedSafetyTiers((prev) =>
              prev.includes(tier) ? prev.filter((x) => x !== tier) : [...prev, tier]
            );
            if (activeTab !== 'areas') setActiveTab('areas');
          }}
          onClearSafetyTiers={() => setSelectedSafetyTiers([])}
          selectedInterchanges={selectedInterchanges}
          onToggleInterchange={(id) => {
            setSelectedInterchanges((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
            );
            if (activeTab !== 'areas') setActiveTab('areas');
          }}
          onClearInterchanges={() => setSelectedInterchanges([])}
          minRentSek={minRentSek}
          maxRentSek={maxRentSek}
          onRentRangeChange={(min, max) => {
            setMinRentSek(min);
            setMaxRentSek(max);
          }}
          onClearAllFilters={handleClearAllFilters}
          availableFacets={availableFacets}
          hasAnyActiveFilter={
            hasActiveSuburbFilter ||
            selectedNeighborhoodIds.length > 0 ||
            minRentSek !== DEFAULT_MIN_RENT_SEK ||
            maxRentSek !== DEFAULT_MAX_RENT_SEK
          }
        />

        {/* Main Split-Pane Workspace */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* Left Sidebar Panel (resizable via drag handle or width slider) */}
          <aside
            data-left-sidebar="true"
            className={`${
              mobileView === 'panel' ? 'flex' : 'hidden'
            } md:flex flex-col w-full md:shrink-0 border-r overflow-hidden z-10`}
            style={{
              backgroundColor: 'var(--bg-app)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <style>{`@media (min-width: 768px) { aside[data-left-sidebar="true"] { width: ${leftWidth}px !important; } }`}</style>

            {/* Sidebar Tabs */}
            <nav
              role="tablist"
              aria-label={t('tabs.workspaceAria')}
              className="grid grid-cols-2 border-b shrink-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {[
                {
                  id: 'areas' as const,
                  label: t('tabs.areas', {
                    count: `${selectedNeighborhoodIds.length > 0 ? `${selectedNeighborhoodIds.length}/` : ''}${filteredAreas.length}`,
                  }),
                  icon: ShieldCheck,
                },
                {
                  id: 'shortlist' as const,
                  label: t('tabs.shortlist', { count: homes.length }),
                  icon: Bookmark,
                },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer"
                    style={{
                      borderColor: active ? 'var(--accent)' : 'transparent',
                      color: active ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex-1 overflow-y-auto">
              {activeTab === 'areas' && (
                <AreasPanel
                  office={office}
                  maxCommuteMinutes={maxCommuteMinutes}
                  minRentSek={minRentSek}
                  maxRentSek={maxRentSek}
                  pois={allKnownPois}
                  selectedNeighborhoodIds={selectedNeighborhoodIds}
                  totalCount={NEIGHBORHOODS.length}
                  highlightedNeighborhoodId={highlightedNeighborhoodId}
                  filteredAreas={filteredAreas}
                  liveWeather={liveWeather}
                  safetySnapshot={safetySnapshot}
                  activeCategories={activeCategories}
                  onToggleNeighborhood={stableToggleNeighborhood}
                  onSelectAllNeighborhoods={(ids) => setSelectedNeighborhoodIds(ids)}
                  onClearSelectedNeighborhoods={handleClearSuburbsAndFilters}
                />
              )}

              {activeTab === 'shortlist' && (
                <ShortlistPanel
                  homes={homes}
                  office={office}
                  maxCommuteMinutes={maxCommuteMinutes}
                  pois={pois}
                  selectedHomeIds={selectedHomeIds}
                  compareIds={selectedHomeIds}
                  onAddHome={(h) => {
                    setHomes((prev) => [h, ...prev]);
                    setSelectedHomeIds((prev) => [...prev, h.id]);
                    showToast(`Saved "${h.customName?.trim() || h.title}" to shortlist.`);
                  }}
                  onUpdateHome={(updated) =>
                    setHomes((prev) => prev.map((h) => (h.id === updated.id ? updated : h)))
                  }
                  onDeleteHome={(id) => {
                    setHomes((prev) => prev.filter((h) => h.id !== id));
                    setSelectedHomeIds((prev) => prev.filter((x) => x !== id));
                  }}
                  onSelectHome={handleSelectHome}
                  onSelectAllHomes={() => setSelectedHomeIds(homes.map((h) => h.id))}
                  onClearSelectedHomes={() => setSelectedHomeIds([])}
                  onToggleCompare={handleSelectHome}
                  onOpenCompare={() => setCompareOpen(true)}
                  onClearSamples={() => {
                    const remaining = homes.filter((h) => !h.isSample);
                    const remainingIds = new Set(remaining.map((h) => h.id));
                    setHomes(remaining);
                    setSelectedHomeIds((prev) => prev.filter((id) => remainingIds.has(id)));
                  }}
                  onLoadSamples={() => {
                    setHomes(SAMPLE_HOMES);
                    setSelectedHomeIds([]);
                  }}
                  onShare={handleShare}
                  onExportJson={handleExportJson}
                  onImportJson={handleImportJson}
                  onStartPickHome={() => {
                    setPickMode('home');
                    setMobileView('map');
                  }}
                  isPickingHome={pickMode === 'home'}
                  pickedCoords={pickedCoords}
                  onClearPickedCoords={() => setPickedCoords(null)}
                  liveWeather={liveWeather}
                  onNotify={showToast}
                  onOpenSuburbCard={(hoodId) => {
                    handleResetSuburbFilters();
                    setSelectedNeighborhoodIds([hoodId]);
                    setActiveTab('areas');
                    setMobileView('panel');
                    if (highlightedNeighborhoodId === hoodId) {
                      setHighlightedNeighborhoodId(null);
                      setTimeout(() => setHighlightedNeighborhoodId(hoodId), 0);
                    } else {
                      setHighlightedNeighborhoodId(hoodId);
                    }
                    const targetHood = NEIGHBORHOODS.find((n) => n.id === hoodId);
                    if (targetHood) {
                      setFlyToTarget(targetHood.center);
                    }
                  }}
                />
              )}
            </div>
          </aside>

          {/* Left Drag Handle */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize left sidebar"
            onPointerDown={() => startDrag('left')}
            className="hidden md:flex w-2 shrink-0 items-center justify-center cursor-col-resize hover:bg-[var(--accent-soft)] transition-colors z-10"
            style={{ backgroundColor: 'var(--bg-muted)' }}
            title="Drag to resize left menu"
          >
            <GripVertical className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
          </div>

          {/* Interactive Map */}
          <main
            className={`${
              mobileView === 'map' ? 'block' : 'hidden'
            } md:block flex-1 min-w-0 h-full relative`}
          >
            <MapControlsOverlay
              openPopover={openMapPopover}
              onOpenPopoverChange={setOpenMapPopover}
              maxCommuteMinutes={maxCommuteMinutes}
              onMaxCommuteChange={setMaxCommuteMinutes}
              activeCategories={activeCategories}
              onToggleCategory={handleToggleCategory}
              showNeighborhoods={showNeighborhoods}
              onToggleNeighborhoods={() => setShowNeighborhoods((v) => !v)}
              showCatchZones={showCatchZones}
              onToggleCatchZones={() => setShowCatchZones((v) => !v)}
              office={office}
              onResetOffice={() => setOffice(CENTRALEN_DESTINATION)}
              onStartPickOffice={() => {
                setPickMode((m) => (m === 'office' ? 'none' : 'office'));
                setMobileView('map');
              }}
              isPickingOffice={pickMode === 'office'}
              poiStatus={poiStatus}
              usedFallback={usedFallback}
              minRentSek={minRentSek}
              maxRentSek={maxRentSek}
              onRentRangeChange={(min, max) => {
                setMinRentSek(min);
                setMaxRentSek(max);
              }}
            />
            <StockholmMap
              theme={theme}
              office={office}
              maxCommuteMinutes={maxCommuteMinutes}
              minRentSek={minRentSek}
              maxRentSek={maxRentSek}
              activeCategories={activeCategories}
              pois={pois}
              showNeighborhoods={showNeighborhoods}
              showCatchZones={showCatchZones}
              homes={homes}
              selectedHomeIds={selectedHomeIds}
              selectedNeighborhoodIds={selectedNeighborhoodIds}
              filteredNeighborhoodIds={filteredNeighborhoodIds}
              hasActiveSuburbFilter={hasActiveSuburbFilter}
              activeLineFilter={derivedLineFilter}
              flyToTarget={flyToTarget}
              pickMode={pickMode}
              onMapPick={handleMapPick}
              onSelectHome={handleSelectHome}
              onToggleNeighborhood={handleToggleNeighborhood}
              onClearSelectedNeighborhoods={handleClearSuburbsAndFilters}
              onResetSuburbFilters={handleResetSuburbFilters}
            />
          </main>

          {/* Right Drag Handle (when Assistant or Rental Sites panel is open on lg+) */}
          {(resourcesOpen || assistantOpen) && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize right panel"
              onPointerDown={() => startDrag('right')}
              className="hidden lg:flex w-2 shrink-0 items-center justify-center cursor-col-resize hover:bg-[var(--accent-soft)] transition-colors z-10"
              style={{ backgroundColor: 'var(--bg-muted)' }}
              title="Drag to resize right panel"
            >
              <GripVertical className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
            </div>
          )}

          {/* Docked / Slide-over Right Assistant Panel */}
          {assistantMounted && (
            <Suspense fallback={null}>
              <AssistantPanel
                isOpen={assistantOpen}
                onClose={() => setAssistantOpen(false)}
                width={rightWidth}
                office={office}
                maxCommuteMinutes={maxCommuteMinutes}
                pois={allKnownPois}
                liveWeather={liveWeather}
                selectedNeighborhoodIds={selectedNeighborhoodIds}
                filteredNeighborhoodIds={filteredNeighborhoodIds}
                hasActiveSuburbFilter={hasActiveSuburbFilter}
                onApplyActions={handleApplyAssistantActions}
                onUndoLastView={handleUndoAssistantView}
                canUndoView={Boolean(undoSnapshot)}
                onLlmStateChange={(s) => setLlmEnabled(s.isEnabled)}
                cachedPoisCount={dataCacheMeta?.totalPois ?? cachedAllPois.length}
                dataCacheMeta={dataCacheMeta}
                cacheProgress={cacheProgress}
                onCacheAllData={() => void handleCacheAllData(Boolean(dataCacheMeta))}
                onCancelCacheAll={handleCancelCacheAll}
                onClearDataCache={() => void handleClearDataCache()}
                isCachingAll={isCachingAll}
                safetySnapshot={safetySnapshot}
                legendSnapshot={legendSnapshot}
                homes={homes}
                selectedHomeIds={selectedHomeIds}
                roadRouting={roadSnapshot}
              />
            </Suspense>
          )}

          {/* Docked / Slide-over Right Rental Sites & Sources Panel */}
          {resourcesMounted && (
            <Suspense fallback={null}>
              <ResourcesModal
                isOpen={resourcesOpen}
                onClose={() => setResourcesOpen(false)}
                width={rightWidth}
              />
            </Suspense>
          )}

          {/* Mobile View Switcher */}
          <div className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-[1200] flex rounded-full border shadow-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setMobileView('map')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: mobileView === 'map' ? 'var(--accent)' : 'transparent',
                color: mobileView === 'map' ? '#ffffff' : 'var(--text-primary)',
              }}
            >
              <MapIcon className="w-3.5 h-3.5" />
              {t('tabs.mobileMap')}
            </button>
            <button
              type="button"
              onClick={() => setMobileView('panel')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: mobileView === 'panel' ? 'var(--accent)' : 'transparent',
                color: mobileView === 'panel' ? '#ffffff' : 'var(--text-primary)',
              }}
            >
              <Layers className="w-3.5 h-3.5" />
              {t('tabs.mobileSidebar')}
            </button>
          </div>
        </div>

        {/* Spring Frosted-Glass Bottom Popup (auto-fades after 3s with shrinking countdown bar) */}
        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: 28, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{
                opacity: 0,
                y: 16,
                scale: 0.94,
                transition: { duration: 0.22, ease: 'easeIn' },
              }}
              transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.8 }}
              className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-[2200] rounded-2xl border shadow-xl backdrop-blur-md overflow-hidden max-w-[92vw]"
              style={{
                backgroundColor:
                  theme === 'dark' ? 'rgba(30, 41, 59, 0.88)' : 'rgba(255, 255, 255, 0.9)',
                borderColor: 'var(--accent)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium">
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                <span className="truncate">{toast.message}</span>
                <button
                  type="button"
                  aria-label="Close notification"
                  onClick={() => {
                    if (toastTimerRef.current) {
                      clearTimeout(toastTimerRef.current);
                      toastTimerRef.current = null;
                    }
                    setToast(null);
                  }}
                  className="p-0.5 rounded-full hover:bg-[var(--bg-muted)] cursor-pointer shrink-0 transition-colors"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <motion.div
                key={toast.id}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: toast.durationMs / 1000, ease: 'linear' }}
                className="h-[2px] w-full"
                style={{ transformOrigin: 'left', backgroundColor: 'var(--accent)' }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {compareOpen && (
          <Suspense fallback={null}>
            <CompareModal
              isOpen={compareOpen}
              onClose={() => setCompareOpen(false)}
              homes={comparedHomes}
              office={office}
              maxCommuteMinutes={maxCommuteMinutes}
              pois={pois}
            />
          </Suspense>
        )}

        {tourOpen && (
          <Suspense fallback={null}>
            <GuidedTour
              isOpen={tourOpen}
              stepIndex={tourStep}
              onNext={() => setTourStep((s) => s + 1)}
              onBack={() => setTourStep((s) => Math.max(0, s - 1))}
              onClose={() => {
                setTourOpen(false);
                setAssistantOpen(false);
                setOpenMapPopover(null);
              }}
              onSelectTab={(tab) => setActiveTab(tab)}
              onSetMapPopover={setOpenMapPopover}
              onSetAssistantOpen={(open) => setAssistantOpen(open)}
            />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
