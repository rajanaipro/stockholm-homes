import { AnimatePresence, motion } from 'framer-motion';
import { Share2, X } from 'lucide-react';
import type { SharePayload } from '../types';

export interface ShareBannerProps {
  payload: SharePayload | null;
  onMerge: () => void;
  onReplace: () => void;
  onDismiss: () => void;
}

export function ShareBanner({ payload, onMerge, onReplace, onDismiss }: ShareBannerProps) {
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
              Shared shortlist ready ({payload.homes.length}{' '}
              {payload.homes.length === 1 ? 'home' : 'homes'}
              {payload.maxCommuteMinutes ? `, ${payload.maxCommuteMinutes} min limit` : ''}).
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMerge}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Merge into my list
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
              Replace my list
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss shared shortlist"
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
