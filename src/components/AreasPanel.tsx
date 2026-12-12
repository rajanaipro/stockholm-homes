import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  CheckSquare,
  CloudSnow,
  ExternalLink,
  ShieldCheck,
  Square,
  Train,
  X,
} from 'lucide-react';
import {
  buildInstagramAreaUrl,
  buildQasaAreaUrl,
  buildSamtryggAreaUrl,
  buildYouTubeAreaUrl,
  NEIGHBORHOODS,
} from '../data/neighborhoods';
import {
  filterNeighborhoods,
  getNeighboringSuburbs,
  type CentralenTimeBandId,
  type CorridorOption,
  type FilteredNeighborhoodItem,
  type LineFilter,
} from '../lib/areaFilters';
import { AdjacentCompass } from './AdjacentCompass';
import { summarizeAreaPois } from '../lib/geo';
import type {
  LiveStockholmWeather,
  Neighborhood,
  OfficeLocation,
  PoiItem,
} from '../types';

export interface AreasPanelProps {
  office: OfficeLocation;
  maxCommuteMinutes: number;
  minRentSek: number;
  maxRentSek: number;
  pois: PoiItem[];
  selectedNeighborhoodIds: string[];
  totalCount?: number;
  highlightedNeighborhoodId?: string | null;
  filteredAreas?: FilteredNeighborhoodItem[];
  liveWeather?: LiveStockholmWeather | null;
  search?: string;
  selectedCorridors?: CorridorOption[];
  lineFilter?: LineFilter;
  selectedTimeBands?: CentralenTimeBandId[];
  onToggleNeighborhood: (hood: Neighborhood, source?: 'card' | 'compass') => void;
  onSelectAllNeighborhoods?: (ids: string[]) => void;
  onClearSelectedNeighborhoods?: () => void;
}

function safetyBadgeStyle(tier: Neighborhood['safetyTier']) {
  if (tier === 'high') {
    return { bg: 'rgba(23, 157, 77, 0.14)', color: 'var(--safety-high)' };
  }
  if (tier === 'above-average') {
    return { bg: 'var(--accent-soft)', color: 'var(--safety-above)' };
  }
  return { bg: 'var(--warning-soft)', color: 'var(--safety-mixed)' };
}

function weatherTierStyle(tier: Neighborhood['weatherCommute']['tier']) {
  if (tier === 'sheltered') {
    return { bg: 'rgba(23, 157, 77, 0.12)', color: 'var(--sl-green)' };
  }
  if (tier === 'moderate') {
    return { bg: 'var(--accent-soft)', color: 'var(--accent)' };
  }
  return { bg: 'var(--warning-soft)', color: 'var(--warning)' };
}

export function AreasPanel({
  office,
  maxCommuteMinutes,
  minRentSek,
  maxRentSek,
  pois,
  selectedNeighborhoodIds,
  totalCount = NEIGHBORHOODS.length,
  highlightedNeighborhoodId,
  filteredAreas,
  liveWeather = null,
  search = '',
  selectedCorridors = [],
  lineFilter = 'all',
  selectedTimeBands = [],
  onToggleNeighborhood,
  onSelectAllNeighborhoods,
  onClearSelectedNeighborhoods,
}: AreasPanelProps) {
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!highlightedNeighborhoodId) return;
    const el = cardRefs.current[highlightedNeighborhoodId];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [highlightedNeighborhoodId]);

  const filtered = useMemo(() => {
    if (filteredAreas) return filteredAreas;
    return filterNeighborhoods({
      search,
      selectedCorridors,
      lineFilter,
      selectedTimeBands,
      office,
      maxCommuteMinutes,
    });
  }, [filteredAreas, search, selectedCorridors, lineFilter, selectedTimeBands, office, maxCommuteMinutes]);

  const selectedSuburbs = useMemo(
    () => NEIGHBORHOODS.filter((h) => selectedNeighborhoodIds.includes(h.id)),
    [selectedNeighborhoodIds]
  );

  return (
    <div data-tour="areas-panel">
      {/* Fixed Selection & Count Pane */}
      <div
        className="sticky top-0 z-10 border-b px-4 py-2 space-y-1.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {filtered.length < totalCount
              ? `${filtered.length} / ${totalCount} areas`
              : `${filtered.length} areas`}
            {selectedNeighborhoodIds.length > 0 && (
              <span style={{ color: 'var(--accent)' }}>
                {' '}· {selectedNeighborhoodIds.length} focused
              </span>
            )}
          </span>
          <div className="flex items-center gap-2.5 shrink-0">
            {onSelectAllNeighborhoods && (
              <button
                type="button"
                onClick={() => onSelectAllNeighborhoods(filtered.map((f) => f.hood.id))}
                disabled={filtered.length === 0}
                className="font-semibold underline cursor-pointer disabled:opacity-40"
                style={{ color: 'var(--accent)' }}
              >
                Select all
              </button>
            )}
            {selectedNeighborhoodIds.length > 0 && onClearSelectedNeighborhoods && (
              <button
                type="button"
                onClick={onClearSelectedNeighborhoods}
                className="font-semibold underline cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {selectedSuburbs.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {selectedSuburbs.slice(0, 4).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onToggleNeighborhood(s)}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
                title={`Remove ${s.name} from focus`}
              >
                {s.name}
                <X className="w-2.5 h-2.5" />
              </button>
            ))}
            {selectedSuburbs.length > 4 && (
              <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                +{selectedSuburbs.length - 4} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Suburb Cards */}
      <div className="p-4 space-y-3">
        {filtered.length === 0 && (
          <div
            className="rounded-xl border p-4 text-center text-xs"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            No suburbs match the current filters in the top bar.
          </div>
        )}
        {filtered.map(({ hood, commute, directCentralen }) => {
          const safetyStyle = safetyBadgeStyle(hood.safetyTier);
          const weatherStyle = weatherTierStyle(hood.weatherCommute.tier);
          const isSelected = selectedNeighborhoodIds.includes(hood.id);
          const isHighlighted = highlightedNeighborhoodId === hood.id;
          const areaPoiSummary = summarizeAreaPois(hood, pois);
          const neighbors = getNeighboringSuburbs(hood);
          const weatherExtra = liveWeather?.extraWalkMinutes ?? 0;

          return (
            <motion.article
              key={hood.id}
              ref={(el) => {
                cardRefs.current[hood.id] = el;
              }}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => onToggleNeighborhood(hood)}
              className={`rounded-xl border p-3.5 space-y-2.5 cursor-pointer transition-shadow ${
                isHighlighted ? 'ring-2 ring-[var(--accent)]' : ''
              }`}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: isSelected || isHighlighted ? 'var(--accent)' : 'var(--border-subtle)',
                boxShadow: isSelected || isHighlighted ? 'var(--shadow-card)' : undefined,
              }}
            >
              {/* 1. Header: Name + Commute + Typical Rent */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <span
                    className="mt-0.5 shrink-0"
                    style={{ color: isSelected ? 'var(--accent)' : 'var(--text-muted)' }}
                    aria-hidden="true"
                  >
                    {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold leading-snug">{hood.name}</h3>
                    <p className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {hood.rentRangeSek}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className="inline-block rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
                    style={{
                      backgroundColor: commute.withinLimit
                        ? 'rgba(23, 157, 77, 0.14)'
                        : 'var(--warning-soft)',
                      color: commute.withinLimit ? 'var(--sl-green)' : 'var(--warning)',
                    }}
                  >
                    ~{commute.totalMinutes} min
                  </span>
                  <div className="text-[9.5px] leading-tight mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    to/from {office.isDefault ? 'T-Centralen' : office.name}
                  </div>
                </div>
              </div>

              {/* 2. Shaded Transit & Weather Factor Box */}
              <div
                className="rounded-lg px-2.5 py-2 text-[11px] space-y-1 tabular-nums"
                style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <Train className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                    Closest direct to T-Centralen: {directCentralen.station.name} (
                    {directCentralen.station.lines
                      .map((l) => (l === 'red' ? 'Red' : l === 'blue' ? 'Blue' : 'Green'))
                      .join('/')})
                  </span>
                </div>
                <div>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    style={{ backgroundColor: weatherStyle.bg, color: weatherStyle.color }}
                  >
                    <CloudSnow className="w-3 h-3" />
                    {hood.weatherCommute.label}
                  </span>
                </div>
                <div>
                  To T-Centralen: <strong>{directCentralen.walkMinutes}m walk</strong> +{' '}
                  <strong>{directCentralen.trainMinutes}m train</strong> ={' '}
                  <strong>{directCentralen.totalMinutes} min</strong>
                  {weatherExtra > 0 && (
                    <span className="ml-1 font-semibold" style={{ color: 'var(--warning)' }}>
                      (+{weatherExtra}m in today&apos;s weather)
                    </span>
                  )}
                </div>
                <div className="leading-snug" style={{ color: 'var(--text-muted)' }}>
                  {hood.weatherCommute.tip}
                </div>
              </div>

              {/* 3. Lifestyle Block: Vibe, Dining & Entertainment, Culture, Shopping */}
              <div className="space-y-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <p>
                  <strong style={{ color: 'var(--text-primary)' }}>Vibe:</strong> {hood.vibe}
                </p>
                <p>
                  <strong style={{ color: 'var(--text-primary)' }}>Dining &amp; Entertainment:</strong>{' '}
                  {hood.entertainmentAndDining}
                </p>
                <p>
                  <strong style={{ color: 'var(--text-primary)' }}>Culture:</strong>{' '}
                  {hood.cultureAndHistory}
                </p>
                <p>
                  <strong style={{ color: 'var(--text-primary)' }}>Shopping:</strong> {hood.shopping}
                </p>
              </div>

              {/* 3b. Immediate Neighboring Suburbs Compass */}
              {neighbors.length > 0 && (
                <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
                  <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Adjacent suburbs
                  </div>
                  <AdjacentCompass
                    currentHood={hood}
                    neighbors={neighbors}
                    selectedNeighborhoodIds={selectedNeighborhoodIds}
                    onToggleNeighborhood={(h) => onToggleNeighborhood(h, 'compass')}
                  />
                </div>
              )}

              {/* 4. Safety Badge + Rationale */}
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold mr-1.5 align-middle"
                  style={{ backgroundColor: safetyStyle.bg, color: safetyStyle.color }}
                >
                  <ShieldCheck className="w-3 h-3" />
                  {hood.safetyLabel}
                </span>
                {hood.safetyNote}
              </p>

              {/* 4. Local POIs in this area */}
              {areaPoiSummary.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Local POIs in this area
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {areaPoiSummary.map((item) => (
                      <span
                        key={item.category}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium tabular-nums"
                        style={{
                          backgroundColor: `${item.color}16`,
                          color: item.color,
                        }}
                      >
                        {item.label} ({item.count})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 6. Labeled Rentals & Sources Footer Rows */}
              <div
                className="pt-2 border-t space-y-1 text-[11px]"
                style={{ borderColor: 'var(--border-subtle)' }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Rentals:
                  </span>
                  <a
                    href={buildQasaAreaUrl(hood.searchAreaQuery, minRentSek, maxRentSek)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    Qasa <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={buildSamtryggAreaUrl(hood.searchAreaQuery, hood.center)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    Samtrygg <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Social:
                  </span>
                  <a
                    href={buildInstagramAreaUrl(hood.searchAreaQuery)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    Instagram <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={buildYouTubeAreaUrl(hood.searchAreaQuery)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    YouTube <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Sources:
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
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}
