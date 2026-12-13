import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Home, ShieldCheck, X } from 'lucide-react';
import { OFFICIAL_CITATIONS, RENTAL_SITES } from '../data/resources';
import { useLanguage } from '../i18n/LanguageContext';

export interface ResourcesModalProps {
  isOpen: boolean;
  onClose: () => void;
  width?: number;
}

export function ResourcesModal({
  isOpen,
  onClose,
  width = 380,
}: ResourcesModalProps) {
  const { lang, svContent, t } = useLanguage();
  const rentalSites = lang === 'sv' && svContent ? svContent.rentalSites : RENTAL_SITES;
  const officialCitations =
    lang === 'sv' && svContent ? svContent.officialCitations : OFFICIAL_CITATIONS;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0 z-[1290] bg-black/35 backdrop-blur-[2px] lg:hidden"
            aria-hidden="true"
          />
          <motion.aside
            role="complementary"
            aria-labelledby="resources-panel-title"
            initial={{ opacity: 0, x: 56, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{
              opacity: 0,
              x: 48,
              scale: 0.985,
              transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
            }}
            transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.85 }}
            style={{
              width: `min(92vw, ${width}px)`,
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              transformOrigin: 'right center',
            }}
            className="absolute inset-y-0 right-0 z-[1300] lg:static lg:inset-auto lg:h-full lg:shrink-0 border-l flex flex-col overflow-hidden shadow-xl lg:shadow-none"
          >
          <div
            className="p-3.5 border-b space-y-2 shrink-0"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 id="resources-panel-title" className="text-sm font-bold leading-snug">
                  {t('resources.title')}
                </h2>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {t('resources.subtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg border cursor-pointer shrink-0"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                aria-label={t('resources.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.05 }}
            className="flex-1 overflow-y-auto p-3.5 space-y-5"
          >
            <section className="space-y-2.5">
              <h3
                className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                style={{ color: 'var(--accent)' }}
              >
                <Home className="w-4 h-4" />
                {t('resources.rentalsHeading')}
              </h3>
              <div className="space-y-2">
                {rentalSites.map((site) => (
                  <a
                    key={site.url}
                    href={site.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border p-3 block transition-colors hover:border-[var(--accent)]"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-xs sm:text-sm flex items-center gap-1.5">
                        {site.name}
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        {site.tag}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {site.description}
                    </p>
                  </a>
                ))}
              </div>
            </section>

            <section className="space-y-2.5">
              <h3
                className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                style={{ color: 'var(--sl-green)' }}
              >
                <ShieldCheck className="w-4 h-4" />
                {t('resources.sourcesHeading')}
              </h3>
              <div className="space-y-2">
                {officialCitations.map((cite) => (
                  <a
                    key={cite.url}
                    href={cite.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border p-3 flex items-start justify-between gap-2.5 transition-colors hover:border-[var(--accent)]"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div className="font-semibold text-xs flex items-center gap-1.5">
                        {cite.name}
                        <ExternalLink className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                      </div>
                      <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {cite.description}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {cite.tag}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          </motion.div>
        </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
