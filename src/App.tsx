import { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Bookmark, GripVertical, Layers, Map as MapIcon, ShieldCheck } from 'lucide-react';
import { CENTRALEN_DESTINATION } from './data/metro';
import { DEFAULT_MAX_RENT_SEK, DEFAULT_MIN_RENT_SEK } from './data/neighborhoods';
import { FALLBACK_POIS } from './data/fallbackPois';
import { SAMPLE_HOMES } from './data/sampleHomes';
import { fetchPoisWithFallback } from './lib/overpass';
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
import { CompareModal } from './components/CompareModal';
import { GuidedTour } from './components/GuidedTour';
import { LayerControls } from './components/LayerControls';
import { ResourcesModal } from './components/ResourcesModal';
import { ShareBanner } from './components/ShareBanner';
import { ShortlistPanel } from './components/ShortlistPanel';
import { StockholmMap } from './components/StockholmMap';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_MAX_COMMUTE_MINUTES,
  type LatLng,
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

  const [activeCategories, setActiveCategories] = useState<PoiCategory[]>([
    'ica',
    'gym',
    'salon',
    'train_station',
    'tram_stop',
    'bus_stop',
  ]);
  const [pois, setPois] = useState<PoiItem[]>(FALLBACK_POIS);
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
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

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

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }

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

  function handleToggleNeighborhood(hood: Neighborhood) {
    setSelectedNeighborhoodIds((prev) => {
      const exists = prev.includes(hood.id);
      if (exists) {
        return prev.filter((id) => id !== hood.id);
      }
      setFlyToTarget({ lat: hood.center.lat, lng: hood.center.lng });
      return [...prev, hood.id];
    });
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
          onOpenResources={() => setResourcesOpen((open) => !open)}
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
              aria-label="Workspace sections"
              className="grid grid-cols-3 border-b shrink-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {[
                { id: 'layers' as const, label: 'Explore', icon: Layers },
                { id: 'areas' as const, label: 'Areas', icon: ShieldCheck },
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
                  onRentRangeChange={(min, max) => {
                    setMinRentSek(min);
                    setMaxRentSek(max);
                  }}
                  pois={pois}
                  selectedNeighborhoodIds={selectedNeighborhoodIds}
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
              flyToTarget={flyToTarget}
              pickMode={pickMode}
              onMapPick={handleMapPick}
              onSelectHome={handleSelectHome}
              onToggleNeighborhood={handleToggleNeighborhood}
              onClearSelectedNeighborhoods={() => setSelectedNeighborhoodIds([])}
            />
          </main>

          {/* Right Drag Handle (when Rental Sites panel is open) */}
          {resourcesOpen && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize rental sites panel"
              onPointerDown={() => startDrag('right')}
              className="hidden md:flex w-2 shrink-0 items-center justify-center cursor-col-resize hover:bg-[var(--accent-soft)] transition-colors z-10"
              style={{ backgroundColor: 'var(--bg-muted)' }}
              title="Drag to resize rental sites panel"
            >
              <GripVertical className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
            </div>
          )}

          {/* Docked Right Rental Sites & Sources Panel */}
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

        {/* Toast */}
        {toast && (
          <div
            role="status"
            className="fixed bottom-16 md:bottom-5 right-5 z-[2200] rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xl"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            {toast}
          </div>
        )}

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
          onClose={() => setTourOpen(false)}
          onSelectTab={(tab) => setActiveTab(tab)}
        />
      </div>
    </MotionConfig>
  );
}
