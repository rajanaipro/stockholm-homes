import { motion } from 'framer-motion';
import { BookOpen, Compass, Moon, Sparkles, Sun } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { WeatherPill } from './WeatherPill';
import type { LiveStockholmWeather, ThemeMode } from '../types';

export interface TopBarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onStartTour: () => void;
  onOpenResources: () => void;
  onToggleAssistant: () => void;
  assistantOpen: boolean;
  resourcesOpen?: boolean;
  tourOpen?: boolean;
  llmEnabled: boolean;
  liveWeather?: LiveStockholmWeather | null;
  onRefreshWeather?: () => void;
  isRefreshingWeather?: boolean;
}

const TOP_BTN_SPRING = { type: 'spring' as const, stiffness: 460, damping: 28 };
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1';

export function TopBar({
  theme,
  onToggleTheme,
  onStartTour,
  onOpenResources,
  onToggleAssistant,
  assistantOpen,
  resourcesOpen = false,
  tourOpen = false,
  llmEnabled,
  liveWeather = null,
  onRefreshWeather,
  isRefreshingWeather = false,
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
        {/* 1. Ask AI (Primary Action) */}
        <motion.button
          type="button"
          onClick={onToggleAssistant}
          aria-pressed={assistantOpen}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          transition={TOP_BTN_SPRING}
          className={`h-9 inline-flex items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${FOCUS_RING}`}
          style={{
            backgroundColor: assistantOpen ? 'var(--accent)' : 'var(--accent-soft)',
            borderColor: 'var(--accent)',
            color: assistantOpen ? '#ffffff' : 'var(--accent)',
          }}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>{t('topbar.askAi')}</span>
          {llmEnabled && (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: assistantOpen ? '#ffffff' : 'var(--sl-green)' }}
              title={t('topbar.localAiEnabled')}
            />
          )}
        </motion.button>

        {/* 2. Rental Sites & Sources (Secondary Action) */}
        <motion.button
          type="button"
          onClick={onOpenResources}
          aria-pressed={resourcesOpen}
          data-tour="resources-btn"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          transition={TOP_BTN_SPRING}
          className={`h-9 inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer hover:border-[var(--accent)] ${FOCUS_RING}`}
          style={{
            backgroundColor: resourcesOpen ? 'var(--accent)' : 'var(--bg-muted)',
            borderColor: resourcesOpen ? 'var(--accent)' : 'var(--border-subtle)',
            color: resourcesOpen ? '#ffffff' : 'var(--text-primary)',
          }}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden md:inline">{t('topbar.resourcesFull')}</span>
          <span className="md:hidden">{t('topbar.resourcesShort')}</span>
        </motion.button>

        {/* 3. Guided Tour (Secondary Action) */}
        <motion.button
          type="button"
          onClick={onStartTour}
          aria-pressed={tourOpen}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          transition={TOP_BTN_SPRING}
          className={`h-9 inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer hover:border-[var(--accent)] ${FOCUS_RING}`}
          style={{
            backgroundColor: tourOpen ? 'var(--accent)' : 'var(--bg-muted)',
            borderColor: tourOpen ? 'var(--accent)' : 'var(--border-subtle)',
            color: tourOpen ? '#ffffff' : 'var(--text-primary)',
          }}
        >
          <Compass className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{t('topbar.guidedTour')}</span>
          <span className="sm:hidden">{t('topbar.tourShort')}</span>
        </motion.button>

        {/* 4. Language Segmented Switch (EN | SV) */}
        <div
          role="group"
          aria-label={t('topbar.languageToggle')}
          className="h-9 inline-flex items-center rounded-lg border p-0.5 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => setLang('en')}
            aria-pressed={lang === 'en'}
            className={`h-full px-2 rounded-md transition-all cursor-pointer ${
              lang === 'en' ? 'shadow-xs' : 'hover:text-[var(--text-primary)]'
            } ${FOCUS_RING}`}
            style={{
              backgroundColor: lang === 'en' ? 'var(--bg-surface)' : 'transparent',
              color: lang === 'en' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang('sv')}
            aria-pressed={lang === 'sv'}
            className={`h-full px-2 rounded-md transition-all cursor-pointer ${
              lang === 'sv' ? 'shadow-xs' : 'hover:text-[var(--text-primary)]'
            } ${FOCUS_RING}`}
            style={{
              backgroundColor: lang === 'sv' ? 'var(--bg-surface)' : 'transparent',
              color: lang === 'sv' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            SV
          </button>
        </div>

        {/* 5. Theme Toggle */}
        <motion.button
          type="button"
          onClick={onToggleTheme}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          transition={TOP_BTN_SPRING}
          aria-label={theme === 'light' ? t('topbar.switchToDark') : t('topbar.switchToLight')}
          title={theme === 'light' ? t('topbar.switchToDarkTitle') : t('topbar.switchToLightTitle')}
          className={`h-9 w-9 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer hover:border-[var(--accent)] ${FOCUS_RING}`}
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </motion.button>

        {/* 6. Live Weather (Far-Right Status Readout) */}
        <WeatherPill
          liveWeather={liveWeather}
          onRefresh={onRefreshWeather}
          isRefreshing={isRefreshingWeather}
        />
      </div>
    </header>
  );
}
