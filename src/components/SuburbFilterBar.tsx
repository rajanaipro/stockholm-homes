import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, CloudSnow, Search, Sun, Wind } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { computeWeatherAdvisory, describeWeatherCode } from '../lib/weather';
import {
  CENTRALEN_TIME_BANDS,
  CORRIDOR_OPTIONS,
  DRIVE_DISTANCE_BANDS,
  getCorridorLabel,
  getPoiFilterGroupLabel,
  MUNICIPALITY_OPTIONS,
  POI_FILTER_GROUPS,
  type CentralenTimeBandId,
  type CorridorOption,
  type DriveDistanceBandId,
  type PoiFilterGroupId,
} from '../lib/areaFilters';
import {
  getPoiCategoryShortLabel,
  PRIMARY_POI_CATEGORIES,
  SECONDARY_POI_CATEGORIES,
} from '../lib/overpass';
import type { LiveStockholmWeather, PoiCategory } from '../types';

const ALL_AMENITY_CATEGORIES: PoiCategory[] = [
  ...PRIMARY_POI_CATEGORIES,
  ...SECONDARY_POI_CATEGORIES,
];

export interface SuburbFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedCorridors: CorridorOption[];
  onToggleCorridor: (corridor: CorridorOption) => void;
  onClearCorridors: () => void;
  selectedMunicipalities?: string[];
  onToggleMunicipality?: (municipality: string) => void;
  onClearMunicipalities?: () => void;
  selectedTimeBands: CentralenTimeBandId[];
  onToggleTimeBand: (band: CentralenTimeBandId) => void;
  onClearTimeBands: () => void;
  selectedDriveBands?: DriveDistanceBandId[];
  onToggleDriveBand?: (band: DriveDistanceBandId) => void;
  onClearDriveBands?: () => void;
  selectedPoiGroups?: PoiFilterGroupId[];
  onTogglePoiGroup?: (id: PoiFilterGroupId) => void;
  onClearPoiGroups?: () => void;
  selectedPoiCategories?: PoiCategory[];
  onTogglePoiCategory?: (cat: PoiCategory) => void;
  onClearPoiCategories?: () => void;
  minRentSek: number;
  maxRentSek: number;
  onRentRangeChange: (minRentSek: number, maxRentSek: number) => void;
  liveWeather?: LiveStockholmWeather | null;
}

export function SuburbFilterBar({
  search,
  onSearchChange,
  selectedCorridors,
  onToggleCorridor,
  onClearCorridors,
  selectedMunicipalities = [],
  onToggleMunicipality,
  onClearMunicipalities,
  selectedTimeBands,
  onToggleTimeBand,
  onClearTimeBands,
  selectedDriveBands = [],
  onToggleDriveBand,
  onClearDriveBands,
  selectedPoiGroups = [],
  onTogglePoiGroup,
  onClearPoiGroups,
  selectedPoiCategories = [],
  onTogglePoiCategory,
  onClearPoiCategories,
  minRentSek,
  maxRentSek,
  onRentRangeChange,
  liveWeather = null,
}: SuburbFilterBarProps) {
  const [corridorMenuOpen, setCorridorMenuOpen] = useState(false);
  const [corridorMenuPos, setCorridorMenuPos] = useState<{ top: number; left: number }>({
    top: 96,
    left: 200,
  });
  const corridorBtnRef = useRef<HTMLButtonElement | null>(null);
  const corridorPopoverRef = useRef<HTMLDivElement | null>(null);

  const [timeMenuOpen, setTimeMenuOpen] = useState(false);
  const [timeMenuPos, setTimeMenuPos] = useState<{ top: number; left: number }>({
    top: 96,
    left: 260,
  });
  const timeBtnRef = useRef<HTMLButtonElement | null>(null);
  const timePopoverRef = useRef<HTMLDivElement | null>(null);

  const [poiMenuOpen, setPoiMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 96, left: 320 });
  const poiBtnRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const [amenityMenuOpen, setAmenityMenuOpen] = useState(false);
  const [amenityMenuPos, setAmenityMenuPos] = useState<{ top: number; left: number }>({
    top: 96,
    left: 420,
  });
  const amenityBtnRef = useRef<HTMLButtonElement | null>(null);
  const amenityPopoverRef = useRef<HTMLDivElement | null>(null);

  const [weatherExpanded, setWeatherExpanded] = useState(false);
  const [weatherMenuPos, setWeatherMenuPos] = useState<{ top: number; left: number }>({
    top: 96,
    left: 600,
  });
  const weatherBtnRef = useRef<HTMLButtonElement | null>(null);
  const weatherPopoverRef = useRef<HTMLDivElement | null>(null);

  const [muniMenuOpen, setMuniMenuOpen] = useState(false);
  const [muniMenuPos, setMuniMenuPos] = useState<{ top: number; left: number }>({
    top: 96,
    left: 240,
  });
  const muniBtnRef = useRef<HTMLButtonElement | null>(null);
  const muniPopoverRef = useRef<HTMLDivElement | null>(null);

  const [driveMenuOpen, setDriveMenuOpen] = useState(false);
  const [driveMenuPos, setDriveMenuPos] = useState<{ top: number; left: number }>({
    top: 96,
    left: 340,
  });
  const driveBtnRef = useRef<HTMLButtonElement | null>(null);
  const drivePopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (
      !poiMenuOpen &&
      !corridorMenuOpen &&
      !timeMenuOpen &&
      !amenityMenuOpen &&
      !weatherExpanded &&
      !muniMenuOpen &&
      !driveMenuOpen
    ) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPoiMenuOpen(false);
        setCorridorMenuOpen(false);
        setTimeMenuOpen(false);
        setAmenityMenuOpen(false);
        setWeatherExpanded(false);
        setMuniMenuOpen(false);
        setDriveMenuOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        poiMenuOpen &&
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        poiBtnRef.current &&
        !poiBtnRef.current.contains(target)
      ) {
        setPoiMenuOpen(false);
      }
      if (
        corridorMenuOpen &&
        corridorPopoverRef.current &&
        !corridorPopoverRef.current.contains(target) &&
        corridorBtnRef.current &&
        !corridorBtnRef.current.contains(target)
      ) {
        setCorridorMenuOpen(false);
      }
      if (
        timeMenuOpen &&
        timePopoverRef.current &&
        !timePopoverRef.current.contains(target) &&
        timeBtnRef.current &&
        !timeBtnRef.current.contains(target)
      ) {
        setTimeMenuOpen(false);
      }
      if (
        amenityMenuOpen &&
        amenityPopoverRef.current &&
        !amenityPopoverRef.current.contains(target) &&
        amenityBtnRef.current &&
        !amenityBtnRef.current.contains(target)
      ) {
        setAmenityMenuOpen(false);
      }
      if (
        weatherExpanded &&
        weatherPopoverRef.current &&
        !weatherPopoverRef.current.contains(target) &&
        weatherBtnRef.current &&
        !weatherBtnRef.current.contains(target)
      ) {
        setWeatherExpanded(false);
      }
      if (
        muniMenuOpen &&
        muniPopoverRef.current &&
        !muniPopoverRef.current.contains(target) &&
        muniBtnRef.current &&
        !muniBtnRef.current.contains(target)
      ) {
        setMuniMenuOpen(false);
      }
      if (
        driveMenuOpen &&
        drivePopoverRef.current &&
        !drivePopoverRef.current.contains(target) &&
        driveBtnRef.current &&
        !driveBtnRef.current.contains(target)
      ) {
        setDriveMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [poiMenuOpen, corridorMenuOpen, timeMenuOpen, amenityMenuOpen, weatherExpanded, muniMenuOpen, driveMenuOpen]);

  function closeAllPopovers() {
    setCorridorMenuOpen(false);
    setTimeMenuOpen(false);
    setPoiMenuOpen(false);
    setAmenityMenuOpen(false);
    setWeatherExpanded(false);
    setMuniMenuOpen(false);
    setDriveMenuOpen(false);
  }

  function toggleMuniPopover() {
    const next = !muniMenuOpen;
    if (next && muniBtnRef.current) {
      const rect = muniBtnRef.current.getBoundingClientRect();
      setMuniMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 330, Math.max(12, Math.round(rect.left))),
      });
    }
    closeAllPopovers();
    setMuniMenuOpen(next);
  }

  function toggleDrivePopover() {
    const next = !driveMenuOpen;
    if (next && driveBtnRef.current) {
      const rect = driveBtnRef.current.getBoundingClientRect();
      setDriveMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 270, Math.max(12, Math.round(rect.left))),
      });
    }
    closeAllPopovers();
    setDriveMenuOpen(next);
  }

  function toggleWeatherPopover() {
    if (!weatherExpanded && weatherBtnRef.current) {
      const rect = weatherBtnRef.current.getBoundingClientRect();
      setWeatherMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 332, Math.max(12, Math.round(rect.right - 320))),
      });
    }
    setCorridorMenuOpen(false);
    setTimeMenuOpen(false);
    setPoiMenuOpen(false);
    setAmenityMenuOpen(false);
    setWeatherExpanded((v) => !v);
  }

  function toggleCorridorPopover() {
    if (!corridorMenuOpen && corridorBtnRef.current) {
      const rect = corridorBtnRef.current.getBoundingClientRect();
      setCorridorMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 290, Math.max(12, Math.round(rect.left))),
      });
    }
    setTimeMenuOpen(false);
    setPoiMenuOpen(false);
    setAmenityMenuOpen(false);
    setCorridorMenuOpen((o) => !o);
  }

  function toggleTimePopover() {
    if (!timeMenuOpen && timeBtnRef.current) {
      const rect = timeBtnRef.current.getBoundingClientRect();
      setTimeMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 270, Math.max(12, Math.round(rect.left))),
      });
    }
    setCorridorMenuOpen(false);
    setPoiMenuOpen(false);
    setAmenityMenuOpen(false);
    setTimeMenuOpen((o) => !o);
  }

  function togglePoiPopover() {
    if (!poiMenuOpen && poiBtnRef.current) {
      const rect = poiBtnRef.current.getBoundingClientRect();
      setMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 290, Math.max(12, Math.round(rect.left))),
      });
    }
    setCorridorMenuOpen(false);
    setTimeMenuOpen(false);
    setAmenityMenuOpen(false);
    setPoiMenuOpen((o) => !o);
  }

  function toggleAmenityPopover() {
    if (!amenityMenuOpen && amenityBtnRef.current) {
      const rect = amenityBtnRef.current.getBoundingClientRect();
      setAmenityMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 330, Math.max(12, Math.round(rect.left))),
      });
    }
    setCorridorMenuOpen(false);
    setTimeMenuOpen(false);
    setPoiMenuOpen(false);
    setAmenityMenuOpen((o) => !o);
  }

  const { lang, t } = useLanguage();

  const corridorSummaryLabel =
    selectedCorridors.length === 0
      ? t('filters.allCorridors')
      : selectedCorridors.length <= 2
        ? selectedCorridors.map((c) => getCorridorLabel(c, lang)).join(', ')
        : t('filters.corridorsCount', { count: selectedCorridors.length });

  const muniSummaryLabel =
    selectedMunicipalities.length === 0
      ? t('filters.municipalityAll')
      : selectedMunicipalities.length === 1
        ? selectedMunicipalities[0]
        : t('filters.selectedCount', { count: selectedMunicipalities.length });

  const driveSummaryLabel =
    selectedDriveBands.length === 0
      ? t('filters.driveAny')
      : selectedDriveBands.length <= 2
        ? selectedDriveBands
            .map((id) => DRIVE_DISTANCE_BANDS.find((b) => b.id === id)?.label ?? id)
            .join(', ')
        : t('filters.selectedCount', { count: selectedDriveBands.length });

  const timeSummaryLabel =
    selectedTimeBands.length === 0
      ? t('filters.anyTime')
      : selectedTimeBands.length <= 2
        ? selectedTimeBands
            .map((id) => CENTRALEN_TIME_BANDS.find((b) => b.id === id)?.label ?? id)
            .join(', ')
        : t('filters.timeBandsCount', { count: selectedTimeBands.length });

  const poiSummaryLabel =
    selectedPoiGroups.length === 0
      ? t('filters.anyOption')
      : selectedPoiGroups.length <= 2
        ? selectedPoiGroups.map((id) => getPoiFilterGroupLabel(id, lang)).join(', ')
        : t('filters.selectedCount', { count: selectedPoiGroups.length });

  const amenitySummaryLabel =
    selectedPoiCategories.length === 0
      ? t('filters.anyOption')
      : selectedPoiCategories.length <= 2
        ? selectedPoiCategories.map((c) => getPoiCategoryShortLabel(c, lang)).join(', ')
        : t('filters.selectedCount', { count: selectedPoiCategories.length });

  return (
    <div
      role="region"
      aria-label={t('filters.regionAria')}
      data-tour="filter-bar"
      className="shrink-0 border-b px-3 py-1.5 flex items-center gap-2 overflow-x-auto whitespace-nowrap text-[10px] z-20"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Search */}
      <div className="relative shrink-0">
        <Search
          className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: 'var(--text-muted)' }}
        />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t('filters.searchPlaceholder')}
          aria-label={t('filters.searchAria')}
          className="w-36 xl:w-44 rounded-md border pl-6 pr-2 py-1 text-[10px] outline-none focus:border-[var(--accent)]"
          style={{
            backgroundColor: 'var(--bg-app)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      {/* Multi-Select Transit Corridors */}
      <div className="flex items-center gap-1 shrink-0">
        <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
          {t('filters.corridorsLabel')}
        </span>
        <button
          ref={corridorBtnRef}
          type="button"
          aria-expanded={corridorMenuOpen}
          aria-label={t('filters.corridorsAria')}
          onClick={toggleCorridorPopover}
          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer"
          style={{
            backgroundColor:
              selectedCorridors.length > 0 ? 'var(--accent-soft)' : 'var(--bg-app)',
            borderColor:
              selectedCorridors.length > 0 ? 'var(--accent)' : 'var(--border-subtle)',
            color: selectedCorridors.length > 0 ? 'var(--accent)' : 'var(--text-primary)',
          }}
        >
          <span>{corridorSummaryLabel}</span>
          <ChevronDown className="w-3 h-3" />
        </button>

        {corridorMenuOpen &&
          createPortal(
            <div
              ref={corridorPopoverRef}
              role="dialog"
              aria-label={t('filters.corridorsDialogAria')}
              className="fixed z-[2500] w-72 rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal"
              style={{
                top: `${corridorMenuPos.top}px`,
                left: `${corridorMenuPos.left}px`,
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold">{t('filters.corridorsTitle')}</span>
                {selectedCorridors.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearCorridors}
                    className="underline font-semibold cursor-pointer"
                    style={{ color: 'var(--accent)' }}
                  >
                    {t('filters.clearCorridors')}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CORRIDOR_OPTIONS.map((c) => {
                  const checked = selectedCorridors.includes(c);
                  return (
                    <label
                      key={c}
                      className="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer"
                      style={{
                        backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                        borderColor: checked ? 'var(--accent)' : 'var(--border-subtle)',
                        color: checked ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleCorridor(c)}
                        className="accent-[var(--accent)] cursor-pointer"
                      />
                      <span className="truncate">{getCorridorLabel(c, lang)}</span>
                    </label>
                  );
                })}
              </div>
            </div>,
            document.body
          )}
      </div>

      {/* Divider */}
      <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />

      {/* Multi-Select Municipality Filter */}
      {onToggleMunicipality && (
        <>
          <div className="flex items-center gap-1 shrink-0">
            <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
              {t('filters.municipalityLabel')}
            </span>
            <button
              ref={muniBtnRef}
              type="button"
              aria-expanded={muniMenuOpen}
              aria-label={t('filters.municipalityAria')}
              onClick={toggleMuniPopover}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer"
              style={{
                backgroundColor:
                  selectedMunicipalities.length > 0 ? 'var(--accent-soft)' : 'var(--bg-app)',
                borderColor:
                  selectedMunicipalities.length > 0 ? 'var(--accent)' : 'var(--border-subtle)',
                color: selectedMunicipalities.length > 0 ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              <span>{muniSummaryLabel}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            {muniMenuOpen &&
              createPortal(
                <div
                  ref={muniPopoverRef}
                  role="dialog"
                  aria-label={t('filters.municipalityDialogAria')}
                  className="fixed z-[2500] w-80 rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal"
                  style={{
                    top: `${muniMenuPos.top}px`,
                    left: `${muniMenuPos.left}px`,
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold">{t('filters.municipalityTitle')}</span>
                    {selectedMunicipalities.length > 0 && onClearMunicipalities && (
                      <button
                        type="button"
                        onClick={onClearMunicipalities}
                        className="underline font-semibold cursor-pointer"
                        style={{ color: 'var(--accent)' }}
                      >
                        {t('filters.clearMunicipalities')}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
                    {MUNICIPALITY_OPTIONS.map((m) => {
                      const checked = selectedMunicipalities.includes(m.name);
                      return (
                        <label
                          key={m.name}
                          className="flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer"
                          style={{
                            backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                            borderColor: checked ? 'var(--accent)' : 'var(--border-subtle)',
                            color: checked ? 'var(--accent)' : 'var(--text-primary)',
                          }}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleMunicipality(m.name)}
                              className="accent-[var(--accent)] cursor-pointer shrink-0"
                            />
                            <span className="truncate">{m.name}</span>
                          </span>
                          <span className="text-[10px] tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                            {m.count}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>,
                document.body
              )}
          </div>
          <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />
        </>
      )}

      {/* Multi-Select Time to T-Centralen Filter */}
      <div className="flex items-center gap-1 shrink-0">
        <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
          {t('filters.toCentralenLabel')}
        </span>
        <button
          ref={timeBtnRef}
          type="button"
          aria-expanded={timeMenuOpen}
          aria-label={t('filters.toCentralenAria')}
          onClick={toggleTimePopover}
          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer"
          style={{
            backgroundColor:
              selectedTimeBands.length > 0 ? 'var(--accent-soft)' : 'var(--bg-app)',
            borderColor:
              selectedTimeBands.length > 0 ? 'var(--accent)' : 'var(--border-subtle)',
            color: selectedTimeBands.length > 0 ? 'var(--accent)' : 'var(--text-primary)',
          }}
        >
          <span>{timeSummaryLabel}</span>
          <ChevronDown className="w-3 h-3" />
        </button>

        {timeMenuOpen &&
          createPortal(
            <div
              ref={timePopoverRef}
              role="dialog"
              aria-label={t('filters.toCentralenDialogAria')}
              className="fixed z-[2500] w-64 rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal"
              style={{
                top: `${timeMenuPos.top}px`,
                left: `${timeMenuPos.left}px`,
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold">{t('filters.toCentralenTitle')}</span>
                {selectedTimeBands.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearTimeBands}
                    className="underline font-semibold cursor-pointer"
                    style={{ color: 'var(--accent)' }}
                  >
                    {t('filters.clearTimes')}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CENTRALEN_TIME_BANDS.map((band) => {
                  const checked = selectedTimeBands.includes(band.id);
                  return (
                    <label
                      key={band.id}
                      className="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer tabular-nums"
                      style={{
                        backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                        borderColor: checked ? 'var(--accent)' : 'var(--border-subtle)',
                        color: checked ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleTimeBand(band.id)}
                        className="accent-[var(--accent)] cursor-pointer"
                      />
                      <span className="truncate">{band.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>,
            document.body
          )}
      </div>

      {/* Multi-Select Drive Distance Filter */}
      {onToggleDriveBand && (
        <>
          <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <div className="flex items-center gap-1 shrink-0">
            <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
              {t('filters.driveLabel')}
            </span>
            <button
              ref={driveBtnRef}
              type="button"
              aria-expanded={driveMenuOpen}
              aria-label={t('filters.driveAria')}
              onClick={toggleDrivePopover}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer"
              style={{
                backgroundColor:
                  selectedDriveBands.length > 0 ? 'var(--accent-soft)' : 'var(--bg-app)',
                borderColor:
                  selectedDriveBands.length > 0 ? 'var(--accent)' : 'var(--border-subtle)',
                color: selectedDriveBands.length > 0 ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              <span>{driveSummaryLabel}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            {driveMenuOpen &&
              createPortal(
                <div
                  ref={drivePopoverRef}
                  role="dialog"
                  aria-label={t('filters.driveDialogAria')}
                  className="fixed z-[2500] w-64 rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal"
                  style={{
                    top: `${driveMenuPos.top}px`,
                    left: `${driveMenuPos.left}px`,
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold">{t('filters.driveTitle')}</span>
                    {selectedDriveBands.length > 0 && onClearDriveBands && (
                      <button
                        type="button"
                        onClick={onClearDriveBands}
                        className="underline font-semibold cursor-pointer"
                        style={{ color: 'var(--accent)' }}
                      >
                        {t('filters.clearDrive')}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DRIVE_DISTANCE_BANDS.map((band) => {
                      const checked = selectedDriveBands.includes(band.id);
                      return (
                        <label
                          key={band.id}
                          className="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer tabular-nums"
                          style={{
                            backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                            borderColor: checked ? 'var(--accent)' : 'var(--border-subtle)',
                            color: checked ? 'var(--accent)' : 'var(--text-primary)',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleDriveBand(band.id)}
                            className="accent-[var(--accent)] cursor-pointer"
                          />
                          <span className="truncate">{band.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>,
                document.body
              )}
          </div>
        </>
      )}

      {/* Multi-Select POI Category Filter */}
      {onTogglePoiGroup && (
        <>
          <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <div className="flex items-center gap-1 shrink-0">
            <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
              {t('filters.poisLabel')}
            </span>
            <button
              ref={poiBtnRef}
              type="button"
              aria-expanded={poiMenuOpen}
              aria-label={t('filters.poisAria')}
              onClick={togglePoiPopover}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer"
              style={{
                backgroundColor:
                  selectedPoiGroups.length > 0 ? 'var(--accent-soft)' : 'var(--bg-app)',
                borderColor:
                  selectedPoiGroups.length > 0 ? 'var(--accent)' : 'var(--border-subtle)',
                color: selectedPoiGroups.length > 0 ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              <span>{poiSummaryLabel}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            {poiMenuOpen &&
              createPortal(
                <div
                  ref={popoverRef}
                  role="dialog"
                  aria-label={t('filters.poisDialogAria')}
                  className="fixed z-[2500] w-72 rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal"
                  style={{
                    top: `${menuPos.top}px`,
                    left: `${menuPos.left}px`,
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold">{t('filters.poisTitle')}</span>
                    {selectedPoiGroups.length > 0 && onClearPoiGroups && (
                      <button
                        type="button"
                        onClick={onClearPoiGroups}
                        className="underline font-semibold cursor-pointer"
                        style={{ color: 'var(--accent)' }}
                      >
                        {t('filters.clearPois')}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {POI_FILTER_GROUPS.map((group) => {
                      const checked = selectedPoiGroups.includes(group.id);
                      return (
                        <label
                          key={group.id}
                          className="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer"
                          style={{
                            backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                            borderColor: checked ? 'var(--accent)' : 'var(--border-subtle)',
                            color: checked ? 'var(--accent)' : 'var(--text-primary)',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onTogglePoiGroup(group.id)}
                            className="accent-[var(--accent)] cursor-pointer"
                          />
                          <span className="truncate">{getPoiFilterGroupLabel(group.id, lang)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>,
                document.body
              )}
          </div>
        </>
      )}

      {/* Multi-Select Category-Level Amenities Filter */}
      {onTogglePoiCategory && (
        <>
          <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <div className="flex items-center gap-1 shrink-0">
            <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
              {t('filters.amenitiesLabel')}
            </span>
            <button
              ref={amenityBtnRef}
              type="button"
              aria-expanded={amenityMenuOpen}
              aria-label={t('filters.amenitiesAria')}
              onClick={toggleAmenityPopover}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer"
              style={{
                backgroundColor:
                  selectedPoiCategories.length > 0 ? 'var(--accent-soft)' : 'var(--bg-app)',
                borderColor:
                  selectedPoiCategories.length > 0 ? 'var(--accent)' : 'var(--border-subtle)',
                color: selectedPoiCategories.length > 0 ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              <span>{amenitySummaryLabel}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            {amenityMenuOpen &&
              createPortal(
                <div
                  ref={amenityPopoverRef}
                  role="dialog"
                  aria-label={t('filters.amenitiesDialogAria')}
                  className="fixed z-[2500] w-80 max-h-80 overflow-y-auto rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal"
                  style={{
                    top: `${amenityMenuPos.top}px`,
                    left: `${amenityMenuPos.left}px`,
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold">{t('filters.amenitiesTitle')}</span>
                    {selectedPoiCategories.length > 0 && onClearPoiCategories && (
                      <button
                        type="button"
                        onClick={onClearPoiCategories}
                        className="underline font-semibold cursor-pointer"
                        style={{ color: 'var(--accent)' }}
                      >
                        {t('filters.clearAmenities')}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ALL_AMENITY_CATEGORIES.map((cat) => {
                      const checked = selectedPoiCategories.includes(cat);
                      return (
                        <label
                          key={cat}
                          className="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer"
                          style={{
                            backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                            borderColor: checked ? 'var(--accent)' : 'var(--border-subtle)',
                            color: checked ? 'var(--accent)' : 'var(--text-primary)',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onTogglePoiCategory(cat)}
                            className="accent-[var(--accent)] cursor-pointer"
                          />
                          <span className="truncate">{getPoiCategoryShortLabel(cat, lang)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>,
                document.body
              )}
          </div>
        </>
      )}

      {/* Divider */}
      <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />

      {/* Qasa Rent Filter */}
      <div className="flex items-center gap-1 shrink-0">
        <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
          {t('filters.rentLabel')}
        </span>
        <input
          type="number"
          step={1000}
          min={0}
          max={maxRentSek}
          aria-label={t('filters.rentMinAria')}
          value={minRentSek}
          onChange={(e) => onRentRangeChange(Math.max(0, Number(e.target.value) || 0), maxRentSek)}
          className="w-20 rounded-md border px-2 py-1 text-[11px] tabular-nums"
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
          className="w-20 rounded-md border px-2 py-1 text-[11px] tabular-nums"
          style={{
            backgroundColor: 'var(--bg-app)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        />
        <span style={{ color: 'var(--text-muted)' }}>{t('filters.rentCurrency')}</span>
        <span
          className="text-[9.5px] italic ml-0.5"
          style={{ color: 'var(--text-muted)' }}
          title={t('filters.rentNoteTitle')}
        >
          {t('filters.rentNote')}
        </span>
      </div>

      {/* Live Stockholm Weather Pill (right of rental filters) */}
      {liveWeather && (
        <>
          <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <div data-tour="weather-pill" className="shrink-0 ml-auto">
            <button
              ref={weatherBtnRef}
              type="button"
              aria-expanded={weatherExpanded}
              onClick={toggleWeatherPopover}
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  liveWeather.severity === 'harsh' ? 'var(--warning-soft)' : 'var(--bg-muted)',
                borderColor:
                  liveWeather.severity === 'harsh' ? 'var(--warning)' : 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {liveWeather.severity === 'mild' ? (
                <Sun className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
              ) : (
                <CloudSnow className="w-3 h-3 shrink-0" style={{ color: 'var(--warning)' }} />
              )}
              <span>
                {t('weather.summaryLine', {
                  temp: liveWeather.temperatureC,
                  feels: liveWeather.feelsLikeC,
                  cond: describeWeatherCode(liveWeather.weatherCode, lang),
                })}
              </span>
              <span className="inline-flex items-center gap-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                <Wind className="w-2.5 h-2.5" />
                {liveWeather.windKmh} km/h
              </span>
              {weatherExpanded ? (
                <ChevronUp className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
              ) : (
                <ChevronDown className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
              )}
            </button>

            {weatherExpanded &&
              createPortal(
                <div
                  ref={weatherPopoverRef}
                  role="dialog"
                  aria-label="Stockholm weather details"
                  className="fixed z-[2500] w-80 rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal text-[10px] leading-snug"
                  style={{
                    top: `${weatherMenuPos.top}px`,
                    left: `${weatherMenuPos.left}px`,
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {
                      computeWeatherAdvisory(
                        liveWeather.temperatureC,
                        liveWeather.windKmh,
                        liveWeather.precipitationMm,
                        liveWeather.weatherCode,
                        lang
                      ).advisory
                    }
                  </div>
                  <div
                    className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {liveWeather.tempMaxC !== undefined && liveWeather.tempMinC !== undefined && (
                      <span>
                        {t('weather.hiLoLabel')}{' '}
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {liveWeather.tempMaxC}° / {liveWeather.tempMinC}°
                        </strong>
                      </span>
                    )}
                    {liveWeather.windGustsKmh !== undefined && (
                      <span>
                        {t('weather.gustsLabel')}{' '}
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {liveWeather.windGustsKmh} km/h
                        </strong>
                      </span>
                    )}
                    {liveWeather.sunrise && liveWeather.sunset && (
                      <span>
                        {t('weather.daylightLabel')}{' '}
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {liveWeather.sunrise}–{liveWeather.sunset}
                        </strong>
                        {liveWeather.daylightHours !== undefined
                          ? ` (${liveWeather.daylightHours}h)`
                          : ''}
                      </span>
                    )}
                    {liveWeather.sunshineHours !== undefined &&
                      liveWeather.uvIndexMax !== undefined && (
                        <span>
                          {t('weather.sunUvLabel')}{' '}
                          <strong style={{ color: 'var(--text-primary)' }}>
                            {liveWeather.sunshineHours}h · UV {liveWeather.uvIndexMax}
                          </strong>
                        </span>
                      )}
                    <span>
                      {t('weather.rainSnowLabel')}{' '}
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {liveWeather.rainMm ?? liveWeather.precipitationMm} mm
                      </strong>
                      {liveWeather.snowDepthCm && liveWeather.snowDepthCm > 0
                        ? t('weather.snowSuffix', { cm: liveWeather.snowDepthCm })
                        : ''}
                      {liveWeather.precipProbMaxPct !== undefined
                        ? ` · ${liveWeather.precipProbMaxPct}%`
                        : ''}
                    </span>
                    {liveWeather.visibilityKm !== undefined && (
                      <span>
                        {t('weather.visibilityLabel')}{' '}
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {liveWeather.visibilityKm} km
                        </strong>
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
                            backgroundColor: 'var(--bg-muted)',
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
                  <div
                    className="flex items-center justify-between gap-2 pt-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span>
                      {t('weather.precipSummary', { mm: liveWeather.precipitationMm })}
                      {liveWeather.extraWalkMinutes > 0
                        ? t('weather.extraOutdoorWalk', { min: liveWeather.extraWalkMinutes })
                        : ''}
                    </span>
                    <a
                      href="https://open-meteo.com/en/docs#latitude=59.3293&longitude=18.0686&current=temperature_2m,apparent_temperature,precipitation,wind_speed_10m,weather_code&hourly=temperature_2m,precipitation,wind_speed_10m&timezone=Europe%2FStockholm"
                      target="_blank"
                      rel="noreferrer"
                      className="underline"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {t('weather.sourceLink')}
                    </a>
                  </div>
                </div>,
                document.body
              )}
          </div>
        </>
      )}
    </div>
  );
}
