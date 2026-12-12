import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react';

export interface TourStep {
  title: string;
  body: string;
  tab?: 'layers' | 'areas' | 'shortlist';
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Commute Target & Office Pin',
    body: 'Start with the 30-minute slider anchored at Centralen (T-Centralen). Click "Move" anytime to pick your own Stockholm workplace or destination.',
    tab: 'layers',
  },
  {
    title: 'Red, Green & Blue Metro Lines',
    body: 'Click any Red (T13/T14), Green (T17–T19), or Blue (T10/T11) metro station on the map to see its winter-ready ride time, exits, and amenities, or jump straight to Qasa and Samtrygg listings nearby.',
    tab: 'layers',
  },
  {
    title: 'Daily Essentials & Lifestyle Layers',
    body: 'Toggle ICA, Hemköp, Coop, Gyms, and Salons on the map — plus Parks, Schools, Pharmacies, Clinics, Willys/Lidl/City Gross, Pubs & Restaurants, Cinemas, Libraries, and Malls.',
    tab: 'layers',
  },
  {
    title: 'Neighborhood Safety & Rent Guide',
    body: 'Switch to the Areas tab to browse 20+ Stockholm neighborhoods with typical monthly SEK rents, area vibes, and safety summaries backed by clickable Stockholms stad, Swedish Police, and Brå links.',
    tab: 'areas',
  },
  {
    title: 'Save, Compare & Share Your Shortlist',
    body: 'Paste listing URLs from Qasa, Blocket Bostad, or Samtrygg in the Shortlist tab. Every home is automatically scored for winter commute and nearest ICA/gym/salon, and you can compare 2–4 homes side by side or share a link.',
    tab: 'shortlist',
  },
  {
    title: 'Stockholm Rental Sites & Official Citations',
    body: 'Click "Rental Sites & Sources" in the top bar anytime for direct links to all major Swedish rental platforms (first-hand and second-hand) plus every official transit and safety source.',
  },
];

export interface GuidedTourProps {
  isOpen: boolean;
  stepIndex: number;
  onNext: () => void;
  onBack: () => void;
  onClose: () => void;
  onSelectTab: (tab: 'layers' | 'areas' | 'shortlist') => void;
}

export function GuidedTour({
  isOpen,
  stepIndex,
  onNext,
  onBack,
  onClose,
  onSelectTab,
}: GuidedTourProps) {
  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isLast = stepIndex === TOUR_STEPS.length - 1;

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
    const nextStep = TOUR_STEPS[stepIndex + 1];
    if (nextStep?.tab) onSelectTab(nextStep.tab);
    onNext();
  }

  function handleBack() {
    if (stepIndex === 0) return;
    const prevStep = TOUR_STEPS[stepIndex - 1];
    if (prevStep?.tab) onSelectTab(prevStep.tab);
    onBack();
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[2100] flex items-end sm:items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
          onClick={onClose}
        >
          <motion.div
            key={stepIndex}
            role="dialog"
            aria-modal="true"
            aria-labelledby="guided-tour-title"
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--accent)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--accent)' }}
              >
                <Compass className="w-4 h-4" />
                Step {stepIndex + 1} of {TOUR_STEPS.length}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close guided tour"
                className="p-1 rounded-lg cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <h2 id="guided-tour-title" className="text-base font-bold">{step.title}</h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {step.body}
              </p>
            </div>

            {/* Progress dots */}
            <div className="flex items-center gap-1.5">
              {TOUR_STEPS.map((_, idx) => (
                <span
                  key={idx}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: idx === stepIndex ? '22px' : '8px',
                    backgroundColor: idx <= stepIndex ? 'var(--accent)' : 'var(--border-subtle)',
                  }}
                />
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-medium underline cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                Skip
              </button>

              <div className="flex items-center gap-2">
                {stepIndex > 0 && (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  {isLast ? 'Finish' : 'Next'}
                  {!isLast && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
