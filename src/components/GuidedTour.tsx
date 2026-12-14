import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';

export interface TourStep {
  title: string;
  body: string;
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  target: string;
  fallbackTarget?: string;
  tab?: 'areas' | 'shortlist';
  openMapPopover?: 'layers' | 'config' | 'legend' | null;
  openAssistant?: boolean;
}

export const TOUR_STEPS: TourStep[] = [
  {
    title: 'Filter Suburbs',
    body: 'Search or combine filters across all 91 Stockholm suburbs by transit, interchanges, travel time, municipality, driving distance, amenities, and perceived safety. Your selections stay in sync automatically.',
    titleKey: 'tour.step2.title',
    bodyKey: 'tour.step2.body',
    target: 'filter-bar',
    tab: 'areas',
  },
  {
    title: 'Live Stockholm Weather',
    body: 'Click the weather readout at the top for live temperature, daily highs and lows, wind gusts, daylight hours, snow depth, and weather delays for transit and driving.',
    titleKey: 'tour.step1.title',
    bodyKey: 'tour.step1.body',
    target: 'weather-pill',
    tab: 'areas',
    openMapPopover: null,
  },
  {
    title: 'Workplace & Property Settings',
    body: 'Open Config on the map to move your workplace pin, adjust the 15–60 min commute range, or set your target rent for rental site links.',
    titleKey: 'tour.step3.title',
    bodyKey: 'tour.step3.body',
    target: 'commute-controls',
    tab: 'areas',
    openMapPopover: 'config',
  },
  {
    title: 'Map Layers & Legend',
    body: 'Open Layers on the map to show commute zones, suburb boundaries, and 26 everyday places. Open Legend anytime for transit symbols (T/J/L/B/F) and Perceived Safety Indicators.',
    titleKey: 'tour.step5.title',
    bodyKey: 'tour.step5.body',
    target: 'poi-layers',
    tab: 'areas',
    openMapPopover: 'layers',
  },
  {
    title: 'Suburbs & Neighbor Compass',
    body: 'Browse all 91 suburbs with transit and car travel times, Perceived Safety Indicators, live Brå and Polisen context, nearby suburbs, and rental links.',
    titleKey: 'tour.step4.title',
    bodyKey: 'tour.step4.body',
    target: 'areas-panel',
    tab: 'areas',
  },
  {
    title: '3D Suburb Flyby',
    body: 'Open 3D Flyby on any supported suburb for a building-level tour over 7 local highlights (grocery store, gym, salon, train station, park, museum, and culture). Adjust tour speed, switch seasons or map layers, and move freely with keyboard or on-screen controls.',
    titleKey: 'tour.step9.title',
    bodyKey: 'tour.step9.body',
    target: 'flyby-3d',
    fallbackTarget: 'areas-panel',
    tab: 'areas',
  },
  {
    title: 'Ask AI & 60-Day Offline Cache',
    body: 'Ask about suburbs, station exits, nearby places, or the safety legend. Instant answers sync the map and filters, compare up to 10 areas, and can use built-in Chrome AI (Gemini Nano) or local on-device AI.',
    titleKey: 'tour.step7.title',
    bodyKey: 'tour.step7.body',
    target: 'assistant-panel',
    openAssistant: true,
  },
  {
    title: 'Shortlist, Compare & Share',
    body: 'Save listing URLs from Qasa, Blocket Bostad, or Samtrygg in the Shortlist tab. Compare 2–4 homes side by side or share your shortlist with a link.',
    titleKey: 'tour.step6.title',
    bodyKey: 'tour.step6.body',
    target: 'shortlist-panel',
    tab: 'shortlist',
  },
  {
    title: 'Rental Sites & Official Sources',
    body: 'Open Rental Sites & Sources anytime for direct links to Swedish rental portals plus SL, City of Stockholm, Swedish Police, OpenStreetMap, Wikipedia, and Open-Meteo.',
    titleKey: 'tour.step8.title',
    bodyKey: 'tour.step8.body',
    target: 'resources-btn',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function clampRect(rect: DOMRect, pad = 4): SpotlightRect | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const top = Math.max(4, Math.round(rect.top - pad));
  const left = Math.max(4, Math.round(rect.left - pad));
  const right = Math.min(vw - 4, Math.round(rect.right + pad));
  const bottom = Math.min(vh - 4, Math.round(rect.bottom + pad));
  if (right <= left || bottom <= top) return null;
  return {
    top,
    left,
    width: right - left,
    height: bottom - top,
  };
}

function computeFloatingCardPos(rect: SpotlightRect | null): {
  top: number;
  left: number;
  centered: boolean;
} {
  if (!rect || typeof window === 'undefined') {
    return { top: 0, left: 0, centered: true };
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cardW = Math.min(340, vw - 24);
  const cardH = 260;
  const gap = 14;

  // Prefer placing to the right of the highlighted target
  if (rect.left + rect.width + gap + cardW <= vw - 12) {
    return {
      left: rect.left + rect.width + gap,
      top: Math.min(vh - cardH - 12, Math.max(12, rect.top)),
      centered: false,
    };
  }
  // Try left of the highlighted target (great for right-side Ask AI panel & top-right button)
  if (rect.left - gap - cardW >= 12) {
    return {
      left: rect.left - gap - cardW,
      top: Math.min(vh - cardH - 12, Math.max(12, rect.top)),
      centered: false,
    };
  }
  // Try below the highlighted target (great for top filter bar)
  if (rect.top + rect.height + gap + cardH <= vh - 12) {
    return {
      left: Math.min(vw - cardW - 12, Math.max(12, rect.left)),
      top: rect.top + rect.height + gap,
      centered: false,
    };
  }
  // Try above
  if (rect.top - gap - cardH >= 12) {
    return {
      left: Math.min(vw - cardW - 12, Math.max(12, rect.left)),
      top: rect.top - gap - cardH,
      centered: false,
    };
  }
  return { top: 0, left: 0, centered: true };
}

export interface GuidedTourProps {
  isOpen: boolean;
  stepIndex: number;
  onNext: () => void;
  onBack: () => void;
  onClose: () => void;
  onSelectTab: (tab: 'areas' | 'shortlist') => void;
  onSetMapPopover?: (popover: 'layers' | 'config' | 'legend' | null) => void;
  onSetAssistantOpen?: (open: boolean) => void;
}

export function GuidedTour({
  isOpen,
  stepIndex,
  onNext,
  onBack,
  onClose,
  onSelectTab,
  onSetMapPopover,
  onSetAssistantOpen,
}: GuidedTourProps) {
  const { t } = useLanguage();
  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);

  const measureTarget = useCallback(() => {
    if (!isOpen || typeof document === 'undefined') {
      setTargetRect(null);
      return;
    }
    const el =
      document.querySelector(`[data-tour="${step.target}"]`) ??
      (step.fallbackTarget
        ? document.querySelector(`[data-tour="${step.fallbackTarget}"]`)
        : null);
    if (!el) {
      setTargetRect(null);
      return;
    }
    setTargetRect(clampRect(el.getBoundingClientRect()));
  }, [isOpen, step.target, step.fallbackTarget]);

  useEffect(() => {
    if (!isOpen) {
      setTargetRect(null);
      return;
    }

    if (step.tab) {
      onSelectTab(step.tab);
    }
    onSetMapPopover?.(step.openMapPopover ?? null);
    onSetAssistantOpen?.(Boolean(step.openAssistant));

    const el =
      document.querySelector(`[data-tour="${step.target}"]`) ??
      (step.fallbackTarget
        ? document.querySelector(`[data-tour="${step.fallbackTarget}"]`)
        : null);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    measureTarget();
    const t1 = setTimeout(measureTarget, 220);
    const t2 = setTimeout(measureTarget, 420);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, stepIndex, step.target, step.tab, step.openMapPopover, step.openAssistant, measureTarget]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  function handleNext() {
    if (isLast) {
      onClose();
      return;
    }
    onNext();
  }

  function handleBack() {
    if (stepIndex === 0) return;
    onBack();
  }

  const cardPos = computeFloatingCardPos(targetRect);
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Blurred/dimmed backdrop: 4-strip cutout around targetRect, or full backdrop if unmeasured */}
          {targetRect ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
            >
              <div
                aria-hidden="true"
                onClick={onClose}
                className="fixed z-[2100] bg-black/50 backdrop-blur-[2.5px] transition-all duration-200"
                style={{ top: 0, left: 0, right: 0, height: targetRect.top }}
              />
              <div
                aria-hidden="true"
                onClick={onClose}
                className="fixed z-[2100] bg-black/50 backdrop-blur-[2.5px] transition-all duration-200"
                style={{
                  top: targetRect.top + targetRect.height,
                  left: 0,
                  right: 0,
                  bottom: 0,
                }}
              />
              <div
                aria-hidden="true"
                onClick={onClose}
                className="fixed z-[2100] bg-black/50 backdrop-blur-[2.5px] transition-all duration-200"
                style={{
                  top: targetRect.top,
                  left: 0,
                  width: targetRect.left,
                  height: targetRect.height,
                }}
              />
              <div
                aria-hidden="true"
                onClick={onClose}
                className="fixed z-[2100] bg-black/50 backdrop-blur-[2.5px] transition-all duration-200"
                style={{
                  top: targetRect.top,
                  left: targetRect.left + targetRect.width,
                  width: Math.max(0, vw - (targetRect.left + targetRect.width)),
                  height: targetRect.height,
                }}
              />
              {/* Glowing spotlight ring */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none fixed z-[2101] rounded-xl"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  top: targetRect.top,
                  left: targetRect.left,
                  width: targetRect.width,
                  height: Math.min(targetRect.height, vh - targetRect.top),
                  boxShadow: [
                    '0 0 0 3px rgba(0, 101, 189, 0.24)',
                    '0 0 0 7px rgba(0, 101, 189, 0.36)',
                    '0 0 0 3px rgba(0, 101, 189, 0.24)',
                  ],
                }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
                transition={{
                  top: { type: 'spring', stiffness: 340, damping: 32 },
                  left: { type: 'spring', stiffness: 340, damping: 32 },
                  width: { type: 'spring', stiffness: 340, damping: 32 },
                  height: { type: 'spring', stiffness: 340, damping: 32 },
                  boxShadow: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
                  opacity: { duration: 0.2 },
                }}
                style={{
                  border: '2px solid var(--accent)',
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[2100] bg-black/50 backdrop-blur-[2.5px]"
              onClick={onClose}
            />
          )}

          {/* Smart Floating Tour Card */}
          <motion.div
            key={stepIndex}
            role="dialog"
            aria-modal="true"
            aria-labelledby="guided-tour-title"
            initial={{ opacity: 0, y: 14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: -10,
              scale: 0.95,
              transition: { duration: 0.16, ease: 'easeIn' },
            }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className={`fixed z-[2102] w-[min(340px,calc(100vw-24px))] rounded-2xl border p-4 shadow-2xl space-y-3 ${
              cardPos.centered ? 'inset-x-0 mx-auto bottom-6 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2' : ''
            }`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--accent)',
              ...(cardPos.centered ? {} : { top: cardPos.top, left: cardPos.left }),
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--accent)' }}
              >
                <Compass className="w-3.5 h-3.5" />
                {t('tour.stepOf', { current: stepIndex + 1, total: TOUR_STEPS.length })}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('tour.close')}
                className="p-1 rounded-lg cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <h2 id="guided-tour-title" className="text-sm font-bold leading-snug">
                {t(step.titleKey)}
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {t(step.bodyKey)}
              </p>
            </div>

            {/* Progress dots */}
            <div className="flex items-center gap-1.5">
              {TOUR_STEPS.map((_, idx) => (
                <span
                  key={idx}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: idx === stepIndex ? '20px' : '7px',
                    backgroundColor: idx <= stepIndex ? 'var(--accent)' : 'var(--border-subtle)',
                  }}
                />
              ))}
            </div>

            <div
              className="flex items-center justify-between pt-2 border-t"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-medium underline cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('tour.skip')}
              </button>

              <div className="flex items-center gap-2">
                {stepIndex > 0 && (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    {t('tour.back')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  {isLast ? t('tour.finish') : t('tour.next')}
                  {!isLast && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
