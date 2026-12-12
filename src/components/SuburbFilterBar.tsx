import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search } from 'lucide-react';
import {
  CENTRALEN_TIME_BANDS,
  CORRIDOR_OPTIONS,
  POI_FILTER_GROUPS,
  type CentralenTimeBandId,
  type CorridorOption,
  type PoiFilterGroupId,
} from '../lib/areaFilters';
import {
  POI_CATEGORY_META,
  PRIMARY_POI_CATEGORIES,
  SECONDARY_POI_CATEGORIES,
} from '../lib/overpass';
import type { PoiCategory } from '../types';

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
  selectedTimeBands: CentralenTimeBandId[];
  onToggleTimeBand: (band: CentralenTimeBandId) => void;
  onClearTimeBands: () => void;
  selectedPoiGroups?: PoiFilterGroupId[];
  onTogglePoiGroup?: (id: PoiFilterGroupId) => void;
  onClearPoiGroups?: () => void;
  selectedPoiCategories?: PoiCategory[];
  onTogglePoiCategory?: (cat: PoiCategory) => void;
  onClearPoiCategories?: () => void;
  minRentSek: number;
  maxRentSek: number;
  onRentRangeChange: (minRentSek: number, maxRentSek: number) => void;
}

export function SuburbFilterBar({
  search,
  onSearchChange,
  selectedCorridors,
  onToggleCorridor,
  onClearCorridors,
  selectedTimeBands,
  onToggleTimeBand,
  onClearTimeBands,
  selectedPoiGroups = [],
  onTogglePoiGroup,
  onClearPoiGroups,
  selectedPoiCategories = [],
  onTogglePoiCategory,
  onClearPoiCategories,
  minRentSek,
  maxRentSek,
  onRentRangeChange,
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

  useEffect(() => {
    if (!poiMenuOpen && !corridorMenuOpen && !timeMenuOpen && !amenityMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPoiMenuOpen(false);
        setCorridorMenuOpen(false);
        setTimeMenuOpen(false);
        setAmenityMenuOpen(false);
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
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [poiMenuOpen, corridorMenuOpen, timeMenuOpen, amenityMenuOpen]);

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

  const corridorSummaryLabel =
    selectedCorridors.length === 0
      ? 'All corridors'
      : selectedCorridors.length <= 2
        ? selectedCorridors.join(', ')
        : `${selectedCorridors.length} corridors`;

  const timeSummaryLabel =
    selectedTimeBands.length === 0
      ? 'Any time'
      : selectedTimeBands.length <= 2
        ? selectedTimeBands
            .map((id) => CENTRALEN_TIME_BANDS.find((b) => b.id === id)?.label ?? id)
            .join(', ')
        : `${selectedTimeBands.length} ranges`;

  const poiSummaryLabel =
    selectedPoiGroups.length === 0
      ? 'Any'
      : selectedPoiGroups.length <= 2
        ? selectedPoiGroups
            .map((id) => POI_FILTER_GROUPS.find((g) => g.id === id)?.label ?? id)
            .join(', ')
        : `${selectedPoiGroups.length} selected`;

  const amenitySummaryLabel =
    selectedPoiCategories.length === 0
      ? 'Any'
      : selectedPoiCategories.length <= 2
        ? selectedPoiCategories.map((c) => POI_CATEGORY_META[c].shortLabel).join(', ')
        : `${selectedPoiCategories.length} selected`;

  return (
    <div
      role="region"
      aria-label="Suburb filters"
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
          placeholder="Search suburb/station…"
          aria-label="Search suburbs"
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
          Transit corridors:
        </span>
        <button
          ref={corridorBtnRef}
          type="button"
          aria-expanded={corridorMenuOpen}
          aria-label="Filter by transit corridors"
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
              aria-label="Select transit corridors"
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
                <span className="font-bold">Transit corridors (multi-select)</span>
                {selectedCorridors.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearCorridors}
                    className="underline font-semibold cursor-pointer"
                    style={{ color: 'var(--accent)' }}
                  >
                    Clear corridors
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
                      <span className="truncate">{c}</span>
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

      {/* Multi-Select Time to T-Centralen Filter */}
      <div className="flex items-center gap-1 shrink-0">
        <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
          To T-Centralen:
        </span>
        <button
          ref={timeBtnRef}
          type="button"
          aria-expanded={timeMenuOpen}
          aria-label="Filter by time to T-Centralen"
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
              aria-label="Select time to T-Centralen"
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
                <span className="font-bold">To T-Centralen (multi-select)</span>
                {selectedTimeBands.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearTimeBands}
                    className="underline font-semibold cursor-pointer"
                    style={{ color: 'var(--accent)' }}
                  >
                    Clear times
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

      {/* Multi-Select POI Category Filter */}
      {onTogglePoiGroup && (
        <>
          <span className="h-4 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <div className="flex items-center gap-1 shrink-0">
            <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
              POIs:
            </span>
            <button
              ref={poiBtnRef}
              type="button"
              aria-expanded={poiMenuOpen}
              aria-label="Filter by POI categories"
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
                  aria-label="Select POI categories"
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
                    <span className="font-bold">Must include POIs (multi-select)</span>
                    {selectedPoiGroups.length > 0 && onClearPoiGroups && (
                      <button
                        type="button"
                        onClick={onClearPoiGroups}
                        className="underline font-semibold cursor-pointer"
                        style={{ color: 'var(--accent)' }}
                      >
                        Clear POIs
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
                          <span className="truncate">{group.label}</span>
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
              Amenities:
            </span>
            <button
              ref={amenityBtnRef}
              type="button"
              aria-expanded={amenityMenuOpen}
              aria-label="Filter by amenity categories"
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
                  aria-label="Select amenity categories"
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
                    <span className="font-bold">Amenities by category (multi-select)</span>
                    {selectedPoiCategories.length > 0 && onClearPoiCategories && (
                      <button
                        type="button"
                        onClick={onClearPoiCategories}
                        className="underline font-semibold cursor-pointer"
                        style={{ color: 'var(--accent)' }}
                      >
                        Clear amenities
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ALL_AMENITY_CATEGORIES.map((cat) => {
                      const checked = selectedPoiCategories.includes(cat);
                      const meta = POI_CATEGORY_META[cat];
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
                          <span className="truncate">{meta.shortLabel}</span>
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
          Rent:
        </span>
        <input
          type="number"
          step={1000}
          min={0}
          max={maxRentSek}
          aria-label="Min rent SEK"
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
          aria-label="Max rent SEK"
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
        <span style={{ color: 'var(--text-muted)' }}>SEK</span>
        <span
          className="text-[9.5px] italic ml-0.5"
          style={{ color: 'var(--text-muted)' }}
          title="Rent range is used only for rental site links and does not filter suburb cards"
        >
          (for rental sites only)
        </span>
      </div>
    </div>
  );
}
