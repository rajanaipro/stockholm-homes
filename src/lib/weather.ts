import { fetchWeatherApi } from 'openmeteo';
import type {
  CommuteLeg,
  Language,
  LiveStockholmWeather,
  LiveWeatherHourPoint,
  TransitModeId,
} from '../types';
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
    'relative_humidity_2m',
    'cloud_cover',
    'surface_pressure',
    'wind_direction_10m',
  ],
  timezone: 'Europe/Stockholm',
};

function formatUtcClock(epochSecWithOffset: number): string {
  const d = new Date(epochSecWithOffset * 1000);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function describeWeatherCode(code: number, lang: Language = 'en'): string {
  if (lang === 'sv') {
    if (code === 0) return 'Klart';
    if (code <= 3) return 'Halvklart';
    if (code === 45 || code === 48) return 'Dimma';
    if (code >= 51 && code <= 57) return 'Duggregn';
    if (code >= 61 && code <= 67) return 'Regn';
    if (code >= 71 && code <= 77) return 'Snöfall';
    if (code >= 80 && code <= 82) return 'Regnskurar';
    if (code >= 85 && code <= 86) return 'Snöbyar';
    if (code >= 95) return 'Åskväder';
    return 'Molnigt';
  }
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
  weatherCode: number,
  lang: Language = 'en'
): { advisory: string; extraWalkMinutes: number; severity: 'mild' | 'caution' | 'harsh' } {
  const isSnow = (weatherCode >= 71 && weatherCode <= 77) || weatherCode === 85 || weatherCode === 86;
  const isRain = (weatherCode >= 51 && weatherCode <= 67) || (weatherCode >= 80 && weatherCode <= 82) || precipMm >= 0.4;
  const isFreezing = tempC <= 0;
  const isWindy = windKmh >= 22;

  if (isSnow || (isFreezing && isRain)) {
    return {
      advisory:
        lang === 'sv'
          ? 'Snö eller halka — underjordiska stationer känns varmare; lägg till ~6 min på gångväg.'
          : 'Snow or icy sidewalks — underground stations feel much warmer; add ~6 min to outdoor walks.',
      extraWalkMinutes: 6,
      severity: 'harsh',
    };
  }
  if (isFreezing && isWindy) {
    return {
      advisory:
        lang === 'sv'
          ? 'Kylig vind — räkna med friska byar på broar och uteperronger; lägg till ~4 min.'
          : 'Freezing windchill — expect brisk gusts on bridges and open-air platforms; add ~4 min.',
      extraWalkMinutes: 4,
      severity: 'harsh',
    };
  }
  if (isFreezing) {
    return {
      advisory:
        lang === 'sv'
          ? 'Minusgrader — se upp för halka i backar och trappor; lägg till ~2 min.'
          : 'Below freezing — watch for slick patches on hills and stairs; add ~2 min.',
      extraWalkMinutes: 2,
      severity: 'caution',
    };
  }
  if (isRain && isWindy) {
    return {
      advisory:
        lang === 'sv'
          ? 'Blåsigt regn — underjordiska stationer slår uteperronger idag; lägg till ~4 min.'
          : 'Windy rain — sheltered underground stations beat open platforms today; add ~4 min.',
      extraWalkMinutes: 4,
      severity: 'caution',
    };
  }
  if (isRain || isWindy) {
    return {
      advisory: isRain
        ? lang === 'sv'
          ? 'Blöta trottoarer — ta regnskydd; lägg till ~2 min.'
          : 'Wet sidewalks — bring waterproof layers; add ~2 min.'
        : lang === 'sv'
          ? 'Blåsigt längs kajer och broar.'
          : 'Breezy along waterfronts and bridges.',
      extraWalkMinutes: isRain ? 2 : 0,
      severity: 'caution',
    };
  }

  return {
    advisory:
      lang === 'sv'
        ? 'Behagligt gångväder i Stockholm idag.'
        : 'Comfortable walking weather across Stockholm today.',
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
    const rawHumidity = current.variables(7)?.value();
    const humidityPct =
      typeof rawHumidity === 'number' && !Number.isNaN(rawHumidity)
        ? Math.round(rawHumidity)
        : undefined;
    const rawCloudCover = current.variables(8)?.value();
    const cloudCoverPct =
      typeof rawCloudCover === 'number' && !Number.isNaN(rawCloudCover)
        ? Math.round(rawCloudCover)
        : undefined;
    const rawPressure = current.variables(9)?.value();
    const pressureHpa =
      typeof rawPressure === 'number' && !Number.isNaN(rawPressure)
        ? Math.round(rawPressure)
        : undefined;
    const rawWindDir = current.variables(10)?.value();
    const windDirectionDeg =
      typeof rawWindDir === 'number' && !Number.isNaN(rawWindDir)
        ? Math.round(rawWindDir)
        : undefined;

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
      humidityPct,
      cloudCoverPct,
      pressureHpa,
      windDirectionDeg,
      updatedAt: new Date().toISOString(),
      nextHours,
    };
    await saveCachedWeather(weather);
    return weather;
  } catch {
    return await loadCachedWeather();
  }
}

export interface CommuteWeatherDelay {
  walkExtra: number;
  transitExtra: number;
  transferExtra: number;
  totalExtra: number;
  affectedMode?: TransitModeId;
}

const MODE_WEATHER_DELAYS: Record<'severe' | 'moderate' | 'light', Record<TransitModeId, number>> = {
  severe: {
    bus: 10,
    pendeltag: 8,
    roslagsbanan: 6,
    tram: 6,
    red_metro: 3,
    green_metro: 3,
    blue_metro: 3,
  },
  moderate: {
    bus: 5,
    pendeltag: 4,
    roslagsbanan: 3,
    tram: 3,
    red_metro: 2,
    green_metro: 2,
    blue_metro: 2,
  },
  light: {
    bus: 2,
    pendeltag: 2,
    roslagsbanan: 1,
    tram: 1,
    red_metro: 0,
    green_metro: 0,
    blue_metro: 0,
  },
};

export function computeCommuteWeatherDelay(
  legs: CommuteLeg[],
  weather: LiveStockholmWeather | null,
  stationShelter?: 'Underground' | 'Open-Air' | 'Mixed'
): CommuteWeatherDelay {
  if (!weather || weather.extraWalkMinutes <= 0) {
    return { walkExtra: 0, transitExtra: 0, transferExtra: 0, totalExtra: 0 };
  }

  const tier: 'severe' | 'moderate' | 'light' =
    weather.extraWalkMinutes >= 6
      ? 'severe'
      : weather.extraWalkMinutes >= 4
        ? 'moderate'
        : 'light';

  const walkExtra = weather.extraWalkMinutes;
  const perTransferWait = tier === 'severe' ? 3 : tier === 'moderate' ? 2 : 1;
  const transferCount = legs.filter((l) => l.kind === 'transfer').length;
  const transferExtra = transferCount * perTransferWait;

  let transitExtra = 0;
  let affectedMode: TransitModeId | undefined;
  for (const leg of legs) {
    if (leg.kind !== 'ride' || !leg.mode) continue;
    const isMetro =
      leg.mode === 'red_metro' || leg.mode === 'green_metro' || leg.mode === 'blue_metro';
    const delay =
      isMetro && stationShelter === 'Underground' ? 0 : MODE_WEATHER_DELAYS[tier][leg.mode];
    if (delay > transitExtra) {
      transitExtra = delay;
      affectedMode = leg.mode;
    }
  }

  return {
    walkExtra,
    transitExtra,
    transferExtra,
    totalExtra: walkExtra + transitExtra + transferExtra,
    affectedMode,
  };
}

export type DrivingWeatherReason = 'mild' | 'snow_ice' | 'wind_wet' | 'wet_cold';

export interface DrivingWeatherDelay {
  extraMinutes: number;
  reason: DrivingWeatherReason;
}

export function computeDrivingWeatherDelay(
  baseDriveMinutes: number,
  weather: LiveStockholmWeather | null
): DrivingWeatherDelay {
  if (!weather || weather.extraWalkMinutes <= 0) {
    return { extraMinutes: 0, reason: 'mild' };
  }
  if (weather.extraWalkMinutes >= 6) {
    return {
      extraMinutes: Math.max(6, Math.round(baseDriveMinutes * 0.35)),
      reason: 'snow_ice',
    };
  }
  if (weather.extraWalkMinutes >= 4) {
    return {
      extraMinutes: Math.max(4, Math.round(baseDriveMinutes * 0.2)),
      reason: 'wind_wet',
    };
  }
  return {
    extraMinutes: Math.max(2, Math.round(baseDriveMinutes * 0.1)),
    reason: 'wet_cold',
  };
}

export type WeatherSeason = 'winter' | 'autumn' | 'spring' | 'summer';

export interface WeatherSeasonPalette {
  season: WeatherSeason;
  bg: string;
  border: string;
  iconColor: string;
}

export function getWeatherSeasonPalette(tempC: number): WeatherSeasonPalette {
  if (tempC <= 2) {
    return {
      season: 'winter',
      bg: 'rgba(56, 189, 248, 0.16)',
      border: 'rgba(56, 189, 248, 0.55)',
      iconColor: '#0ea5e9',
    };
  }
  if (tempC <= 10) {
    return {
      season: 'autumn',
      bg: 'rgba(245, 158, 11, 0.16)',
      border: 'rgba(245, 158, 11, 0.55)',
      iconColor: '#d97706',
    };
  }
  if (tempC <= 18) {
    return {
      season: 'spring',
      bg: 'rgba(34, 197, 94, 0.16)',
      border: 'rgba(34, 197, 94, 0.55)',
      iconColor: '#16a34a',
    };
  }
  return {
    season: 'summer',
    bg: 'rgba(249, 115, 22, 0.18)',
    border: 'rgba(249, 115, 22, 0.6)',
    iconColor: '#ea580c',
  };
}

export function describeWeatherShort(
  code: number,
  windKmh: number,
  lang: Language = 'en'
): string {
  const isSv = lang === 'sv';
  if (code >= 95) return isSv ? 'Åska' : 'Storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return isSv ? 'Snö' : 'Snow';
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return isSv ? 'Regn' : 'Rain';
  }
  if (code >= 51 && code <= 57) return isSv ? 'Duggregn' : 'Drizzle';
  if (code === 45 || code === 48) return isSv ? 'Dimma' : 'Fog';
  if (windKmh >= 30) return isSv ? 'Blåsigt' : 'Windy';
  if (code === 0) return isSv ? 'Klart' : 'Clear';
  return isSv ? 'Molnigt' : 'Cloudy';
}

export function formatWindDirection(deg: number, lang: Language = 'en'): string {
  const dirsEn = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const dirsSv = ['N', 'NO', 'O', 'SO', 'S', 'SV', 'V', 'NV'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return lang === 'sv' ? dirsSv[idx] : dirsEn[idx];
}

export interface SeasonalCommuteTipOptions {
  winterTip: string;
  stationShelter: string;
  stationName: string;
  liveWeather: LiveStockholmWeather | null;
  lang?: Language;
}

/**
 * Returns the suburb's custom winter tip in winter (or when live weather is unavailable),
 * and a dynamic shelter- and weather-aware tip for autumn, spring, and summer.
 */
export function getSeasonalCommuteTip({
  winterTip,
  stationShelter,
  stationName,
  liveWeather,
  lang = 'en',
}: SeasonalCommuteTipOptions): string {
  if (!liveWeather) return winterTip;
  const { season } = getWeatherSeasonPalette(liveWeather.temperatureC);
  if (season === 'winter') return winterTip;

  const isSv = lang === 'sv';
  const shelterLower = stationShelter.toLowerCase();
  const shelterKind: 'underground' | 'outdoor' | 'mixed' =
    shelterLower.includes('underground') || shelterLower.includes('underjord')
      ? 'underground'
      : shelterLower.includes('outdoor') || shelterLower.includes('utomhus')
        ? 'outdoor'
        : 'mixed';

  const isWet =
    liveWeather.precipitationMm >= 0.5 ||
    (liveWeather.weatherCode >= 51 && liveWeather.weatherCode <= 86);
  const isWindy = liveWeather.windKmh >= 28;

  if (season === 'autumn') {
    if (shelterKind === 'underground') {
      return isSv
        ? isWet || isWindy
          ? `Underjordisk perrong vid ${stationName} skyddar mot höstregn och blåst; ta regnkläder till promenaden.`
          : `Behaglig höstpromenad till ${stationName}; underjordiska perronger håller dig torr vid omslag.`
        : isWet || isWindy
          ? `Underground platforms at ${stationName} stay dry in autumn rain and wind; pack a waterproof layer for the walk.`
          : `Crisp autumn walk to ${stationName}; underground platforms keep waits dry if showers roll in.`;
    }
    if (shelterKind === 'outdoor') {
      return isSv
        ? isWet || isWindy
          ? `Utomhusperrong vid ${stationName} är utsatt för höstregn och vindbyar — räkna med regnjacka.`
          : `Frisk höstpendling via utomhusperrongen vid ${stationName}; ta med en vindtät jacka.`
        : isWet || isWindy
          ? `Open-air platforms at ${stationName} feel exposed in autumn rain and gusts; bring a windproof layer.`
          : `Brisk autumn walk to ${stationName}; open-air platforms are exposed on breezy evenings.`;
    }
    return isSv
      ? isWet || isWindy
        ? `Delvis väderskydd vid ${stationName} i höstregn och blåst; ta en vattentät jacka till promenaden.`
        : `Smidig höstpendling via ${stationName} med delvis takskydd på perrongen.`
      : isWet || isWindy
        ? `Partial shelter at ${stationName} in autumn rain and wind; pack a rain layer for the walk.`
        : `Smooth autumn commute via ${stationName} with partial platform shelter for breezy days.`;
  }

  if (season === 'spring') {
    if (isWet) {
      if (shelterKind === 'underground') {
        return isSv
          ? `Underjordisk perrong vid ${stationName} skyddar mot vårskurar; ta paraply till promenaden.`
          : `Underground platforms at ${stationName} keep you dry in spring showers; bring an umbrella for the walk.`;
      }
      return isSv
        ? `Vårskurar vid ${stationName} — räkna med regnskydd på promenaden och vid perrongen.`
        : `Spring showers around ${stationName}; pack a light rain layer for the walk and platform wait.`;
    }
    if (shelterKind === 'underground') {
      return isSv
        ? `Lätt vårpromenad eller cykeltur till ${stationName}; underjordiska perronger är svala och jämna.`
        : `Easy spring walk or bike ride to ${stationName}; underground platforms stay steady on mild mornings.`;
    }
    return isSv
      ? `Behaglig vårpromenad till ${stationName} med ljus och frisk luft på utomhusperrongen.`
      : `Pleasant spring walk to ${stationName} with bright, breezy waits on open-air platforms.`;
  }

  // Summer (> 18°C)
  if (isWet) {
    return isSv
      ? `Sommarskurar kring ${stationName}; ta ett lätt regnskydd till promenaden.`
      : `Warm summer showers near ${stationName}; carry a light umbrella for the walk.`;
  }
  if (shelterKind === 'underground') {
    return isSv
      ? `Skön sommarpromenad eller cykeltur till ${stationName}; underjordiska perronger håller sig svala varma dagar.`
      : `Pleasant summer walk or bike ride to ${stationName}; underground platforms stay cool on warm days.`;
  }
  return isSv
    ? `Solig och luftig sommarpendling via ${stationName}; skönt utomhusväntande i värmen.`
    : `Easy summer walk or bike ride to ${stationName}; open-air platforms stay breezy on warm days.`;
}
