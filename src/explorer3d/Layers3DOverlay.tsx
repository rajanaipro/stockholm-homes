import { useEffect, useState } from 'react';
import {
  BedDouble,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Castle,
  Dumbbell,
  Film,
  Flame,
  GraduationCap,
  Home,
  Hospital,
  Landmark,
  Layers,
  MapPin,
  Pill,
  Plane,
  Scissors,
  Shield,
  Ship,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  Store,
  TrainFront,
  TramFront,
  Trees,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  getPoiCategoryShortLabel,
  POI_CATEGORY_META,
  PRIMARY_POI_CATEGORIES,
  SECONDARY_POI_CATEGORIES,
} from '../lib/overpass';
import type { Language, PoiCategory } from '../types';
import type { Scene3DLayers } from './flybyTypes';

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

export interface Layers3DOverlayProps {
  lang: Language;
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
  layers: Scene3DLayers;
  onToggleLayer: (key: keyof Scene3DLayers) => void;
  activeCategories: PoiCategory[];
  onToggleCategory: (category: PoiCategory) => void;
  onClearCategories: () => void;
  poiStatus: 'idle' | 'loading' | 'ready';
  visiblePoiCount: number;
  labels: {
    layersTitle: string;
    sceneLayers: string;
    highlights: string;
    buildings: string;
    trees: string;
    stations: string;
    shortlist: string;
    boundary: string;
    primaryPois: string;
    morePois: string;
    clearAll: string;
    loadingPois: string;
    showingCount: string;
  };
}

export function Layers3DOverlay({
  lang,
  open: controlledOpen,
  onOpenChange,
  layers,
  onToggleLayer,
  activeCategories,
  onToggleCategory,
  onClearCategories,
  poiStatus,
  visiblePoiCount,
  labels,
}: Layers3DOverlayProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const setOpen = (nextOrUpdater: boolean | ((prev: boolean) => boolean)) => {
    const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(open) : nextOrUpdater;
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const sceneItems: Array<{
    key: keyof Scene3DLayers;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'highlights', label: labels.highlights, icon: Sparkles },
    { key: 'buildings', label: labels.buildings, icon: Building2 },
    { key: 'trees', label: labels.trees, icon: Trees },
    { key: 'stations', label: labels.stations, icon: TrainFront },
    { key: 'shortlist', label: labels.shortlist, icon: Home },
    { key: 'boundary', label: labels.boundary, icon: MapPin },
  ];

  const renderPoiButtons = (categories: PoiCategory[]) => (
    <div className="grid grid-cols-2 gap-1.5">
      {categories.map((cat) => {
        const active = activeCategories.includes(cat);
        const meta = POI_CATEGORY_META[cat];
        const Icon = POI_LUCIDE_ICON[cat];
        return (
          <button
            key={cat}
            type="button"
            aria-pressed={active}
            onClick={() => onToggleCategory(cat)}
            className="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium text-left transition-colors cursor-pointer"
            style={{
              backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-muted)',
              borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
              color: active ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: meta.color }}
              aria-hidden="true"
            />
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{getPoiCategoryShortLabel(cat, lang)}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="absolute top-16 left-3 z-20 flex flex-col items-start gap-2 pointer-events-none">
      <div className="pointer-events-auto">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-md backdrop-blur-md transition-colors cursor-pointer"
          style={{
            backgroundColor: open ? 'var(--accent)' : 'var(--bg-surface)',
            borderColor: open ? 'var(--accent)' : 'var(--border-subtle)',
            color: open ? '#ffffff' : 'var(--text-primary)',
          }}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{labels.layersTitle}</span>
          {activeCategories.length > 0 && (
            <span
              className="inline-flex items-center justify-center min-w-[1.1rem] h-4 px-1 rounded-full text-[10px] font-bold tabular-nums"
              style={{
                backgroundColor: open ? 'rgba(255,255,255,0.22)' : 'var(--accent-soft)',
                color: open ? '#ffffff' : 'var(--accent)',
              }}
            >
              {activeCategories.length}
            </span>
          )}
        </button>
      </div>

      {open && (
        <div
          className="pointer-events-auto w-[340px] max-w-[calc(100vw-1.5rem)] max-h-[68vh] overflow-y-auto rounded-xl border p-3.5 shadow-2xl space-y-3.5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <div
            className="flex items-center justify-between border-b pb-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              {labels.layersTitle}
            </span>
            <button
              type="button"
              aria-label="Close layers"
              onClick={() => setOpen(false)}
              className="p-1 rounded-md hover:bg-[var(--bg-muted)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <section className="space-y-2">
            <h3
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              {labels.sceneLayers}
            </h3>
            <div className="grid grid-cols-2 gap-1.5">
              {sceneItems.map(({ key, label, icon: Icon }) => {
                const active = layers[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleLayer(key)}
                    className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium text-left transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-muted)',
                      borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                      color: active ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section
            className="space-y-2 pt-2.5 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                {labels.primaryPois}
              </h3>
              {activeCategories.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCategories}
                  className="text-[11px] font-semibold underline cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  {labels.clearAll}
                </button>
              )}
            </div>
            {poiStatus === 'loading' && (
              <p className="text-[11px]" style={{ color: 'var(--accent)' }}>
                {labels.loadingPois}
              </p>
            )}
            {activeCategories.length > 0 && poiStatus !== 'loading' && (
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {labels.showingCount.replace('{{count}}', String(visiblePoiCount))}
              </p>
            )}
            {renderPoiButtons(PRIMARY_POI_CATEGORIES)}
          </section>

          <section
            className="space-y-2 pt-2.5 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <h3
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              {labels.morePois}
            </h3>
            {renderPoiButtons(SECONDARY_POI_CATEGORIES)}
          </section>
        </div>
      )}
    </div>
  );
}
