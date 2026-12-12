import { BookOpen, Compass, Moon, Sun, Train } from 'lucide-react';
import type { ThemeMode } from '../types';

export interface TopBarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onStartTour: () => void;
  onOpenResources: () => void;
  shortlistCount: number;
}

export function TopBar({
  theme,
  onToggleTheme,
  onStartTour,
  onOpenResources,
  shortlistCount,
}: TopBarProps) {
  return (
    <header
      className="h-14 shrink-0 border-b px-4 flex items-center justify-between gap-3 z-20"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Train className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
            Stockholm Homes Explorer
          </h1>
          <p className="text-[11px] truncate hidden sm:block" style={{ color: 'var(--text-muted)' }}>
            Red &amp; Green Metro • 30-Min Commute • Safety &amp; Daily Essentials
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onStartTour}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
            color: 'var(--accent)',
          }}
        >
          <Compass className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Guided Tour</span>
          <span className="sm:hidden">Tour</span>
        </button>

        <button
          type="button"
          onClick={onOpenResources}
          data-tour="resources-btn"
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Rental Sites &amp; Sources</span>
          <span className="md:hidden">Rental Sites</span>
        </button>

        <span
          className="hidden lg:inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums"
          style={{
            backgroundColor: 'var(--bg-muted)',
            color: 'var(--text-secondary)',
          }}
        >
          {shortlistCount} saved
        </span>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          title={theme === 'light' ? 'Switch to Archipelago Night' : 'Switch to Nordic Daylight'}
          className="p-2 rounded-lg border transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
