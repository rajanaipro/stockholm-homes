import { fetchWeatherApi } from 'openmeteo';
import type { LiveStockholmWeather, LiveWeatherHourPoint } from '../types';
import { loadCachedWeather, saveCachedWeather } from './dataCache';

export const STOCKHOLM_WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
export const STOCKHOLM_WEATHER_PARAMS = {
  latitude: 59.3293,
  longitude: 18.0686,
  daily: [
    'sunrise',
    'sunset',
    'daylight_duration',
    'sunshine_duration',
    'uv_index_max',
    'uv_index_clear_sky_max',
    'temperature_2m_max',
    'temperature_2m_min',
  ],
  hourly: [
    'temperature_2m',
    'precipitation',
    'wind_speed_10m',
    'apparent_temperature',
    'precipitation_probability',
    'snowfall',
    'showers',
    'snow_depth',
    'visibility',
  ],
  current: [
    'temperature_2m',
    'apparent_temperature',
    'precipitation',
    'wind_speed_10m',
    'weather_code',
    'rain',
    'wind_gusts_10m',
  ],
  timezone: 'Europe/Stockholm',
};

function formatUtcClock(epochSecWithOffset: number): string {
  const d = new Date(epochSecWithOffset * 1000);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function describeWeatherCode(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snowfall';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 85 && code <= 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Cloudy';
}

export function computeWeatherAdvisory(
  tempC: number,
  windKmh: number,
  precipMm: number,
  weatherCode: number
): { advisory: string; extraWalkMinutes: number; severity: 'mild' | 'caution' | 'harsh' } {
  const isSnow = (weatherCode >= 71 && weatherCode <= 77) || weatherCode === 85 || weatherCode === 86;
  const isRain = (weatherCode >= 51 && weatherCode <= 67) || (weatherCode >= 80 && weatherCode <= 82) || precipMm >= 0.4;
  const isFreezing = tempC <= 0;
  const isWindy = windKmh >= 22;

  if (isSnow || (isFreezing && isRain)) {
    return {
      advisory: 'Snow or icy sidewalks — underground stations feel much warmer; add ~3 min to outdoor walks.',
      extraWalkMinutes: 3,
      severity: 'harsh',
    };
  }
  if (isFreezing && isWindy) {
    return {
      advisory: 'Freezing windchill — expect brisk gusts on bridges and open-air platforms; add ~2 min.',
      extraWalkMinutes: 2,
      severity: 'harsh',
    };
  }
  if (isFreezing) {
    return {
      advisory: 'Below freezing — watch for slick patches on hills and stairs; add ~1–2 min.',
      extraWalkMinutes: 1,
      severity: 'caution',
    };
  }
  if (isRain && isWindy) {
    return {
      advisory: 'Windy rain — sheltered underground stations beat open platforms today; add ~2 min.',
      extraWalkMinutes: 2,
      severity: 'caution',
    };
  }
  if (isRain || isWindy) {
    return {
      advisory: isRain ? 'Wet sidewalks — bring waterproof layers; add ~1 min.' : 'Breezy along waterfronts and bridges.',
      extraWalkMinutes: isRain ? 1 : 0,
      severity: 'caution',
    };
  }

  return {
    advisory: 'Comfortable walking weather across Stockholm today.',
    extraWalkMinutes: 0,
    severity: 'mild',
  };
}

export async function fetchStockholmWeather(
  weatherApiFn: typeof fetchWeatherApi = fetchWeatherApi
): Promise<LiveStockholmWeather | null> {
  try {
    const responses = await weatherApiFn(STOCKHOLM_WEATHER_URL, STOCKHOLM_WEATHER_PARAMS);
    const response = responses[0];
    if (!response) return await loadCachedWeather();

    const current = response.current();
    if (!current) return await loadCachedWeather();

    const utcOffsetSeconds = response.utcOffsetSeconds();
    const rawTemp = current.variables(0)?.value();
    if (typeof rawTemp !== 'number' || Number.isNaN(rawTemp)) {
      return await loadCachedWeather();
    }

    const temperatureC = Math.round(rawTemp);
    const feelsLikeC = Math.round(current.variables(1)?.value() ?? rawTemp);
    const precipitationMm = Number((current.variables(2)?.value() ?? 0).toFixed(1));
    const windKmh = Math.round(current.variables(3)?.value() ?? 0);
    const weatherCode = Math.round(current.variables(4)?.value() ?? 0);
    const rainMm = Number((current.variables(5)?.value() ?? 0).toFixed(1));
    const windGustsKmh = Math.round(current.variables(6)?.value() ?? windKmh);

    const conditionLabel = describeWeatherCode(weatherCode);
    const { advisory, extraWalkMinutes, severity } = computeWeatherAdvisory(
      temperatureC,
      windKmh,
      precipitationMm,
      weatherCode
    );

    const daily = response.daily();
    let sunrise: string | undefined;
    let sunset: string | undefined;
    let daylightHours: number | undefined;
    let sunshineHours: number | undefined;
    let uvIndexMax: number | undefined;
    let tempMaxC: number | undefined;
    let tempMinC: number | undefined;

    if (daily) {
      const sunriseVar = daily.variables(0);
      const sunsetVar = daily.variables(1);
      if (sunriseVar && sunriseVar.valuesInt64Length() > 0) {
        sunrise = formatUtcClock(Number(sunriseVar.valuesInt64(0)) + utcOffsetSeconds);
      }
      if (sunsetVar && sunsetVar.valuesInt64Length() > 0) {
        sunset = formatUtcClock(Number(sunsetVar.valuesInt64(0)) + utcOffsetSeconds);
      }
      const daylightSec = daily.variables(2)?.valuesArray()?.[0];
      if (typeof daylightSec === 'number' && !Number.isNaN(daylightSec)) {
        daylightHours = Number((daylightSec / 3600).toFixed(1));
      }
      const sunshineSec = daily.variables(3)?.valuesArray()?.[0];
      if (typeof sunshineSec === 'number' && !Number.isNaN(sunshineSec)) {
        sunshineHours = Number((sunshineSec / 3600).toFixed(1));
      }
      const uvMax = daily.variables(4)?.valuesArray()?.[0];
      if (typeof uvMax === 'number' && !Number.isNaN(uvMax)) {
        uvIndexMax = Number(uvMax.toFixed(1));
      }
      const tMax = daily.variables(6)?.valuesArray()?.[0];
      if (typeof tMax === 'number' && !Number.isNaN(tMax)) {
        tempMaxC = Math.round(tMax);
      }
      const tMin = daily.variables(7)?.valuesArray()?.[0];
      if (typeof tMin === 'number' && !Number.isNaN(tMin)) {
        tempMinC = Math.round(tMin);
      }
    }

    const hourly = response.hourly();
    let snowDepthCm: number | undefined;
    let visibilityKm: number | undefined;
    let precipProbMaxPct: number | undefined;
    let nextHours: LiveWeatherHourPoint[] | undefined;

    if (hourly) {
      const currentEpoch = Number(current.time());
      const hourlyStart = Number(hourly.time());
      const hourlyEnd = Number(hourly.timeEnd());
      const interval = hourly.interval();
      const count = interval > 0 ? Math.max(0, Math.floor((hourlyEnd - hourlyStart) / interval)) : 0;

      if (count > 0) {
        let startIdx = 0;
        for (let i = 0; i < count; i++) {
          if (hourlyStart + i * interval >= currentEpoch) {
            startIdx = i;
            break;
          }
        }
        startIdx = Math.min(Math.max(0, startIdx), count - 1);

        const temps = hourly.variables(0)?.valuesArray();
        const precips = hourly.variables(1)?.valuesArray();
        const probs = hourly.variables(4)?.valuesArray();
        const snowDepths = hourly.variables(7)?.valuesArray();
        const visibilities = hourly.variables(8)?.valuesArray();

        const rawSnowM = snowDepths?.[startIdx];
        if (typeof rawSnowM === 'number' && !Number.isNaN(rawSnowM)) {
          snowDepthCm = Number((rawSnowM * 100).toFixed(1));
        }
        const rawVisM = visibilities?.[startIdx];
        if (typeof rawVisM === 'number' && !Number.isNaN(rawVisM)) {
          visibilityKm = Number((rawVisM / 1000).toFixed(1));
        }

        if (probs && probs.length > startIdx) {
          let maxProb = 0;
          const endIdx = Math.min(probs.length, startIdx + 12);
          for (let i = startIdx; i < endIdx; i++) {
            const p = probs[i];
            if (typeof p === 'number' && !Number.isNaN(p) && p > maxProb) {
              maxProb = p;
            }
          }
          precipProbMaxPct = Math.round(maxProb);
        }

        if (temps) {
          const checkpoints: LiveWeatherHourPoint[] = [];
          for (const offset of [0, 3, 6, 9]) {
            const idx = startIdx + offset;
            if (idx >= count || idx >= temps.length) continue;
            const t = temps[idx];
            if (typeof t !== 'number' || Number.isNaN(t)) continue;
            checkpoints.push({
              timeLabel: formatUtcClock(hourlyStart + idx * interval + utcOffsetSeconds),
              tempC: Math.round(t),
              precipProbPct: Math.round(probs?.[idx] ?? 0),
              precipitationMm: Number((precips?.[idx] ?? 0).toFixed(1)),
            });
          }
          if (checkpoints.length > 0) {
            nextHours = checkpoints;
          }
        }
      }
    }

    const weather: LiveStockholmWeather = {
      temperatureC,
      feelsLikeC,
      windKmh,
      precipitationMm,
      weatherCode,
      conditionLabel,
      advisory,
      extraWalkMinutes,
      severity,
      rainMm,
      windGustsKmh,
      tempMaxC,
      tempMinC,
      sunrise,
      sunset,
      daylightHours,
      sunshineHours,
      uvIndexMax,
      precipProbMaxPct,
      snowDepthCm,
      visibilityKm,
      nextHours,
    };
    await saveCachedWeather(weather);
    return weather;
  } catch {
    return await loadCachedWeather();
  }
}
