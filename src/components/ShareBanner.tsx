import { AnimatePresence, motion } from 'framer-motion';
import { Share2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { SharePayload } from '../types';

export interface ShareBannerProps {
  payload: SharePayload | null;
  onMerge: () => void;
  onReplace: () => void;
  onDismiss: () => void;
}

export function ShareBanner({ payload, onMerge, onReplace, onDismiss }: ShareBannerProps) {
  const { t } = useLanguage();
  return (
    <AnimatePresence>
      {payload && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs z-20"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="flex items-center gap-2 font-medium">
            <Share2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>
              {t('share.bannerReady', {
                count: payload.homes.length,
                homeWord:
                  payload.homes.length === 1 ? t('share.homeSingular') : t('share.homePlural'),
                limitPart: payload.maxCommuteMinutes
                  ? t('share.limitPart', { min: payload.maxCommuteMinutes })
                  : '',
              })}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMerge}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {t('share.mergeBtn')}
            </button>
            <button
              type="button"
              onClick={onReplace}
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {t('share.replaceBtn')}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label={t('share.dismissAria')}
              className="p-1 rounded cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
