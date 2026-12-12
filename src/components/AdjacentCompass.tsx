import { useLanguage } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import type { CardinalDirection, NeighboringSuburb } from '../lib/areaFilters';
import type { Neighborhood } from '../types';

export interface AdjacentCompassProps {
  currentHood: Neighborhood;
  neighbors: NeighboringSuburb[];
  selectedNeighborhoodIds: string[];
  onToggleNeighborhood: (hood: Neighborhood) => void;
}

export function AdjacentCompass({
  currentHood,
  neighbors,
  selectedNeighborhoodIds,
  onToggleNeighborhood,
}: AdjacentCompassProps) {
  const { t } = useLanguage();
  const currentSelected = selectedNeighborhoodIds.includes(currentHood.id);
  const byDir = new Map<CardinalDirection, NeighboringSuburb>();
  for (const n of neighbors) {
    byDir.set(n.direction, n);
  }

  function dirLabel(dir: CardinalDirection): string {
    return t(`areas.compass.${dir}` as TranslationKey);
  }

  function renderSlot(dir: CardinalDirection) {
    const item = byDir.get(dir);
    const localizedDir = dirLabel(dir);
    if (!item) {
      return (
        <span
          className="text-[10px] font-medium select-none opacity-40 px-1.5"
          style={{ color: 'var(--text-muted)' }}
          aria-label={t('areas.noNeighbor', { dir: localizedDir })}
        >
          —
        </span>
      );
    }

    const selected = selectedNeighborhoodIds.includes(item.hood.id);
    return (
      <button
        type="button"
        onClick={() => onToggleNeighborhood(item.hood)}
        className="inline-flex items-center max-w-full rounded-full border px-2 py-0.5 text-[10px] font-medium cursor-pointer transition-colors"
        style={{
          backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-surface)',
          borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
          color: selected ? 'var(--accent)' : 'var(--text-secondary)',
        }}
        title={t('areas.toggleNeighborTitle', {
          name: item.hood.name,
          km: item.distanceKm.toFixed(1),
          dir: localizedDir,
        })}
      >
        <span className="truncate">{item.hood.name}</span>
        <span className="opacity-65 ml-0.5 shrink-0">({localizedDir})</span>
      </button>
    );
  }

  return (
    <div
      className="rounded-xl border px-2 py-2"
      style={{
        backgroundColor: 'var(--bg-muted)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-1.5 gap-y-1">
        {/* North */}
        <div className="col-span-3 flex justify-center min-w-0">{renderSlot('N')}</div>

        {/* West */}
        <div className="flex justify-end min-w-0">{renderSlot('W')}</div>

        {/* Selectable Center Suburb + Circular Compass Dial */}
        <button
          type="button"
          aria-pressed={currentSelected}
          onClick={() => onToggleNeighborhood(currentHood)}
          title={t('areas.toggleSelfTitle', { name: currentHood.name })}
          className="relative inline-flex items-center justify-center shrink-0 cursor-pointer group"
        >
          <svg viewBox="0 0 64 64" className="w-[60px] h-[60px]" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r="28"
              fill="var(--bg-surface)"
              stroke={currentSelected ? 'var(--accent)' : 'var(--border-subtle)'}
              strokeWidth={currentSelected ? '1.8' : '1.25'}
            />
            <circle
              cx="32"
              cy="32"
              r="18"
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="0.75"
              strokeDasharray="2 2"
            />

            {/* Cardinal Tick Marks */}
            <line x1="32" y1="4" x2="32" y2="8" stroke="var(--accent)" strokeWidth="1.4" />
            <line x1="32" y1="56" x2="32" y2="60" stroke="var(--text-muted)" strokeWidth="1" />
            <line x1="4" y1="32" x2="8" y2="32" stroke="var(--text-muted)" strokeWidth="1" />
            <line x1="56" y1="32" x2="60" y2="32" stroke="var(--text-muted)" strokeWidth="1" />

            {/* Cardinal Letters */}
            <text
              x="32"
              y="14.5"
              textAnchor="middle"
              fontSize="7"
              fontWeight="700"
              fill="var(--accent)"
            >
              {dirLabel('N')}
            </text>
            <text
              x="32"
              y="53.5"
              textAnchor="middle"
              fontSize="6.5"
              fontWeight="600"
              fill="var(--text-muted)"
            >
              {dirLabel('S')}
            </text>
            <text
              x="12"
              y="34.2"
              textAnchor="middle"
              fontSize="6.5"
              fontWeight="600"
              fill="var(--text-muted)"
            >
              {dirLabel('W')}
            </text>
            <text
              x="52"
              y="34.2"
              textAnchor="middle"
              fontSize="6.5"
              fontWeight="600"
              fill="var(--text-muted)"
            >
              {dirLabel('E')}
            </text>

            {/* 4-Point Compass Rose */}
            <polygon points="32,17 34.8,29.2 32,32 29.2,29.2" fill="var(--accent)" opacity="0.35" />
            <polygon
              points="32,47 34.8,34.8 32,32 29.2,34.8"
              fill="var(--text-muted)"
              opacity="0.25"
            />
            <polygon
              points="17,32 29.2,29.2 32,32 29.2,34.8"
              fill="var(--text-muted)"
              opacity="0.25"
            />
            <polygon
              points="47,32 34.8,29.2 32,32 34.8,34.8"
              fill="var(--text-muted)"
              opacity="0.25"
            />
          </svg>
          <span
            className="absolute z-10 max-w-[92px] truncate rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold shadow-xs transition-colors"
            style={{
              backgroundColor: currentSelected ? 'var(--accent)' : 'var(--bg-surface)',
              borderColor: currentSelected ? 'var(--accent)' : 'var(--border-subtle)',
              color: currentSelected ? '#ffffff' : 'var(--text-primary)',
            }}
          >
            {currentHood.name}
          </span>
        </button>

        {/* East */}
        <div className="flex justify-start min-w-0">{renderSlot('E')}</div>

        {/* South */}
        <div className="col-span-3 flex justify-center min-w-0">{renderSlot('S')}</div>
      </div>
    </div>
  );
}
