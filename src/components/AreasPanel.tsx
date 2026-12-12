import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckSquare, ExternalLink, Search, ShieldCheck, Square, Train } from 'lucide-react';
import {
  buildQasaAreaUrl,
  buildSamtryggAreaUrl,
  NEIGHBORHOODS,
} from '../data/neighborhoods';
import {
  computeCommute,
  estimateWalkMinutes,
  findShortestMetroPath,
  haversineKm,
} from '../lib/commute';
import { METRO_STATIONS } from '../data/metro';
import { summarizeAreaPois } from '../lib/geo';
import type { MetroStation, Neighborhood, OfficeLocation, PoiItem } from '../types';

function getDirectToCentralenInfo(hood: Neighborhood): {
  station: MetroStation;
  walkMinutes: number;
  trainMinutes: number;
  totalMinutes: number;
} {
  // All Red & Green stations connect directly to T-Centralen without transfers
  let bestStation = METRO_STATIONS[0];
  let bestDist = Infinity;
  for (const s of METRO_STATIONS) {
    if (s.id === 't-centralen') continue;
    const d = haversineKm(hood.center, s);
    if (d < bestDist) {
      bestDist = d;
      bestStation = s;
    }
  }
  const walkMinutes = Math.max(1, Math.round(estimateWalkMinutes(bestDist)));
  const path = findShortestMetroPath(bestStation.id, 't-centralen');
  const trainMinutes = path ? path.minutes : 0;
  return {
    station: bestStation,
    walkMinutes,
    trainMinutes,
    totalMinutes: walkMinutes + trainMinutes,
  };
}

export interface AreasPanelProps {
  office: OfficeLocation;
  maxCommuteMinutes: number;
  minRentSek: number;
  maxRentSek: number;
  onRentRangeChange: (minRentSek: number, maxRentSek: number) => void;
  pois: PoiItem[];
  selectedNeighborhoodIds: string[];
  onToggleNeighborhood: (hood: Neighborhood) => void;
  onSelectAllNeighborhoods: (ids: string[]) => void;
  onClearSelectedNeighborhoods: () => void;
}

const CORRIDORS = ['All', 'Inner City', 'Red South', 'Red North', 'Green West', 'Green South'] as const;

function safetyBadgeStyle(tier: Neighborhood['safetyTier']) {
  if (tier === 'high') {
    return { bg: 'rgba(23, 157, 77, 0.14)', color: 'var(--safety-high)' };
  }
  if (tier === 'above-average') {
    return { bg: 'var(--accent-soft)', color: 'var(--safety-above)' };
  }
  return { bg: 'var(--warning-soft)', color: 'var(--safety-mixed)' };
}

export function AreasPanel({
  office,
  maxCommuteMinutes,
  minRentSek,
  maxRentSek,
  onRentRangeChange,
  pois,
  selectedNeighborhoodIds,
  onToggleNeighborhood,
  onSelectAllNeighborhoods,
  onClearSelectedNeighborhoods,
}: AreasPanelProps) {
  const [search, setSearch] = useState('');
  const [corridor, setCorridor] = useState<(typeof CORRIDORS)[number]>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return NEIGHBORHOODS.map((hood) => ({
      hood,
      commute: computeCommute(hood.center, office, maxCommuteMinutes),
    }))
      .filter(({ hood }) => {
        if (corridor !== 'All' && hood.corridor !== corridor) return false;
        if (!q) return true;
        return (
          hood.name.toLowerCase().includes(q) ||
          hood.vibe.toLowerCase().includes(q) ||
          hood.servingStations.some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => a.commute.totalMinutes - b.commute.totalMinutes);
  }, [search, corridor, office, maxCommuteMinutes]);

  return (
    <div className="p-4 space-y-3" data-tour="areas-panel">
      <div className="space-y-2">
        <div className="relative">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search area, vibe, or station..."
            className="w-full rounded-lg border pl-9 pr-3 py-2 text-xs outline-none"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CORRIDORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCorridor(c)}
              className="rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-colors"
              style={{
                backgroundColor: corridor === c ? 'var(--accent)' : 'var(--bg-muted)',
                color: corridor === c ? '#ffffff' : 'var(--text-secondary)',
                borderColor: corridor === c ? 'var(--accent)' : 'var(--border-subtle)',
              }}
            >
              {c}
            </button>
          ))}
        </div>
        {/* Rental Price Range Filter for Qasa & Samtrygg Links */}
        <div
          className="rounded-lg border p-2.5 space-y-1.5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold">Rental price filter (Qasa &amp; Samtrygg)</span>
            <span className="tabular-nums font-bold" style={{ color: 'var(--accent)' }}>
              {minRentSek.toLocaleString()}–{maxRentSek.toLocaleString()} SEK
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[10px] space-y-0.5" style={{ color: 'var(--text-muted)' }}>
              <span>Min SEK/mo</span>
              <input
                type="number"
                step={1000}
                min={0}
                max={maxRentSek}
                value={minRentSek}
                onChange={(e) => onRentRangeChange(Math.max(0, Number(e.target.value) || 0), maxRentSek)}
                className="w-full rounded-md border px-2 py-1 text-xs tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-app)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </label>
            <label className="text-[10px] space-y-0.5" style={{ color: 'var(--text-muted)' }}>
              <span>Max SEK/mo</span>
              <input
                type="number"
                step={1000}
                min={minRentSek}
                max={80000}
                value={maxRentSek}
                onChange={(e) => onRentRangeChange(minRentSek, Math.max(minRentSek, Number(e.target.value) || 0))}
                className="w-full rounded-md border px-2 py-1 text-xs tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-app)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </label>
          </div>
        </div>

        <div
          className="flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs"
          style={{
            backgroundColor: selectedNeighborhoodIds.length > 0 ? 'var(--accent-soft)' : 'var(--bg-muted)',
            borderColor: selectedNeighborhoodIds.length > 0 ? 'var(--accent)' : 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="font-medium">
            {selectedNeighborhoodIds.length > 0
              ? `${selectedNeighborhoodIds.length} ${selectedNeighborhoodIds.length === 1 ? 'area' : 'areas'} selected`
              : `${filtered.length} areas shown`}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectAllNeighborhoods(filtered.map((f) => f.hood.id))}
              className="font-semibold underline cursor-pointer"
              style={{ color: 'var(--accent)' }}
            >
              Select all
            </button>
            {selectedNeighborhoodIds.length > 0 && (
              <button
                type="button"
                onClick={onClearSelectedNeighborhoods}
                className="font-semibold underline cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                Unselect / Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.map(({ hood, commute }) => {
          const badge = safetyBadgeStyle(hood.safetyTier);
          const isSelected = selectedNeighborhoodIds.includes(hood.id);
          const areaPoiSummary = summarizeAreaPois(hood, pois);
          const directCentralen = getDirectToCentralenInfo(hood);
          return (
            <motion.article
              key={hood.id}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => onToggleNeighborhood(hood)}
              className="rounded-xl border p-3.5 space-y-2 cursor-pointer transition-shadow"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)',
                boxShadow: isSelected ? 'var(--shadow-card)' : undefined,
              }}
            >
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
                    <h3 className="text-sm font-semibold leading-snug">{hood.name}</h3>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {hood.corridor} • {hood.municipality}
                    </p>
                  </div>
                </div>
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
                  style={{
                    backgroundColor: commute.withinLimit
                      ? 'rgba(23, 157, 77, 0.14)'
                      : 'var(--warning-soft)',
                    color: commute.withinLimit ? 'var(--sl-green)' : 'var(--warning)',
                  }}
                >
                  ~{commute.totalMinutes} min
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                  style={{ backgroundColor: badge.bg, color: badge.color }}
                >
                  <ShieldCheck className="w-3 h-3" />
                  {hood.safetyLabel}
                </span>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] tabular-nums"
                  style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}
                >
                  {hood.rentRangeSek}
                </span>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {hood.vibe}
              </p>

              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Dining &amp; Entertainment:</strong>{' '}
                {hood.entertainmentAndDining}
              </p>

              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Museums &amp; History:</strong>{' '}
                {hood.cultureAndHistory}
              </p>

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

              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                <strong style={{ color: 'var(--text-secondary)' }}>Safety rationale:</strong>{' '}
                {hood.safetyNote}
              </p>

              <div
                className="rounded-lg px-2.5 py-1.5 text-[11px] space-y-0.5 tabular-nums"
                style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}
              >
                <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
                  <Train className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span>
                    Closest direct to T-Centralen: {directCentralen.station.name} (
                    {directCentralen.station.lines.map((l) => (l === 'red' ? 'Red' : 'Green')).join('/')})
                  </span>
                </div>
                <div>
                  Est. to T-Centralen: <strong>{directCentralen.walkMinutes}m walk</strong> +{' '}
                  <strong>{directCentralen.trainMinutes}m train</strong> ={' '}
                  <strong>{directCentralen.totalMinutes} min</strong>
                </div>
              </div>

              {/* Citations & Quick Search Links */}
              <div
                className="pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-[11px]"
                style={{ borderColor: 'var(--border-subtle)' }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex flex-wrap gap-2">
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
                <div className="flex flex-wrap gap-2">
                  {hood.citations.map((c) => (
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
