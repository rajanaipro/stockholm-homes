import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronUp, CloudSnow, RefreshCw, Sun, Wind } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  computeWeatherAdvisory,
  describeWeatherCode,
  describeWeatherShort,
  formatWindDirection,
  getWeatherSeasonPalette,
} from '../lib/weather';
import type { LiveStockholmWeather } from '../types';

export interface WeatherPillProps {
  liveWeather?: LiveStockholmWeather | null;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function WeatherPill({
  liveWeather = null,
  onRefresh,
  isRefreshing = false,
}: WeatherPillProps) {
  const { lang, t } = useLanguage();
  const [weatherExpanded, setWeatherExpanded] = useState(false);
  const [weatherMenuPos, setWeatherMenuPos] = useState<{ top: number; left: number }>({
    top: 56,
    left: 600,
  });
  const weatherBtnRef = useRef<HTMLButtonElement | null>(null);
  const weatherPopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!weatherExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWeatherExpanded(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        weatherPopoverRef.current &&
        !weatherPopoverRef.current.contains(target) &&
        weatherBtnRef.current &&
        !weatherBtnRef.current.contains(target)
      ) {
        setWeatherExpanded(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [weatherExpanded]);

  if (!liveWeather) return null;

  const seasonPalette = getWeatherSeasonPalette(liveWeather.temperatureC);

  function toggleWeatherPopover() {
    const next = !weatherExpanded;
    if (next && weatherBtnRef.current) {
      const rect = weatherBtnRef.current.getBoundingClientRect();
      setWeatherMenuPos({
        top: Math.round(rect.bottom + 6),
        left: Math.min(window.innerWidth - 332, Math.max(12, Math.round(rect.right - 320))),
      });
    }
    setWeatherExpanded(next);
  }

  return (
    <div data-tour="weather-pill" className="shrink-0">
      <motion.button
        ref={weatherBtnRef}
        type="button"
        aria-expanded={weatherExpanded}
        onClick={toggleWeatherPopover}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 460, damping: 28 }}
        title={t('weather.summaryLine', {
          temp: liveWeather.temperatureC,
          feels: liveWeather.feelsLikeC,
          cond: describeWeatherCode(liveWeather.weatherCode, lang),
        })}
        className={`h-9 inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 ${
          weatherExpanded ? 'shadow-sm' : ''
        }`}
        style={{
          backgroundColor: seasonPalette.bg,
          borderColor: weatherExpanded ? seasonPalette.iconColor : seasonPalette.border,
          color: 'var(--text-primary)',
        }}
      >
        {liveWeather.severity === 'mild' ? (
          <Sun className="w-3.5 h-3.5 shrink-0" style={{ color: seasonPalette.iconColor }} />
        ) : (
          <CloudSnow className="w-3.5 h-3.5 shrink-0" style={{ color: seasonPalette.iconColor }} />
        )}
        <span className="tabular-nums">{liveWeather.temperatureC}°</span>
        {liveWeather.tempMinC !== undefined && liveWeather.tempMaxC !== undefined && (
          <span className="hidden sm:inline tabular-nums opacity-75">
            ({liveWeather.tempMinC}°/{liveWeather.tempMaxC}°)
          </span>
        )}
        <span className="hidden md:inline">
          · {describeWeatherShort(liveWeather.weatherCode, liveWeather.windKmh, lang)}
        </span>
        {weatherExpanded ? (
          <ChevronUp className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
        )}
      </motion.button>

      {weatherExpanded &&
        createPortal(
          <div
            ref={weatherPopoverRef}
            role="dialog"
            aria-label="Stockholm weather details"
            className="fixed z-[2500] w-80 rounded-xl border p-3 shadow-xl space-y-2 whitespace-normal text-[10px] leading-snug"
            style={{
              top: `${weatherMenuPos.top}px`,
              left: `${weatherMenuPos.left}px`,
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <div
              className="flex items-center justify-between gap-2 pb-1.5 border-b font-semibold"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <span>
                {t('weather.summaryLine', {
                  temp: liveWeather.temperatureC,
                  feels: liveWeather.feelsLikeC,
                  cond: describeWeatherCode(liveWeather.weatherCode, lang),
                })}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="inline-flex items-center gap-0.5 tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Wind className="w-3 h-3" />
                  {liveWeather.windKmh} km/h
                  {liveWeather.windDirectionDeg !== undefined
                    ? ` ${formatWindDirection(liveWeather.windDirectionDeg, lang)}`
                    : ''}
                </span>
                {onRefresh && (
                  <button
                    type="button"
                    onClick={onRefresh}
                    disabled={isRefreshing}
                    title={isRefreshing ? t('weather.refreshing') : t('weather.refreshBtn')}
                    aria-label={isRefreshing ? t('weather.refreshing') : t('weather.refreshBtn')}
                    className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <RefreshCw className={`w-2.5 h-2.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>{isRefreshing ? t('weather.refreshing') : t('weather.refreshBtn')}</span>
                  </button>
                )}
              </div>
            </div>
            <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
              {
                computeWeatherAdvisory(
                  liveWeather.temperatureC,
                  liveWeather.windKmh,
                  liveWeather.precipitationMm,
                  liveWeather.weatherCode,
                  lang
                ).advisory
              }
            </div>
            <div
              className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {liveWeather.tempMaxC !== undefined && liveWeather.tempMinC !== undefined && (
                <span>
                  {t('weather.hiLoLabel')}{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {liveWeather.tempMaxC}° / {liveWeather.tempMinC}°
                  </strong>
                </span>
              )}
              {liveWeather.windGustsKmh !== undefined && (
                <span>
                  {t('weather.gustsLabel')}{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {liveWeather.windGustsKmh} km/h
                  </strong>
                </span>
              )}
              {liveWeather.sunrise && liveWeather.sunset && (
                <span>
                  {t('weather.daylightLabel')}{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {liveWeather.sunrise}–{liveWeather.sunset}
                  </strong>
                  {liveWeather.daylightHours !== undefined
                    ? ` (${liveWeather.daylightHours}h)`
                    : ''}
                </span>
              )}
              {liveWeather.sunshineHours !== undefined && liveWeather.uvIndexMax !== undefined && (
                <span>
                  {t('weather.sunUvLabel')}{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {liveWeather.sunshineHours}h · UV {liveWeather.uvIndexMax}
                  </strong>
                </span>
              )}
              <span>
                {t('weather.rainSnowLabel')}{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {liveWeather.rainMm ?? liveWeather.precipitationMm} mm
                </strong>
                {liveWeather.snowDepthCm && liveWeather.snowDepthCm > 0
                  ? t('weather.snowSuffix', { cm: liveWeather.snowDepthCm })
                  : ''}
                {liveWeather.precipProbMaxPct !== undefined
                  ? ` · ${liveWeather.precipProbMaxPct}%`
                  : ''}
              </span>
              {liveWeather.visibilityKm !== undefined && (
                <span>
                  {t('weather.visibilityLabel')}{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {liveWeather.visibilityKm} km
                  </strong>
                </span>
              )}
              {liveWeather.humidityPct !== undefined && (
                <span>
                  {t('weather.humidityLabel')}{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {liveWeather.humidityPct}%
                  </strong>
                </span>
              )}
              {liveWeather.cloudCoverPct !== undefined && (
                <span>
                  {t('weather.cloudCoverLabel')}{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {liveWeather.cloudCoverPct}%
                  </strong>
                </span>
              )}
              {liveWeather.pressureHpa !== undefined && (
                <span>
                  {t('weather.pressureLabel')}{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {liveWeather.pressureHpa} hPa
                  </strong>
                </span>
              )}
              {liveWeather.windDirectionDeg !== undefined && (
                <span>
                  {t('weather.windDirLabel')}{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {formatWindDirection(liveWeather.windDirectionDeg, lang)} ({liveWeather.windDirectionDeg}°)
                  </strong>
                </span>
              )}
            </div>
            {liveWeather.nextHours && liveWeather.nextHours.length > 0 && (
              <div className="grid grid-cols-4 gap-1 pt-1">
                {liveWeather.nextHours.map((pt) => (
                  <div
                    key={pt.timeLabel}
                    className="rounded-md border px-1.5 py-0.5 text-center tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="text-[9px]" style={{ color: 'var(--text-muted)' }}>
                      {pt.timeLabel}
                    </div>
                    <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {pt.tempC}°
                    </div>
                    <div className="text-[9px]" style={{ color: 'var(--text-muted)' }}>
                      {pt.precipProbPct}%
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div
              className="flex items-center justify-between gap-2 pt-0.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>
                {t('weather.precipSummary', { mm: liveWeather.precipitationMm })}
                {liveWeather.extraWalkMinutes > 0
                  ? t('weather.extraOutdoorWalk', { min: liveWeather.extraWalkMinutes })
                  : ''}
                {liveWeather.updatedAt
                  ? ` · ${t('weather.updatedLabel', {
                      time: new Date(liveWeather.updatedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      }),
                    })}`
                  : ''}
              </span>
              <a
                href="https://open-meteo.com/en/docs#latitude=59.3293&longitude=18.0686&current=temperature_2m,apparent_temperature,precipitation,wind_speed_10m,weather_code&hourly=temperature_2m,precipitation,wind_speed_10m&timezone=Europe%2FStockholm"
                target="_blank"
                rel="noreferrer"
                className="underline"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('weather.sourceLink')}
              </a>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
