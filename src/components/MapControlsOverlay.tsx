import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BedDouble,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Castle,
  Clock,
  Crosshair,
  Dumbbell,
  Film,
  Flame,
  GraduationCap,
  Hospital,
  Info,
  Landmark,
  Layers,
  MapPin,
  Pill,
  Plane,
  RotateCcw,
  Scissors,
  Shield,
  Ship,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Store,
  TrainFront,
  TramFront,
  Trees,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { DEFAULT_MAX_RENT_SEK, DEFAULT_MIN_RENT_SEK } from '../data/neighborhoods';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getPoiCategoryShortLabel,
  POI_CATEGORY_META,
  PRIMARY_POI_CATEGORIES,
  SECONDARY_POI_CATEGORIES,
} from '../lib/overpass';
import type { OfficeLocation, PoiCategory } from '../types';

export type MapControlPopoverId = 'layers' | 'config' | 'legend';

const POI_LUCIDE_ICON: Record<PoiCategory, React.ComponentType<{ className?: string }>> = {
  ica: ShoppingBasket,
  hemkop: Store,
  coop: ShoppingCart,
  gym: Dumbbell,
  salon: Scissors,
  park: Trees,
  school: GraduationCap,
  university: Landmark,
  office_complex: Briefcase,
  pharmacy: Pill,
  clinic: Stethoscope,
  other_grocer: ShoppingCart,
  pub_restaurant: UtensilsCrossed,
  cinema: Film,
  library: BookOpen,
  mall: ShoppingBag,
  museum_historic: Castle,
  hotel: BedDouble,
  police_station: Shield,
  fire_station: Flame,
  hospital: Hospital,
  train_station: TrainFront,
  tram_stop: TramFront,
  bus_stop: Bus,
  airport: Plane,
  ferry: Ship,
};

export interface MapControlsOverlayProps {
  openPopover: MapControlPopoverId | null;
  onOpenPopoverChange: (next: MapControlPopoverId | null) => void;
  maxCommuteMinutes: number;
  onMaxCommuteChange: (minutes: number) => void;
  activeCategories: PoiCategory[];
  onToggleCategory: (category: PoiCategory) => void;
  showNeighborhoods: boolean;
  onToggleNeighborhoods: () => void;
  showCatchZones: boolean;
  onToggleCatchZones: () => void;
  office: OfficeLocation;
  onResetOffice: () => void;
  onStartPickOffice: () => void;
  isPickingOffice: boolean;
  poiStatus: 'idle' | 'loading' | 'ready';
  usedFallback: boolean;
  minRentSek?: number;
  maxRentSek?: number;
  onRentRangeChange?: (minRentSek: number, maxRentSek: number) => void;
}

export function MapControlsOverlay({
  openPopover,
  onOpenPopoverChange,
  maxCommuteMinutes,
  onMaxCommuteChange,
  activeCategories,
  onToggleCategory,
  showNeighborhoods,
  onToggleNeighborhoods,
  showCatchZones,
  onToggleCatchZones,
  office,
  onResetOffice,
  onStartPickOffice,
  isPickingOffice,
  poiStatus,
  usedFallback,
  minRentSek = DEFAULT_MIN_RENT_SEK,
  maxRentSek = DEFAULT_MAX_RENT_SEK,
  onRentRangeChange,
}: MapControlsOverlayProps) {
  const { lang, t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openPopover) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onOpenPopoverChange(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onOpenPopoverChange(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openPopover, onOpenPopoverChange]);

  const hasCustomConfig =
    !office.isDefault ||
    minRentSek !== DEFAULT_MIN_RENT_SEK ||
    maxRentSek !== DEFAULT_MAX_RENT_SEK ||
    maxCommuteMinutes !== 60;

  const togglePopover = (id: MapControlPopoverId) => {
    onOpenPopoverChange(openPopover === id ? null : id);
  };

  return (
    <div
      ref={containerRef}
      className="absolute top-3 left-12 sm:left-14 z-[1050] flex flex-col items-start gap-2 pointer-events-auto"
    >
      {/* Floating Toolbar Pills */}
      <div
        role="toolbar"
        aria-label={t('mapControls.toolbarAria')}
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          aria-expanded={openPopover === 'layers'}
          onClick={() => togglePopover('layers')}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-md backdrop-blur-md transition-colors cursor-pointer"
          style={{
            backgroundColor: openPopover === 'layers' ? 'var(--accent)' : 'var(--bg-surface)',
            borderColor: openPopover === 'layers' ? 'var(--accent)' : 'var(--border-subtle)',
            color: openPopover === 'layers' ? '#ffffff' : 'var(--text-primary)',
          }}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{t('mapControls.layers')}</span>
          {activeCategories.length > 0 && (
            <span
              className="inline-flex items-center justify-center min-w-[1.1rem] h-4 px-1 rounded-full text-[10px] font-bold tabular-nums"
              style={{
                backgroundColor: openPopover === 'layers' ? 'rgba(255,255,255,0.22)' : 'var(--accent-soft)',
                color: openPopover === 'layers' ? '#ffffff' : 'var(--accent)',
              }}
            >
              {activeCategories.length}
            </span>
          )}
        </button>

        <button
          type="button"
          aria-expanded={openPopover === 'config'}
          onClick={() => togglePopover('config')}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-md backdrop-blur-md transition-colors cursor-pointer"
          style={{
            backgroundColor: openPopover === 'config' ? 'var(--accent)' : 'var(--bg-surface)',
            borderColor: openPopover === 'config' ? 'var(--accent)' : 'var(--border-subtle)',
            color: openPopover === 'config' ? '#ffffff' : 'var(--text-primary)',
          }}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{t('mapControls.config')}</span>
          {hasCustomConfig && openPopover !== 'config' && (
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: 'var(--accent)' }}
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          aria-expanded={openPopover === 'legend'}
          onClick={() => togglePopover('legend')}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-md backdrop-blur-md transition-colors cursor-pointer"
          style={{
            backgroundColor: openPopover === 'legend' ? 'var(--accent)' : 'var(--bg-surface)',
            borderColor: openPopover === 'legend' ? 'var(--accent)' : 'var(--border-subtle)',
            color: openPopover === 'legend' ? '#ffffff' : 'var(--text-primary)',
          }}
        >
          <Info className="w-3.5 h-3.5" />
          <span>{t('mapControls.legend')}</span>
        </button>
      </div>

      {/* Popover Panel */}
      <AnimatePresence>
        {openPopover && (
          <motion.div
            key={openPopover}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            data-tour={
              openPopover === 'layers'
                ? 'poi-layers'
                : openPopover === 'config'
                  ? 'commute-controls'
                  : 'map-legend'
            }
            className="w-[340px] max-w-[calc(100vw-4.5rem)] max-h-[70vh] overflow-y-auto rounded-xl border p-3.5 shadow-2xl space-y-3.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {/* Header with Close button */}
            <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {openPopover === 'layers'
                  ? t('mapControls.layers')
                  : openPopover === 'config'
                    ? t('mapControls.config')
                    : t('mapControls.legend')}
              </span>
              <button
                type="button"
                aria-label={t('ai.close')}
                onClick={() => onOpenPopoverChange(null)}
                className="p-1 rounded-md hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* LAYERS POPOVER */}
            {openPopover === 'layers' && (
              <div className="space-y-3.5">
                {/* Map Overlays */}
                <section className="space-y-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                    <Layers className="w-3.5 h-3.5" />
                    {t('explore.mapOverlays')}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      aria-pressed={showCatchZones}
                      onClick={onToggleCatchZones}
                      className="flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor: showCatchZones ? 'var(--accent-soft)' : 'var(--bg-muted)',
                        borderColor: showCatchZones ? 'var(--accent)' : 'var(--border-subtle)',
                        color: showCatchZones ? 'var(--accent)' : 'var(--text-secondary)',
                      }}
                    >
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        {t('explore.commuteZones')}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={showNeighborhoods}
                      onClick={onToggleNeighborhoods}
                      className="flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor: showNeighborhoods ? 'var(--accent-soft)' : 'var(--bg-muted)',
                        borderColor: showNeighborhoods ? 'var(--accent)' : 'var(--border-subtle)',
                        color: showNeighborhoods ? 'var(--accent)' : 'var(--text-secondary)',
                      }}
                    >
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" />
                        {t('explore.suburbZones')}
                      </span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-1 rounded-full inline-block" style={{ backgroundColor: 'var(--sl-red)' }} />
                      {t('explore.redLine')}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-1 rounded-full inline-block" style={{ backgroundColor: 'var(--sl-green)' }} />
                      {t('explore.greenLine')}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-1 rounded-full inline-block" style={{ backgroundColor: 'var(--sl-blue)' }} />
                      {t('explore.blueLine')}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-1 rounded-full inline-block" style={{ backgroundColor: 'var(--sl-commuter)' }} />
                      {t('explore.commuterLine')}
                    </span>
                  </div>
                </section>

                {/* Primary Daily Layers */}
                <section className="space-y-2 pt-2.5 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      {t('explore.dailyEssentials')}
                    </h3>
                    {poiStatus === 'loading' && (
                      <span className="text-[11px]" style={{ color: 'var(--accent)' }}>
                        {t('explore.loadingOsm')}
                      </span>
                    )}
                    {poiStatus === 'ready' && usedFallback && (
                      <span
                        className="text-[11px]"
                        style={{ color: 'var(--text-muted)' }}
                        title={t('explore.curatedBackupTitle')}
                      >
                        {t('explore.curatedBackup')}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PRIMARY_POI_CATEGORIES.map((cat) => {
                      const meta = POI_CATEGORY_META[cat];
                      const Icon = POI_LUCIDE_ICON[cat];
                      const active = activeCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onToggleCategory(cat)}
                          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer"
                          style={{
                            backgroundColor: active ? `${meta.color}18` : 'var(--bg-muted)',
                            borderColor: active ? meta.color : 'var(--border-subtle)',
                            color: active ? meta.color : 'var(--text-secondary)',
                          }}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          {getPoiCategoryShortLabel(cat, lang)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider mb-2 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                      <Sparkles className="w-3 h-3" />
                      {t('explore.lifestyleCulture')}
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {SECONDARY_POI_CATEGORIES.map((cat) => {
                        const meta = POI_CATEGORY_META[cat];
                        const Icon = POI_LUCIDE_ICON[cat];
                        const active = activeCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onToggleCategory(cat)}
                            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer"
                            style={{
                              backgroundColor: active ? `${meta.color}18` : 'var(--bg-muted)',
                              borderColor: active ? meta.color : 'var(--border-subtle)',
                              color: active ? meta.color : 'var(--text-secondary)',
                            }}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            {getPoiCategoryShortLabel(cat, lang)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* CONFIG POPOVER */}
            {openPopover === 'config' && (
              <div className="space-y-3.5">
                {/* Office & Commute Target */}
                <section className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                      <div>
                        <h2 className="text-sm font-semibold leading-tight">{office.name}</h2>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {office.address}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={onStartPickOffice}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium border transition-colors cursor-pointer"
                        style={{
                          backgroundColor: isPickingOffice ? 'var(--accent)' : 'var(--bg-muted)',
                          color: isPickingOffice ? '#ffffff' : 'var(--text-secondary)',
                          borderColor: isPickingOffice ? 'var(--accent)' : 'var(--border-subtle)',
                        }}
                        title={t('explore.moveTitle')}
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                        {isPickingOffice ? t('explore.clickMap') : t('explore.moveBtn')}
                      </button>
                      {!office.isDefault && (
                        <button
                          type="button"
                          onClick={onResetOffice}
                          className="inline-flex items-center gap-1 rounded-lg p-1.5 text-xs border cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-muted)',
                            color: 'var(--text-secondary)',
                            borderColor: 'var(--border-subtle)',
                          }}
                          title={t('explore.resetOfficeTitle')}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="max-commute-slider" className="font-medium flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                        {t('explore.maxCommuteLabel')}
                      </label>
                      <span
                        className="tabular-nums font-bold px-2 py-0.5 rounded-full text-xs"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        {t('explore.minutesValue', { min: maxCommuteMinutes })}
                      </span>
                    </div>
                    <input
                      id="max-commute-slider"
                      aria-label={t('explore.maxCommuteLabel')}
                      type="range"
                      min={15}
                      max={60}
                      step={5}
                      value={maxCommuteMinutes}
                      onChange={(e) => onMaxCommuteChange(Number(e.target.value))}
                      className="w-full accent-[var(--accent)] cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      <span>15m</span>
                      <span>30m</span>
                      <span>{t('explore.target60m')}</span>
                    </div>
                    <p className="text-[11px] pt-1" style={{ color: 'var(--text-muted)' }}>
                      {t('explore.winterPaceNote')}
                    </p>
                  </div>
                </section>

                {/* Rent Search Config */}
                {onRentRangeChange && (
                  <section
                    className="pt-2.5 border-t space-y-1.5 text-[11px]"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--text-primary)' }}>
                        <span>{t('filters.rentLabel')}</span>
                        <span
                          className="inline-flex items-center cursor-help"
                          style={{ color: 'var(--text-muted)' }}
                          title={`${t('filters.rentNote')} — ${t('filters.rentNoteTitle')}`}
                          aria-label={t('filters.rentNote')}
                        >
                          <Info className="w-3 h-3" />
                        </span>
                      </span>
                      {(minRentSek !== DEFAULT_MIN_RENT_SEK || maxRentSek !== DEFAULT_MAX_RENT_SEK) && (
                        <button
                          type="button"
                          onClick={() => onRentRangeChange(DEFAULT_MIN_RENT_SEK, DEFAULT_MAX_RENT_SEK)}
                          className="text-[10px] underline font-semibold cursor-pointer"
                          style={{ color: 'var(--accent)' }}
                        >
                          {t('filters.clear')}
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step={1000}
                        min={0}
                        max={maxRentSek}
                        aria-label={t('filters.rentMinAria')}
                        value={minRentSek}
                        onChange={(e) => onRentRangeChange(Math.max(0, Number(e.target.value) || 0), maxRentSek)}
                        className="w-24 rounded-md border px-2 py-1 text-[11px] tabular-nums"
                        style={{
                          backgroundColor: 'var(--bg-app)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                      <span style={{ color: 'var(--text-muted)' }}>–</span>
                      <input
                        type="number"
                        step={1000}
                        min={minRentSek}
                        aria-label={t('filters.rentMaxAria')}
                        value={maxRentSek}
                        onChange={(e) =>
                          onRentRangeChange(minRentSek, Math.max(minRentSek, Number(e.target.value) || minRentSek))
                        }
                        className="w-24 rounded-md border px-2 py-1 text-[11px] tabular-nums"
                        style={{
                          backgroundColor: 'var(--bg-app)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                      <span style={{ color: 'var(--text-muted)' }}>{t('filters.rentCurrency')}</span>
                    </div>
                    <p className="text-[10px] italic" style={{ color: 'var(--text-muted)' }}>
                      {t('filters.rentNote')}
                    </p>
                  </section>
                )}
              </div>
            )}

            {/* LEGEND POPOVER */}
            {openPopover === 'legend' && (
              <div className="space-y-3 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {/* Transit Symbols */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    {t('explore.transitSymbolsTitle')}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-black bg-white border-2 shrink-0" style={{ borderColor: 'var(--sl-red)', color: 'var(--sl-red)' }}>
                        T
                      </span>
                      <span><strong>Tunnelbana</strong> — {t('explore.symbol.T.desc')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-black text-white shrink-0" style={{ backgroundColor: '#BE185D' }}>
                        J
                      </span>
                      <span><strong>{t('explore.symbol.J.name')}</strong> — {t('explore.symbol.J.desc')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-black text-white shrink-0" style={{ backgroundColor: '#D97706' }}>
                        L
                      </span>
                      <span><strong>{t('explore.symbol.L.name')}</strong> — {t('explore.symbol.L.desc')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-black text-white shrink-0" style={{ backgroundColor: '#0284C7' }}>
                        B
                      </span>
                      <span><strong>{t('explore.symbol.B.name')}</strong> — {t('explore.symbol.B.desc')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-black text-white shrink-0" style={{ backgroundColor: '#0D9488' }}>
                        F
                      </span>
                      <span><strong>{t('explore.symbol.F.name')}</strong> — {t('explore.symbol.F.desc')}</span>
                    </div>
                  </div>
                </div>

                {/* Safety Scores & Data Lineage */}
                <div className="pt-2.5 border-t space-y-1.5" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    {t('explore.safetyLegendTitle')}
                  </div>
                  <p className="text-[10.5px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                    {t('explore.safetyLineage')}
                  </p>
                  <div className="space-y-1">
                    <div className="flex items-start gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0 mt-1" style={{ backgroundColor: 'var(--safety-high)' }} aria-hidden="true" />
                      <span><strong>{t('explore.safetyHighName')}</strong> — {t('explore.safetyHighDesc')}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0 mt-1" style={{ backgroundColor: 'var(--accent)' }} aria-hidden="true" />
                      <span><strong>{t('explore.safetyAboveAvgName')}</strong> — {t('explore.safetyAboveAvgDesc')}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0 mt-1" style={{ backgroundColor: 'var(--warning)' }} aria-hidden="true" />
                      <span><strong>{t('explore.safetyMixedName')}</strong> — {t('explore.safetyMixedDesc')}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
