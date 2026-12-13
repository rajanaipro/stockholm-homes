import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, CloudSnow, Search, Sun, Wind, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  computeWeatherAdvisory,
  describeWeatherCode,
  describeWeatherShort,
  getWeatherSeasonPalette,
} from '../lib/weather';
import {
  CENTRALEN_TIME_BANDS,
  CORRIDOR_OPTIONS,
  DRIVE_DISTANCE_BANDS,
  getCorridorLabel,
  getInterchangeLabel,
  getPoiFilterGroupLabel,
  getSafetyTierLabel,
  INTERCHANGE_OPTIONS,
  MUNICIPALITY_OPTIONS,
  POI_FILTER_GROUPS,
  SAFETY_TIER_OPTIONS,
  type CentralenTimeBandId,
  type CorridorOption,
  type DriveDistanceBandId,
  type FilterFacets,
  type InterchangeFilterId,
  type PoiFilterGroupId,
} from '../lib/areaFilters';
import {
  getPoiCategoryShortLabel,
  PRIMARY_POI_CATEGORIES,
  SECONDARY_POI_CATEGORIES,
} from '../lib/overpass';
import type { LiveStockholmWeather, PoiCategory, SafetyTier } from '../types';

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
  selectedSafetyTiers?: SafetyTier[];
  onToggleSafetyTier?: (tier: SafetyTier) => void;
  onClearSafetyTiers?: () => void;
  selectedInterchanges?: InterchangeFilterId[];
  onToggleInterchange?: (id: InterchangeFilterId) => void;
  onClearInterchanges?: () => void;
  minRentSek?: number;
  maxRentSek?: number;
  onRentRangeChange?: (minRentSek: number, maxRentSek: number) => void;
  onClearAllFilters?: () => void;
  hasAnyActiveFilter?: boolean;
  availableFacets?: FilterFacets | null;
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
  selectedSafetyTiers = [],
  onToggleSafetyTier,
  onClearSafetyTiers,
  selectedInterchanges = [],
  onToggleInterchange,
  onClearInterchanges,
  onClearAllFilters,
  hasAnyActiveFilter = false,
  availableFacets = null,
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

  const [searchMenuOpen, setSearchMenuOpen] = useState(false);
  const [searchMenuPos, setSearchMenuPos] = useState<{ top: number; left: number }>({
    top: 96,
    left: 12,
  });
  const searchBtnRef = useRef<HTMLButtonElement | null>(null);
  const searchPopoverRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [safetyMenuOpen, setSafetyMenuOpen] = useState(false);
  const [safetyMenuPos, setSafetyMenuPos] = useState<{ top: number; left: number }>({
    top: 96,
    left: 520,
  });
  const safetyBtnRef = useRef<HTMLButtonElement | null>(null);
  const safetyPopoverRef = useRef<HTMLDivElement | null>(null);

  const [interchangeMenuOpen, setInterchangeMenuOpen] = useState(false);
  const [interchangeMenuPos, setInterchangeMenuPos] = useState<{ top: number; left: number }>({
    top: 96,
    left: 200,
  });
  const interchangeBtnRef = useRef<HTMLButtonElement | null>(null);
  const interchangePopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (searchMenuOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchMenuOpen]);

  useEffect(() => {
    if (
      !poiMenuOpen &&
      !corridorMenuOpen &&
      !timeMenuOpen &&
      !amenityMenuOpen &&
      !weatherExpanded &&
      !muniMenuOpen &&
      !driveMenuOpen &&
      !searchMenuOpen &&
      !safetyMenuOpen &&
      !interchangeMenuOpen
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
        setSearchMenuOpen(false);
        setSafetyMenuOpen(false);
        setInterchangeMenuOpen(false);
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
      if (
        searchMenuOpen &&
        searchPopoverRef.current &&
        !searchPopoverRef.current.contains(target) &&
        searchBtnRef.current &&
        !searchBtnRef.current.contains(target)
      ) {
        setSearchMenuOpen(false);
      }
      if (
        safetyMenuOpen &&
        safetyPopoverRef.current &&
        !safetyPopoverRef.current.contains(target) &&
        safetyBtnRef.current &&
        !safetyBtnRef.current.contains(target)
      ) {
        setSafetyMenuOpen(false);
      }
      if (
        interchangeMenuOpen &&
        interchangePopoverRef.current &&
        !interchangePopoverRef.current.contains(target) &&
        interchangeBtnRef.current &&
        !interchangeBtnRef.current.contains(target)
      ) {
        setInterchangeMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [poiMenuOpen, corridorMenuOpen, timeMenuOpen, amenityMenuOpen, weatherExpanded, muniMenuOpen, driveMenuOpen, searchMenuOpen, safetyMenuOpen, interchangeMenuOpen]);

  function closeAllPopovers() {
    setCorridorMenuOpen(false);
    setTimeMenuOpen(false);
    setPoiMenuOpen(false);
    setAmenityMenuOpen(false);
    setWeatherExpanded(false);
    setMuniMenuOpen(false);
    setDriveMenuOpen(false);
    setSearchMenuOpen(false);
    setSafetyMenuOpen(false);
    setInterchangeMenuOpen(false);
  }

  function toggleInterchangePopover() {
    const next = !interchangeMenuOpen;
    if (next && interchangeBtnRef.current) {
      const rect = interchangeBtnRef.current.getBoundingClientRect();
      setInterchangeMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 250, Math.max(12, Math.round(rect.left))),
      });
    }
    closeAllPopovers();
    setInterchangeMenuOpen(next);
  }

  function toggleSafetyPopover() {
    const next = !safetyMenuOpen;
    if (next && safetyBtnRef.current) {
      const rect = safetyBtnRef.current.getBoundingClientRect();
      setSafetyMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 260, Math.max(12, Math.round(rect.left))),
      });
    }
    closeAllPopovers();
    setSafetyMenuOpen(next);
  }

  function toggleSearchPopover() {
    const next = !searchMenuOpen;
    if (next && searchBtnRef.current) {
      const rect = searchBtnRef.current.getBoundingClientRect();
      setSearchMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 336, Math.max(12, Math.round(rect.left))),
      });
    }
    closeAllPopovers();
    setSearchMenuOpen(next);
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
    const next = !weatherExpanded;
    if (next && weatherBtnRef.current) {
      const rect = weatherBtnRef.current.getBoundingClientRect();
      setWeatherMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 332, Math.max(12, Math.round(rect.right - 320))),
      });
    }
    closeAllPopovers();
    setWeatherExpanded(next);
  }

  function toggleCorridorPopover() {
    const next = !corridorMenuOpen;
    if (next && corridorBtnRef.current) {
      const rect = corridorBtnRef.current.getBoundingClientRect();
      setCorridorMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 290, Math.max(12, Math.round(rect.left))),
      });
    }
    closeAllPopovers();
    setCorridorMenuOpen(next);
  }

  function toggleTimePopover() {
    const next = !timeMenuOpen;
    if (next && timeBtnRef.current) {
      const rect = timeBtnRef.current.getBoundingClientRect();
      setTimeMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 270, Math.max(12, Math.round(rect.left))),
      });
    }
    closeAllPopovers();
    setTimeMenuOpen(next);
  }

  function togglePoiPopover() {
    const next = !poiMenuOpen;
    if (next && poiBtnRef.current) {
      const rect = poiBtnRef.current.getBoundingClientRect();
      setMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 290, Math.max(12, Math.round(rect.left))),
      });
    }
    closeAllPopovers();
    setPoiMenuOpen(next);
  }

  function toggleAmenityPopover() {
    const next = !amenityMenuOpen;
    if (next && amenityBtnRef.current) {
      const rect = amenityBtnRef.current.getBoundingClientRect();
      setAmenityMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 330, Math.max(12, Math.round(rect.left))),
      });
    }
    closeAllPopovers();
    setAmenityMenuOpen(next);
  }

  const { lang, t } = useLanguage();

  const getFilterBtnStyle = (selectedCount: number, isFacetHighlighted: boolean) => {
    if (selectedCount > 0) {
      return {
        backgroundColor: 'var(--accent-soft)',
        borderColor: 'var(--accent)',
        color: 'var(--accent)',
      };
    }
    if (isFacetHighlighted) {
      return {
        backgroundColor: 'rgba(0, 101, 189, 0.06)',
        borderColor: 'var(--accent)',
        borderStyle: 'dashed' as const,
        color: 'var(--accent)',
      };
    }
    return {
      backgroundColor: 'var(--bg-app)',
      borderColor: 'var(--border-subtle)',
      color: 'var(--text-primary)',
    };
  };

  const corridorFacetNarrowed =
    selectedCorridors.length === 0 &&
    availableFacets !== null &&
    availableFacets.corridors.length > 0 &&
    availableFacets.corridors.length < CORRIDOR_OPTIONS.length;

  const corridorSummaryLabel =
    selectedCorridors.length > 0
      ? selectedCorridors.length <= 2
        ? selectedCorridors.map((c) => getCorridorLabel(c, lang)).join(', ')
        : t('filters.corridorsCount', { count: selectedCorridors.length })
      : corridorFacetNarrowed
        ? availableFacets!.corridors.length <= 2
          ? availableFacets!.corridors.map((c) => getCorridorLabel(c, lang)).join(', ')
          : `${availableFacets!.corridors.length} ${lang === 'sv' ? 'träffar' : 'match'}`
        : t('filters.allCorridors');

  const interchangeFacetNarrowed =
    selectedInterchanges.length === 0 &&
    availableFacets !== null &&
    availableFacets.interchanges.length > 0 &&
    availableFacets.interchanges.length < INTERCHANGE_OPTIONS.length;

  const interchangeSummaryLabel =
    selectedInterchanges.length > 0
      ? selectedInterchanges.length === 1
        ? getInterchangeLabel(selectedInterchanges[0], lang)
        : t('filters.selectedCount', { count: selectedInterchanges.length })
      : interchangeFacetNarrowed
        ? availableFacets!.interchanges.length <= 2
          ? availableFacets!.interchanges.map((id) => getInterchangeLabel(id, lang)).join(', ')
          : `${availableFacets!.interchanges.length} ${lang === 'sv' ? 'träffar' : 'match'}`
        : t('filters.interchangesAny');

  const muniFacetNarrowed =
    selectedMunicipalities.length === 0 &&
    availableFacets !== null &&
    availableFacets.municipalities.length > 0 &&
    availableFacets.municipalities.length < MUNICIPALITY_OPTIONS.length;

  const muniSummaryLabel =
    selectedMunicipalities.length > 0
      ? selectedMunicipalities.length === 1
        ? selectedMunicipalities[0]
        : t('filters.selectedCount', { count: selectedMunicipalities.length })
      : muniFacetNarrowed
        ? availableFacets!.municipalities.length <= 2
          ? availableFacets!.municipalities.join(', ')
          : `${availableFacets!.municipalities.length} ${lang === 'sv' ? 'träffar' : 'match'}`
        : t('filters.municipalityAll');

  const driveFacetNarrowed =
    selectedDriveBands.length === 0 &&
    availableFacets !== null &&
    availableFacets.driveBands.length > 0 &&
    availableFacets.driveBands.length < DRIVE_DISTANCE_BANDS.length;

  const driveSummaryLabel =
    selectedDriveBands.length > 0
      ? selectedDriveBands.length <= 2
        ? selectedDriveBands
            .map((id) => DRIVE_DISTANCE_BANDS.find((b) => b.id === id)?.label ?? id)
            .join(', ')
        : t('filters.selectedCount', { count: selectedDriveBands.length })
      : driveFacetNarrowed
        ? availableFacets!.driveBands.length <= 2
          ? availableFacets!.driveBands
              .map((id) => DRIVE_DISTANCE_BANDS.find((b) => b.id === id)?.label ?? id)
              .join(', ')
          : `${availableFacets!.driveBands.length} ${lang === 'sv' ? 'träffar' : 'match'}`
        : t('filters.driveAny');

  const timeFacetNarrowed =
    selectedTimeBands.length === 0 &&
    availableFacets !== null &&
    availableFacets.timeBands.length > 0 &&
    availableFacets.timeBands.length < CENTRALEN_TIME_BANDS.length;

  const timeSummaryLabel =
    selectedTimeBands.length > 0
      ? selectedTimeBands.length <= 2
        ? selectedTimeBands
            .map((id) => CENTRALEN_TIME_BANDS.find((b) => b.id === id)?.label ?? id)
            .join(', ')
        : t('filters.timeBandsCount', { count: selectedTimeBands.length })
      : timeFacetNarrowed
        ? availableFacets!.timeBands.length <= 2
          ? availableFacets!.timeBands
              .map((id) => CENTRALEN_TIME_BANDS.find((b) => b.id === id)?.label ?? id)
              .join(', ')
          : `${availableFacets!.timeBands.length} ${lang === 'sv' ? 'träffar' : 'match'}`
        : t('filters.anyTime');

  const safetyFacetNarrowed =
    selectedSafetyTiers.length === 0 &&
    availableFacets !== null &&
    availableFacets.safetyTiers.length > 0 &&
    availableFacets.safetyTiers.length < SAFETY_TIER_OPTIONS.length;

  const safetySummaryLabel =
    selectedSafetyTiers.length > 0
      ? selectedSafetyTiers.length === 1
        ? getSafetyTierLabel(selectedSafetyTiers[0], lang)
        : t('filters.selectedCount', { count: selectedSafetyTiers.length })
      : safetyFacetNarrowed
        ? availableFacets!.safetyTiers.length <= 2
          ? availableFacets!.safetyTiers.map((id) => getSafetyTierLabel(id, lang)).join(', ')
          : `${availableFacets!.safetyTiers.length} ${lang === 'sv' ? 'träffar' : 'match'}`
        : t('filters.safetyAny');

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
      className="shrink-0 border-b px-2.5 py-1.5 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-[11px] z-20"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Compact Search Trigger + Floating Popover */}
      <div className="relative shrink-0">
        <button
          ref={searchBtnRef}
          type="button"
          aria-expanded={searchMenuOpen}
          aria-label={t('filters.searchAria')}
          onClick={toggleSearchPopover}
          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer shrink-0"
          style={{
            backgroundColor: search.trim().length > 0 ? 'var(--accent-soft)' : 'var(--bg-app)',
            borderColor: search.trim().length > 0 ? 'var(--accent)' : 'var(--border-subtle)',
            color: search.trim().length > 0 ? 'var(--accent)' : 'var(--text-primary)',
          }}
        >
          <Search className="w-3 h-3 shrink-0" />
          <span className="max-w-[68px] truncate">
            {search.trim() || (lang === 'sv' ? 'Sök' : 'Search')}
          </span>
        </button>

        {searchMenuOpen &&
          createPortal(
            <div
              ref={searchPopoverRef}
              role="dialog"
              aria-label={t('filters.searchAria')}
              className="fixed z-[2500] w-80 rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal"
              style={{
                top: `${searchMenuPos.top}px`,
                left: `${searchMenuPos.left}px`,
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold">{t('filters.searchAria')}</span>
                <button
                  type="button"
                  disabled={search.trim().length === 0}
                  onClick={() => onSearchChange('')}
                  className={
                    search.trim().length > 0
                      ? 'underline font-semibold cursor-pointer'
                      : 'font-medium opacity-45 cursor-not-allowed'
                  }
                  style={{ color: search.trim().length > 0 ? 'var(--accent)' : 'var(--text-muted)' }}
                >
                  {t('filters.clearCorridors')}
                </button>
              </div>
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setSearchMenuOpen(false);
                  }}
                  placeholder={t('filters.searchPlaceholder')}
                  aria-label={t('filters.searchAria')}
                  className="w-full rounded-lg border pl-8 pr-8 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  style={{
                    backgroundColor: 'var(--bg-app)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                {search.trim().length > 0 && (
                  <button
                    type="button"
                    aria-label={t('filters.clearCorridors')}
                    onClick={() => {
                      onSearchChange('');
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:opacity-80 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>,
            document.body
          )}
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
          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer"
          style={getFilterBtnStyle(selectedCorridors.length, corridorFacetNarrowed)}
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
                <button
                  type="button"
                  disabled={selectedCorridors.length === 0}
                  onClick={onClearCorridors}
                  className={
                    selectedCorridors.length > 0
                      ? 'underline font-semibold cursor-pointer'
                      : 'font-medium opacity-45 cursor-not-allowed'
                  }
                  style={{ color: selectedCorridors.length > 0 ? 'var(--accent)' : 'var(--text-muted)' }}
                >
                  {t('filters.clearCorridors')}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CORRIDOR_OPTIONS.map((c) => {
                  const checked = selectedCorridors.includes(c);
                  const facetCount =
                    availableFacets && selectedCorridors.length === 0
                      ? (availableFacets.counts.corridors[c] ?? 0)
                      : null;
                  return (
                    <label
                      key={c}
                      className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                        facetCount === 0 ? 'opacity-45' : ''
                      }`}
                      style={{
                        backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                        borderColor: checked
                          ? 'var(--accent)'
                          : facetCount && facetCount > 0
                            ? 'rgba(0, 101, 189, 0.35)'
                            : 'var(--border-subtle)',
                        color: checked ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleCorridor(c)}
                          className="accent-[var(--accent)] cursor-pointer shrink-0"
                        />
                        <span className="truncate">{getCorridorLabel(c, lang)}</span>
                      </span>
                      {facetCount !== null && (
                        <span className="text-[10px] tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                          {facetCount}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>,
            document.body
          )}
      </div>

      {/* Multi-Select Number of Interchanges Filter */}
      {onToggleInterchange && (
        <>
          <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <div className="flex items-center gap-1 shrink-0">
            <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
              {t('filters.interchangesLabel')}
            </span>
            <button
              ref={interchangeBtnRef}
              type="button"
              aria-expanded={interchangeMenuOpen}
              aria-label={t('filters.interchangesAria')}
              onClick={toggleInterchangePopover}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer"
              style={getFilterBtnStyle(selectedInterchanges.length, interchangeFacetNarrowed)}
            >
              <span>{interchangeSummaryLabel}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            {interchangeMenuOpen &&
              createPortal(
                <div
                  ref={interchangePopoverRef}
                  role="dialog"
                  aria-label={t('filters.interchangesDialogAria')}
                  className="fixed z-[2500] w-60 rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal"
                  style={{
                    top: `${interchangeMenuPos.top}px`,
                    left: `${interchangeMenuPos.left}px`,
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold">{t('filters.interchangesTitle')}</span>
                    {onClearInterchanges && (
                      <button
                        type="button"
                        disabled={selectedInterchanges.length === 0}
                        onClick={onClearInterchanges}
                        className={
                          selectedInterchanges.length > 0
                            ? 'underline font-semibold cursor-pointer'
                            : 'font-medium opacity-45 cursor-not-allowed'
                        }
                        style={{
                          color:
                            selectedInterchanges.length > 0
                              ? 'var(--accent)'
                              : 'var(--text-muted)',
                        }}
                      >
                        {t('filters.clearInterchanges')}
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {INTERCHANGE_OPTIONS.map((opt) => {
                      const checked = selectedInterchanges.includes(opt.id);
                      const facetCount =
                        availableFacets && selectedInterchanges.length === 0
                          ? (availableFacets.counts.interchanges[opt.id] ?? 0)
                          : null;
                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                            facetCount === 0 ? 'opacity-45' : ''
                          }`}
                          style={{
                            backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                            borderColor: checked
                              ? 'var(--accent)'
                              : facetCount && facetCount > 0
                                ? 'rgba(0, 101, 189, 0.35)'
                                : 'var(--border-subtle)',
                            color: checked ? 'var(--accent)' : 'var(--text-primary)',
                          }}
                        >
                          <span className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleInterchange(opt.id)}
                              className="accent-[var(--accent)] cursor-pointer"
                            />
                            <span>{getInterchangeLabel(opt.id, lang)}</span>
                          </span>
                          {facetCount !== null && (
                            <span className="text-[10px] tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                              {facetCount}
                            </span>
                          )}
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
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer"
              style={getFilterBtnStyle(selectedMunicipalities.length, muniFacetNarrowed)}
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
                    {onClearMunicipalities && (
                      <button
                        type="button"
                        disabled={selectedMunicipalities.length === 0}
                        onClick={onClearMunicipalities}
                        className={
                          selectedMunicipalities.length > 0
                            ? 'underline font-semibold cursor-pointer'
                            : 'font-medium opacity-45 cursor-not-allowed'
                        }
                        style={{
                          color:
                            selectedMunicipalities.length > 0
                              ? 'var(--accent)'
                              : 'var(--text-muted)',
                        }}
                      >
                        {t('filters.clearMunicipalities')}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
                    {MUNICIPALITY_OPTIONS.map((m) => {
                      const checked = selectedMunicipalities.includes(m.name);
                      const facetCount =
                        availableFacets && selectedMunicipalities.length === 0
                          ? (availableFacets.counts.municipalities[m.name] ?? 0)
                          : null;
                      return (
                        <label
                          key={m.name}
                          className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                            facetCount === 0 ? 'opacity-45' : ''
                          }`}
                          style={{
                            backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                            borderColor: checked
                              ? 'var(--accent)'
                              : facetCount && facetCount > 0
                                ? 'rgba(0, 101, 189, 0.35)'
                                : 'var(--border-subtle)',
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
                            {facetCount !== null ? facetCount : m.count}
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
          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer"
          style={getFilterBtnStyle(selectedTimeBands.length, timeFacetNarrowed)}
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
                <button
                  type="button"
                  disabled={selectedTimeBands.length === 0}
                  onClick={onClearTimeBands}
                  className={
                    selectedTimeBands.length > 0
                      ? 'underline font-semibold cursor-pointer'
                      : 'font-medium opacity-45 cursor-not-allowed'
                  }
                  style={{ color: selectedTimeBands.length > 0 ? 'var(--accent)' : 'var(--text-muted)' }}
                >
                  {t('filters.clearTimes')}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CENTRALEN_TIME_BANDS.map((band) => {
                  const checked = selectedTimeBands.includes(band.id);
                  const facetCount =
                    availableFacets && selectedTimeBands.length === 0
                      ? (availableFacets.counts.timeBands[band.id] ?? 0)
                      : null;
                  return (
                    <label
                      key={band.id}
                      className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer tabular-nums ${
                        facetCount === 0 ? 'opacity-45' : ''
                      }`}
                      style={{
                        backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                        borderColor: checked
                          ? 'var(--accent)'
                          : facetCount && facetCount > 0
                            ? 'rgba(0, 101, 189, 0.35)'
                            : 'var(--border-subtle)',
                        color: checked ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleTimeBand(band.id)}
                          className="accent-[var(--accent)] cursor-pointer shrink-0"
                        />
                        <span className="truncate">{band.label}</span>
                      </span>
                      {facetCount !== null && (
                        <span className="text-[10px] tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                          {facetCount}
                        </span>
                      )}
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
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer"
              style={getFilterBtnStyle(selectedDriveBands.length, driveFacetNarrowed)}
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
                    {onClearDriveBands && (
                      <button
                        type="button"
                        disabled={selectedDriveBands.length === 0}
                        onClick={onClearDriveBands}
                        className={
                          selectedDriveBands.length > 0
                            ? 'underline font-semibold cursor-pointer'
                            : 'font-medium opacity-45 cursor-not-allowed'
                        }
                        style={{
                          color:
                            selectedDriveBands.length > 0 ? 'var(--accent)' : 'var(--text-muted)',
                        }}
                      >
                        {t('filters.clearDrive')}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DRIVE_DISTANCE_BANDS.map((band) => {
                      const checked = selectedDriveBands.includes(band.id);
                      const facetCount =
                        availableFacets && selectedDriveBands.length === 0
                          ? (availableFacets.counts.driveBands[band.id] ?? 0)
                          : null;
                      return (
                        <label
                          key={band.id}
                          className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer tabular-nums ${
                            facetCount === 0 ? 'opacity-45' : ''
                          }`}
                          style={{
                            backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                            borderColor: checked
                              ? 'var(--accent)'
                              : facetCount && facetCount > 0
                                ? 'rgba(0, 101, 189, 0.35)'
                                : 'var(--border-subtle)',
                            color: checked ? 'var(--accent)' : 'var(--text-primary)',
                          }}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleDriveBand(band.id)}
                              className="accent-[var(--accent)] cursor-pointer shrink-0"
                            />
                            <span className="truncate">{band.label}</span>
                          </span>
                          {facetCount !== null && (
                            <span className="text-[10px] tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                              {facetCount}
                            </span>
                          )}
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
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer"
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
                    {onClearPoiGroups && (
                      <button
                        type="button"
                        disabled={selectedPoiGroups.length === 0}
                        onClick={onClearPoiGroups}
                        className={
                          selectedPoiGroups.length > 0
                            ? 'underline font-semibold cursor-pointer'
                            : 'font-medium opacity-45 cursor-not-allowed'
                        }
                        style={{
                          color:
                            selectedPoiGroups.length > 0 ? 'var(--accent)' : 'var(--text-muted)',
                        }}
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
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer"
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
                    {onClearPoiCategories && (
                      <button
                        type="button"
                        disabled={selectedPoiCategories.length === 0}
                        onClick={onClearPoiCategories}
                        className={
                          selectedPoiCategories.length > 0
                            ? 'underline font-semibold cursor-pointer'
                            : 'font-medium opacity-45 cursor-not-allowed'
                        }
                        style={{
                          color:
                            selectedPoiCategories.length > 0
                              ? 'var(--accent)'
                              : 'var(--text-muted)',
                        }}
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

      {/* Multi-Select Safety Score Filter */}
      {onToggleSafetyTier && (
        <>
          <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <div className="flex items-center gap-1 shrink-0">
            <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
              {t('filters.safetyLabel')}
            </span>
            <button
              ref={safetyBtnRef}
              type="button"
              aria-expanded={safetyMenuOpen}
              aria-label={t('filters.safetyAria')}
              onClick={toggleSafetyPopover}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer"
              style={getFilterBtnStyle(selectedSafetyTiers.length, safetyFacetNarrowed)}
            >
              <span>{safetySummaryLabel}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            {safetyMenuOpen &&
              createPortal(
                <div
                  ref={safetyPopoverRef}
                  role="dialog"
                  aria-label={t('filters.safetyDialogAria')}
                  className="fixed z-[2500] w-60 rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal"
                  style={{
                    top: `${safetyMenuPos.top}px`,
                    left: `${safetyMenuPos.left}px`,
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold">{t('filters.safetyTitle')}</span>
                    {onClearSafetyTiers && (
                      <button
                        type="button"
                        disabled={selectedSafetyTiers.length === 0}
                        onClick={onClearSafetyTiers}
                        className={
                          selectedSafetyTiers.length > 0
                            ? 'underline font-semibold cursor-pointer'
                            : 'font-medium opacity-45 cursor-not-allowed'
                        }
                        style={{
                          color:
                            selectedSafetyTiers.length > 0 ? 'var(--accent)' : 'var(--text-muted)',
                        }}
                      >
                        {t('filters.clearSafety')}
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {SAFETY_TIER_OPTIONS.map((opt) => {
                      const checked = selectedSafetyTiers.includes(opt.id);
                      const facetCount =
                        availableFacets && selectedSafetyTiers.length === 0
                          ? (availableFacets.counts.safetyTiers[opt.id] ?? 0)
                          : null;
                      const dotColor =
                        opt.id === 'high'
                          ? 'var(--safety-high)'
                          : opt.id === 'above-average'
                            ? 'var(--accent)'
                            : 'var(--warning)';
                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                            facetCount === 0 ? 'opacity-45' : ''
                          }`}
                          style={{
                            backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-muted)',
                            borderColor: checked
                              ? 'var(--accent)'
                              : facetCount && facetCount > 0
                                ? 'rgba(0, 101, 189, 0.35)'
                                : 'var(--border-subtle)',
                            color: checked ? 'var(--accent)' : 'var(--text-primary)',
                          }}
                        >
                          <span className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleSafetyTier(opt.id)}
                              className="accent-[var(--accent)] cursor-pointer"
                            />
                            <span>{getSafetyTierLabel(opt.id, lang)}</span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {facetCount !== null && (
                              <span className="text-[10px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                                {facetCount}
                              </span>
                            )}
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: dotColor }}
                              aria-hidden="true"
                            />
                          </span>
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

      {/* Clear All Filters (right after safety) */}
      {onClearAllFilters && (
        <button
          type="button"
          onClick={onClearAllFilters}
          disabled={!hasAnyActiveFilter}
          aria-label={t('filters.clearAll')}
          title={t('filters.clearAll')}
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold shrink-0 transition-colors ${
            hasAnyActiveFilter ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'
          }`}
          style={{
            backgroundColor: hasAnyActiveFilter
              ? 'rgba(220, 38, 38, 0.12)'
              : 'rgba(220, 38, 38, 0.04)',
            borderColor: hasAnyActiveFilter ? '#dc2626' : 'rgba(220, 38, 38, 0.35)',
            color: '#dc2626',
          }}
        >
          <X className="w-3 h-3 shrink-0" />
          <span>{t('filters.clearAll')}</span>
        </button>
      )}

      {/* Live Stockholm Weather Pill (right of rental filters, 4-season colors) */}
      {liveWeather && (() => {
        const seasonPalette = getWeatherSeasonPalette(liveWeather.temperatureC);
        return (
          <>
            <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />
            <div data-tour="weather-pill" className="shrink-0 ml-auto">
              <button
                ref={weatherBtnRef}
                type="button"
                aria-expanded={weatherExpanded}
                onClick={toggleWeatherPopover}
                title={t('weather.summaryLine', {
                  temp: liveWeather.temperatureC,
                  feels: liveWeather.feelsLikeC,
                  cond: describeWeatherCode(liveWeather.weatherCode, lang),
                })}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: seasonPalette.bg,
                  borderColor: seasonPalette.border,
                  color: 'var(--text-primary)',
                }}
              >
                {liveWeather.severity === 'mild' ? (
                  <Sun className="w-3.5 h-3.5 shrink-0" style={{ color: seasonPalette.iconColor }} />
                ) : (
                  <CloudSnow className="w-3.5 h-3.5 shrink-0" style={{ color: seasonPalette.iconColor }} />
                )}
                <span className="tabular-nums">{liveWeather.temperatureC}°</span>
                {liveWeather.tempMinC !== undefined && liveWeather.tempMaxC !== undefined && (
                  <span className="tabular-nums opacity-75">
                    ({liveWeather.tempMinC}°/{liveWeather.tempMaxC}°)
                  </span>
                )}
                <span>· {describeWeatherShort(liveWeather.weatherCode, liveWeather.windKmh, lang)}</span>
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
                  <div
                    className="flex items-center justify-between gap-2 pb-1.5 border-b font-semibold"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  >
                    <span>
                      {t('weather.summaryLine', {
                        temp: liveWeather.temperatureC,
                        feels: liveWeather.feelsLikeC,
                        cond: describeWeatherCode(liveWeather.weatherCode, lang),
                      })}
                    </span>
                    <span
                      className="inline-flex items-center gap-0.5 tabular-nums shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Wind className="w-3 h-3" />
                      {liveWeather.windKmh} km/h
                    </span>
                  </div>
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
        );
      })()}
    </div>
  );
}
