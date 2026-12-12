import { BookOpen, Compass, Moon, Sparkles, Sun } from 'lucide-react';
import type { ThemeMode } from '../types';

export interface TopBarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onStartTour: () => void;
  onOpenResources: () => void;
  onToggleAssistant: () => void;
  assistantOpen: boolean;
  llmEnabled: boolean;
  shortlistCount: number;
}

export function TopBar({
  theme,
  onToggleTheme,
  onStartTour,
  onOpenResources,
  onToggleAssistant,
  assistantOpen,
  llmEnabled,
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
        <img
          src="./favicon.svg"
          alt="Stockholm Explorer logo"
          className="w-8 h-8 rounded-lg shrink-0 shadow-xs"
        />
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
            Stockholm Explorer
          </h1>
          <p className="text-[11px] truncate hidden sm:block" style={{ color: 'var(--text-muted)' }}>
            Stockholm explorer for residents, expats and visitors.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleAssistant}
          aria-pressed={assistantOpen}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 min-h-[38px] text-xs font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: assistantOpen ? 'var(--accent)' : 'var(--bg-muted)',
            borderColor: assistantOpen ? 'var(--accent)' : 'var(--border-subtle)',
            color: assistantOpen ? '#ffffff' : 'var(--text-primary)',
          }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Ask AI</span>
          {llmEnabled && (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: assistantOpen ? '#ffffff' : 'var(--sl-green)' }}
              title="Local AI Enabled"
            />
          )}
        </button>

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
