import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { Bookmark, ChevronDown, ChevronUp, CloudSnow, GripVertical, Layers, Map as MapIcon, ShieldCheck, SlidersHorizontal, Sun, Wind, X } from 'lucide-react';
import { CENTRALEN_DESTINATION } from './data/metro';
import { DEFAULT_MAX_RENT_SEK, DEFAULT_MIN_RENT_SEK, NEIGHBORHOODS } from './data/neighborhoods';
import { FALLBACK_POIS } from './data/fallbackPois';
import { SAMPLE_HOMES } from './data/sampleHomes';
import {
  cacheAllStockholmData,
  clearPoiCache,
  fetchPoisWithFallback,
  POI_CATEGORY_META,
  type CacheAllProgress,
} from './lib/overpass';
import {
  clearAllDataCache,
  loadAllCachedPois,
  loadCacheMeta,
  type DataCacheMeta,
} from './lib/dataCache';
import { fetchStockholmWeather } from './lib/weather';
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
import { AssistantPanel } from './components/AssistantPanel';
import { CompareModal } from './components/CompareModal';
import { GuidedTour } from './components/GuidedTour';
import { LayerControls } from './components/LayerControls';
import { ResourcesModal } from './components/ResourcesModal';
import { ShareBanner } from './components/ShareBanner';
import { ShortlistPanel } from './components/ShortlistPanel';
import { StockholmMap } from './components/StockholmMap';
import { SuburbFilterBar } from './components/SuburbFilterBar';
import { TopBar } from './components/TopBar';
import {
  CENTRALEN_TIME_BANDS,
  filterNeighborhoods,
  getDirectToCentralenInfo,
  getTimeBandForMinutes,
  POI_FILTER_GROUPS,
  type CentralenTimeBandId,
  type CorridorOption,
  type LineFilter,
  type PoiFilterGroupId,
} from './lib/areaFilters';
import {
  DEFAULT_MAX_COMMUTE_MINUTES,
  type AssistantAction,
  type LatLng,
  type LiveStockholmWeather,
  type Neighborhood,
  type OfficeLocation,
  type PoiCategory,
  type PoiItem,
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
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [office, setOffice] = useState<OfficeLocation>(CENTRALEN_DESTINATION);
  const [maxCommuteMinutes, setMaxCommuteMinutes] = useState(DEFAULT_MAX_COMMUTE_MINUTES);
  const [minRentSek, setMinRentSek] = useState(DEFAULT_MIN_RENT_SEK);
  const [maxRentSek, setMaxRentSek] = useState(DEFAULT_MAX_RENT_SEK);
  const [areaSearch, setAreaSearch] = useState('');
  const [selectedCorridors, setSelectedCorridors] = useState<CorridorOption[]>([]);
  const [selectedTimeBands, setSelectedTimeBands] = useState<CentralenTimeBandId[]>([]);
  const [selectedPoiGroups, setSelectedPoiGroups] = useState<PoiFilterGroupId[]>([]);
  const [selectedPoiCategories, setSelectedPoiCategories] = useState<PoiCategory[]>([]);

  const [activeCategories, setActiveCategories] = useState<PoiCategory[]>([]);
  const [pois, setPois] = useState<PoiItem[]>([]);
  const [poiStatus, setPoiStatus] = useState<'idle' | 'loading' | 'ready'>('ready');
  const [usedFallback, setUsedFallback] = useState(false);

  const [showNeighborhoods, setShowNeighborhoods] = useState(true);
  const [showCatchZones, setShowCatchZones] = useState(true);

  const [homes, setHomes] = useState<SavedHome[]>(() => loadShortlist());
  const [selectedHomeId, setSelectedHomeId] = useState<string | null>(null);
  const [selectedNeighborhoodIds, setSelectedNeighborhoodIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [flyToTarget, setFlyToTarget] = useState<LatLng | null>(null);

  const [activeTab, setActiveTab] = useState<'layers' | 'areas' | 'shortlist'>('layers');
  const [mobileView, setMobileView] = useState<'map' | 'panel'>('map');
  const [pickMode, setPickMode] = useState<'none' | 'home' | 'office'>('none');
  const [pickedCoords, setPickedCoords] = useState<LatLng | null>(null);

  const [compareOpen, setCompareOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [llmEnabled, setLlmEnabled] = useState(false);
  const [highlightedNeighborhoodId, setHighlightedNeighborhoodId] = useState<string | null>(null);
  const [liveWeather, setLiveWeather] = useState<LiveStockholmWeather | null>(null);
  const [weatherExpanded, setWeatherExpanded] = useState(false);
  const [cachedAllPois, setCachedAllPois] = useState<PoiItem[]>([]);
  const [dataCacheMeta, setDataCacheMeta] = useState<DataCacheMeta | null>(null);
  const [isCachingAll, setIsCachingAll] = useState(false);
  const [cacheProgress, setCacheProgress] = useState<CacheAllProgress | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    selectedNeighborhoodIds: string[];
    activeCategories: PoiCategory[];
    activeTab: 'layers' | 'areas' | 'shortlist';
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
    loadAllCachedPois().then((cached) => {
      if (!cancelled && cached.length > 0) setCachedAllPois(cached);
    });
    loadCacheMeta().then((meta) => {
      if (!cancelled && meta) setDataCacheMeta(meta);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const cacheAbortRef = useRef<AbortController | null>(null);

  async function handleCacheAllData(forceRefresh = false) {
    if (isCachingAll) return;
    const controller = new AbortController();
    cacheAbortRef.current = controller;
    setIsCachingAll(true);
    setCacheProgress({
      completed: 0,
      total: 24,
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
          onIncrementalPois: (partial) => setCachedAllPois(partial),
        }
      );
      if (controller.signal.aborted) {
        const saved = await loadAllCachedPois();
        if (saved.length > 0) setCachedAllPois(saved);
        showToast('Caching paused — already-saved data is kept for resume.');
        return;
      }
      const all = await loadAllCachedPois();
      setCachedAllPois(all);
      setDataCacheMeta(meta);
      const refreshed = await fetchPoisWithFallback(activeCategories);
      setPois(refreshed.pois);
      setUsedFallback(refreshed.usedFallback);
      showToast(
        `Cached ${meta.totalPois.toLocaleString()} POIs (60-day cache: OSM, Wikipedia & SL) across ${meta.suburbsCount} suburbs.`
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
    showToast('Cleared local POI cache.');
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

  function showToast(msg: string, durationMs = 5000) {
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
    const parts: string[] = [];
    if (selectedCorridors.length > 0) parts.push(selectedCorridors.join(' + '));
    if (selectedTimeBands.length > 0) {
      const bandLabels = selectedTimeBands.map(
        (id) => CENTRALEN_TIME_BANDS.find((b) => b.id === id)?.label ?? id
      );
      parts.push(`${bandLabels.join(' / ')} to T-Centralen`);
    }
    if (selectedPoiGroups.length > 0) {
      parts.push(
        `POIs: ${selectedPoiGroups
          .map((id) => POI_FILTER_GROUPS.find((g) => g.id === id)?.label ?? id)
          .join(' + ')}`
      );
    }
    if (selectedPoiCategories.length > 0) {
      parts.push(
        `Amenities: ${selectedPoiCategories
          .map((c) => POI_CATEGORY_META[c].shortLabel)
          .join(' + ')}`
      );
    }
    if (areaSearch.trim()) parts.push(`"${areaSearch.trim()}"`);
    const summary =
      parts.length > 0
        ? `Showing ${filteredAreas.length} of ${NEIGHBORHOODS.length} areas · ${parts.join(' · ')}`
        : `Showing all ${filteredAreas.length} areas · Rent ${minRentSek.toLocaleString()}–${maxRentSek.toLocaleString()} SEK`;
    showToast(summary, 5000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaSearch, selectedCorridors, selectedTimeBands, selectedPoiGroups, selectedPoiCategories, minRentSek, maxRentSek]);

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
    setSelectedHomeId(id);
    const target = homes.find((h) => h.id === id);
    if (target) {
      setFlyToTarget({ lat: target.lat, lng: target.lng });
    }
  }

  function handleToggleNeighborhood(hood: Neighborhood, source?: 'card' | 'compass') {
    const exists = selectedNeighborhoodIds.includes(hood.id);
    const nextIds = exists
      ? selectedNeighborhoodIds.filter((id) => id !== hood.id)
      : [...selectedNeighborhoodIds, hood.id];
    setSelectedNeighborhoodIds(nextIds);
    if (!exists) {
      setFlyToTarget({ lat: hood.center.lat, lng: hood.center.lng });
    }

    if (source === 'compass') {
      const selectedHoods = NEIGHBORHOODS.filter((h) => nextIds.includes(h.id));
      if (selectedHoods.length >= 2) {
        setSelectedCorridors(Array.from(new Set(selectedHoods.map((h) => h.corridor))));
        setSelectedTimeBands(
          Array.from(
            new Set(
              selectedHoods.map((h) =>
                getTimeBandForMinutes(getDirectToCentralenInfo(h).totalMinutes)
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
        if (selectedTimeBands.length > 0) {
          const band = getTimeBandForMinutes(getDirectToCentralenInfo(single).totalMinutes);
          if (!selectedTimeBands.includes(band)) {
            setSelectedTimeBands([...selectedTimeBands, band]);
          }
        }
      }
    }
  }

  function handleToggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        showToast('You can compare up to 4 homes at once.');
        return prev;
      }
      return [...prev, id];
    });
  }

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
    () => homes.filter((h) => compareIds.includes(h.id)),
    [homes, compareIds]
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
        lineFilter: 'all',
        selectedTimeBands,
        selectedPoiGroups,
        selectedPoiCategories,
        pois: allKnownPois,
        office,
        maxCommuteMinutes,
      }),
    [areaSearch, selectedCorridors, selectedTimeBands, selectedPoiGroups, selectedPoiCategories, allKnownPois, office, maxCommuteMinutes]
  );

  const hasActiveSuburbFilter = Boolean(
    areaSearch.trim() ||
      selectedCorridors.length > 0 ||
      selectedTimeBands.length > 0 ||
      selectedPoiGroups.length > 0 ||
      selectedPoiCategories.length > 0
  );

  const filteredNeighborhoodIds = useMemo(
    () => filteredAreas.map((f) => f.hood.id),
    [filteredAreas]
  );

  function handleResetSuburbFilters() {
    setAreaSearch('');
    setSelectedCorridors([]);
    setSelectedTimeBands([]);
    setSelectedPoiGroups([]);
    setSelectedPoiCategories([]);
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
      activeCategories,
      activeTab,
      highlightedNeighborhoodId,
    });

    if (actions.focusNeighborhoodIds && actions.focusNeighborhoodIds.length > 0) {
      const anyHidden = actions.focusNeighborhoodIds.some(
        (id) => !filteredNeighborhoodIds.includes(id)
      );
      if (anyHidden) {
        setAreaSearch('');
        setSelectedCorridors([]);
        setSelectedTimeBands([]);
        setSelectedPoiGroups([]);
        setSelectedPoiCategories([]);
      }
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
            setActiveTab('layers');
            setTourOpen(true);
          }}
          onOpenResources={() => {
            setAssistantOpen(false);
            setResourcesOpen((open) => !open);
          }}
          onToggleAssistant={() => {
            setResourcesOpen(false);
            setAssistantOpen((open) => !open);
          }}
          assistantOpen={assistantOpen}
          llmEnabled={llmEnabled}
          shortlistCount={homes.length}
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
            setCompareIds([]);
            setSelectedHomeId(null);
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
          selectedTimeBands={selectedTimeBands}
          onToggleTimeBand={handleToggleTimeBand}
          onClearTimeBands={handleClearTimeBands}
          selectedPoiGroups={selectedPoiGroups}
          onTogglePoiGroup={handleTogglePoiGroup}
          onClearPoiGroups={() => setSelectedPoiGroups([])}
          selectedPoiCategories={selectedPoiCategories}
          onTogglePoiCategory={handleTogglePoiCategory}
          onClearPoiCategories={() => setSelectedPoiCategories([])}
          minRentSek={minRentSek}
          maxRentSek={maxRentSek}
          onRentRangeChange={(min, max) => {
            setMinRentSek(min);
            setMaxRentSek(max);
          }}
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
            {/* Fixed Live Stockholm Weather Pill (click to expand/compress) */}
            {liveWeather && (
              <div
                data-tour="weather-pill"
                className="shrink-0 border-b px-3 py-1.5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  aria-expanded={weatherExpanded}
                  onClick={() => setWeatherExpanded((v) => !v)}
                  className="w-full text-left rounded-xl border px-2.5 py-1 text-[10px] space-y-1 cursor-pointer transition-colors"
                  style={{
                    backgroundColor:
                      liveWeather.severity === 'harsh'
                        ? 'var(--warning-soft)'
                        : 'var(--bg-muted)',
                    borderColor:
                      liveWeather.severity === 'harsh'
                        ? 'var(--warning)'
                        : 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                      {liveWeather.severity === 'mild' ? (
                        <Sun className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                      ) : (
                        <CloudSnow className="w-3 h-3 shrink-0" style={{ color: 'var(--warning)' }} />
                      )}
                      <span className="truncate">
                        Stockholm: {liveWeather.temperatureC}°C (feels {liveWeather.feelsLikeC}°C) ·{' '}
                        {liveWeather.conditionLabel}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      <span className="inline-flex items-center gap-0.5">
                        <Wind className="w-2.5 h-2.5" />
                        {liveWeather.windKmh} km/h
                      </span>
                      {weatherExpanded ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </span>
                  </div>

                  {weatherExpanded && (
                    <div
                      className="pt-1.5 border-t space-y-1.5 text-[10px] leading-snug"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <div>{liveWeather.advisory}</div>
                      <div
                        className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {liveWeather.tempMaxC !== undefined && liveWeather.tempMinC !== undefined && (
                          <span>
                            Hi/Lo: <strong style={{ color: 'var(--text-primary)' }}>{liveWeather.tempMaxC}° / {liveWeather.tempMinC}°</strong>
                          </span>
                        )}
                        {liveWeather.windGustsKmh !== undefined && (
                          <span>
                            Gusts: <strong style={{ color: 'var(--text-primary)' }}>{liveWeather.windGustsKmh} km/h</strong>
                          </span>
                        )}
                        {liveWeather.sunrise && liveWeather.sunset && (
                          <span>
                            Daylight: <strong style={{ color: 'var(--text-primary)' }}>{liveWeather.sunrise}–{liveWeather.sunset}</strong>
                            {liveWeather.daylightHours !== undefined ? ` (${liveWeather.daylightHours}h)` : ''}
                          </span>
                        )}
                        {liveWeather.sunshineHours !== undefined && liveWeather.uvIndexMax !== undefined && (
                          <span>
                            Sun / UV: <strong style={{ color: 'var(--text-primary)' }}>{liveWeather.sunshineHours}h · UV {liveWeather.uvIndexMax}</strong>
                          </span>
                        )}
                        <span>
                          Rain / Snow:{' '}
                          <strong style={{ color: 'var(--text-primary)' }}>
                            {liveWeather.rainMm ?? liveWeather.precipitationMm} mm
                          </strong>
                          {liveWeather.snowDepthCm && liveWeather.snowDepthCm > 0
                            ? ` · ${liveWeather.snowDepthCm} cm snow`
                            : ''}
                          {liveWeather.precipProbMaxPct !== undefined
                            ? ` · ${liveWeather.precipProbMaxPct}%`
                            : ''}
                        </span>
                        {liveWeather.visibilityKm !== undefined && (
                          <span>
                            Visibility: <strong style={{ color: 'var(--text-primary)' }}>{liveWeather.visibilityKm} km</strong>
                          </span>
                        )}
                      </div>
                      {liveWeather.nextHours && liveWeather.nextHours.length > 0 && (
                        <div className="grid grid-cols-4 gap-1 pt-1">
                          {liveWeather.nextHours.map((pt) => (
                            <div
                              key={pt.timeLabel}
                              className="rounded-md border px-1.5 py-0.5 text-center tabular-nums"
                              style={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                              }}
                            >
                              <div className="text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                {pt.timeLabel}
                              </div>
                              <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                                {pt.tempC}°
                              </div>
                              <div className="text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                {pt.precipProbPct}%
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 pt-0.5" style={{ color: 'var(--text-muted)' }}>
                        <span>
                          Precip: {liveWeather.precipitationMm} mm
                          {liveWeather.extraWalkMinutes > 0
                            ? ` · +${liveWeather.extraWalkMinutes}m outdoor walk`
                            : ''}
                        </span>
                        <a
                          href="https://open-meteo.com/en/docs#latitude=59.3293&longitude=18.0686&current=temperature_2m,apparent_temperature,precipitation,wind_speed_10m,weather_code&hourly=temperature_2m,precipitation,wind_speed_10m&timezone=Europe%2FStockholm"
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="underline"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Open-Meteo Stockholm
                        </a>
                      </div>
                    </div>
                  )}
                </button>
              </div>
            )}

            {/* Sidebar Tabs */}
            <nav
              role="tablist"
              aria-label="Workspace sections"
              className="grid grid-cols-3 border-b shrink-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {[
                { id: 'layers' as const, label: 'Explore', icon: Layers },
                { id: 'areas' as const, label: `Areas (${selectedNeighborhoodIds.length > 0 ? `${selectedNeighborhoodIds.length}/` : ''}${filteredAreas.length})`, icon: ShieldCheck },
                { id: 'shortlist' as const, label: `Shortlist (${homes.length})`, icon: Bookmark },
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
              {activeTab === 'layers' && (
                <LayerControls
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
                />
              )}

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
                  onToggleNeighborhood={handleToggleNeighborhood}
                  onSelectAllNeighborhoods={(ids) => setSelectedNeighborhoodIds(ids)}
                  onClearSelectedNeighborhoods={() => setSelectedNeighborhoodIds([])}
                />
              )}

              {activeTab === 'shortlist' && (
                <ShortlistPanel
                  homes={homes}
                  office={office}
                  maxCommuteMinutes={maxCommuteMinutes}
                  pois={pois}
                  selectedHomeId={selectedHomeId}
                  compareIds={compareIds}
                  onAddHome={(h) => {
                    setHomes((prev) => [h, ...prev]);
                    setSelectedHomeId(h.id);
                    setFlyToTarget({ lat: h.lat, lng: h.lng });
                    showToast(`Saved "${h.title}" to shortlist.`);
                  }}
                  onUpdateHome={(updated) =>
                    setHomes((prev) => prev.map((h) => (h.id === updated.id ? updated : h)))
                  }
                  onDeleteHome={(id) => {
                    setHomes((prev) => prev.filter((h) => h.id !== id));
                    setCompareIds((prev) => prev.filter((x) => x !== id));
                  }}
                  onSelectHome={(id) => {
                    handleSelectHome(id);
                    setMobileView('map');
                  }}
                  onToggleCompare={handleToggleCompare}
                  onOpenCompare={() => setCompareOpen(true)}
                  onClearSamples={() => {
                    const remaining = homes.filter((h) => !h.isSample);
                    const remainingIds = new Set(remaining.map((h) => h.id));
                    setHomes(remaining);
                    setCompareIds((prev) => prev.filter((id) => remainingIds.has(id)));
                    setSelectedHomeId((prev) => (prev && remainingIds.has(prev) ? prev : null));
                  }}
                  onLoadSamples={() => {
                    setHomes(SAMPLE_HOMES);
                    setCompareIds([]);
                    setSelectedHomeId(null);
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
              selectedHomeId={selectedHomeId}
              selectedNeighborhoodIds={selectedNeighborhoodIds}
              filteredNeighborhoodIds={filteredNeighborhoodIds}
              hasActiveSuburbFilter={hasActiveSuburbFilter}
              activeLineFilter={derivedLineFilter}
              flyToTarget={flyToTarget}
              pickMode={pickMode}
              onMapPick={handleMapPick}
              onSelectHome={handleSelectHome}
              onToggleNeighborhood={handleToggleNeighborhood}
              onClearSelectedNeighborhoods={() => setSelectedNeighborhoodIds([])}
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
          />

          {/* Docked / Slide-over Right Rental Sites & Sources Panel */}
          <ResourcesModal
            isOpen={resourcesOpen}
            onClose={() => setResourcesOpen(false)}
            width={rightWidth}
          />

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
              Map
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
              Sidebar
            </button>
          </div>
        </div>

        {/* Spring Frosted-Glass Bottom Popup (auto-fades after 5s with shrinking countdown bar) */}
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

        <CompareModal
          isOpen={compareOpen}
          onClose={() => setCompareOpen(false)}
          homes={comparedHomes}
          office={office}
          maxCommuteMinutes={maxCommuteMinutes}
          pois={pois}
        />

        <GuidedTour
          isOpen={tourOpen}
          stepIndex={tourStep}
          onNext={() => setTourStep((s) => s + 1)}
          onBack={() => setTourStep((s) => Math.max(0, s - 1))}
          onClose={() => {
            setTourOpen(false);
            setAssistantOpen(false);
          }}
          onSelectTab={(tab) => setActiveTab(tab)}
          onSetAssistantOpen={(open) => setAssistantOpen(open)}
        />
      </div>
    </MotionConfig>
  );
}
