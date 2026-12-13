import { motion } from 'framer-motion';
import { BookOpen, Compass, Moon, Sparkles, Sun } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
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
  const { lang, setLang, t } = useLanguage();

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
            {t('topbar.title')}
          </h1>
          <p className="text-[11px] truncate hidden sm:block" style={{ color: 'var(--text-muted)' }}>
            {t('topbar.subtitle')}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <motion.button
          type="button"
          onClick={onToggleAssistant}
          aria-pressed={assistantOpen}
          whileHover={{ y: -1, scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 460, damping: 26 }}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 min-h-[38px] text-xs font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: assistantOpen ? 'var(--accent)' : 'var(--bg-muted)',
            borderColor: assistantOpen ? 'var(--accent)' : 'var(--border-subtle)',
            color: assistantOpen ? '#ffffff' : 'var(--text-primary)',
          }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{t('topbar.askAi')}</span>
          {llmEnabled && (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: assistantOpen ? '#ffffff' : 'var(--sl-green)' }}
              title={t('topbar.localAiEnabled')}
            />
          )}
        </motion.button>

        <motion.button
          type="button"
          onClick={onStartTour}
          whileHover={{ y: -1, scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 460, damping: 26 }}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
            color: 'var(--accent)',
          }}
        >
          <Compass className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('topbar.guidedTour')}</span>
          <span className="sm:hidden">{t('topbar.tourShort')}</span>
        </motion.button>

        <motion.button
          type="button"
          onClick={onOpenResources}
          data-tour="resources-btn"
          whileHover={{ y: -1, scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 460, damping: 26 }}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{t('topbar.resourcesFull')}</span>
          <span className="md:hidden">{t('topbar.resourcesShort')}</span>
        </motion.button>

        <span
          className="hidden lg:inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums"
          style={{
            backgroundColor: 'var(--bg-muted)',
            color: 'var(--text-secondary)',
          }}
        >
          {t('topbar.savedCount', { count: shortlistCount })}
        </span>

        <div
          role="group"
          aria-label={t('topbar.languageToggle')}
          className="inline-flex items-center rounded-lg border p-0.5 text-[11px] font-bold"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => setLang('en')}
            aria-pressed={lang === 'en'}
            className="px-1.5 py-1 rounded-md transition-colors cursor-pointer"
            style={{
              backgroundColor: lang === 'en' ? 'var(--accent)' : 'transparent',
              color: lang === 'en' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang('sv')}
            aria-pressed={lang === 'sv'}
            className="px-1.5 py-1 rounded-md transition-colors cursor-pointer"
            style={{
              backgroundColor: lang === 'sv' ? 'var(--accent)' : 'transparent',
              color: lang === 'sv' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            SV
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? t('topbar.switchToDark') : t('topbar.switchToLight')}
          title={theme === 'light' ? t('topbar.switchToDarkTitle') : t('topbar.switchToLightTitle')}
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
