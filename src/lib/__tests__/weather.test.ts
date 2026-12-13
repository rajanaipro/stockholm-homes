import { describe, expect, it, vi } from 'vitest';
import { clearAllDataCache } from '../dataCache';
import {
  computeCommuteWeatherDelay,
  computeWeatherAdvisory,
  describeWeatherCode,
  describeWeatherShort,
  fetchStockholmWeather,
  getSeasonalCommuteTip,
  getWeatherSeasonPalette,
} from '../weather';
import type { LiveStockholmWeather } from '../../types';

describe('Stockholm live weather helper', () => {
  it('maps WMO weather codes to plain-English labels', () => {
    expect(describeWeatherCode(0)).toBe('Clear sky');
    expect(describeWeatherCode(63)).toBe('Rain');
    expect(describeWeatherCode(73)).toBe('Snowfall');
    expect(describeWeatherCode(95)).toBe('Thunderstorm');
  });

  it('flags snowy or freezing windy weather with extra outdoor walk minutes', () => {
    const snowy = computeWeatherAdvisory(-3, 22, 1.4, 73);
    expect(snowy.severity).toBe('harsh');
    expect(snowy.extraWalkMinutes).toBe(6);
    expect(snowy.advisory).toMatch(/snow|icy/i);

    const freezingWindy = computeWeatherAdvisory(-2, 24, 0, 2);
    expect(freezingWindy.extraWalkMinutes).toBe(4);

    const rainy = computeWeatherAdvisory(8, 10, 1.0, 61);
    expect(rainy.extraWalkMinutes).toBe(2);

    const mild = computeWeatherAdvisory(14, 8, 0, 1);
    expect(mild.severity).toBe('mild');
    expect(mild.extraWalkMinutes).toBe(0);
  });

  it('fetchStockholmWeather returns parsed data on success, falls back to cache offline, and returns null if uncached', async () => {
    await clearAllDataCache();
    const failApi = vi.fn().mockRejectedValue(new Error('offline'));
    expect(
      await fetchStockholmWeather(failApi as unknown as typeof import('openmeteo').fetchWeatherApi)
    ).toBeNull();

    const hourlyStart = 1700000000;
    const hourlyCount = 12;
    const mockResponse = {
      utcOffsetSeconds: () => 3600,
      current: () => ({
        time: () => BigInt(hourlyStart),
        variables: (i: number) => {
          const vals = [-1.4, -5.8, 0.6, 20.5, 71, 0.2, 33.2];
          return { value: () => vals[i] };
        },
      }),
      hourly: () => ({
        time: () => BigInt(hourlyStart),
        timeEnd: () => BigInt(hourlyStart + hourlyCount * 3600),
        interval: () => 3600,
        variables: (i: number) => {
          const arrays: Record<number, Float32Array> = {
            0: Float32Array.from({ length: hourlyCount }, (_, k) => -1.4 + k * 0.3),
            1: Float32Array.from({ length: hourlyCount }, () => 0.5),
            4: Float32Array.from({ length: hourlyCount }, () => 65),
            7: Float32Array.from({ length: hourlyCount }, () => 0.045), // 4.5 cm
            8: Float32Array.from({ length: hourlyCount }, () => 8400), // 8.4 km
          };
          return { valuesArray: () => arrays[i] ?? null };
        },
      }),
      daily: () => ({
        variables: (i: number) => {
          if (i === 0) {
            return {
              valuesInt64Length: () => 1,
              valuesInt64: () => BigInt(hourlyStart + 6 * 3600),
            };
          }
          if (i === 1) {
            return {
              valuesInt64Length: () => 1,
              valuesInt64: () => BigInt(hourlyStart + 13 * 3600),
            };
          }
          const arrays: Record<number, Float32Array> = {
            2: new Float32Array([25200]), // 7.0h daylight
            3: new Float32Array([7200]), // 2.0h sunshine
            4: new Float32Array([1.2]), // UV max
            6: new Float32Array([1.4]), // temp max
            7: new Float32Array([-3.8]), // temp min
          };
          return { valuesArray: () => arrays[i] ?? null };
        },
      }),
    };

    const okApi = vi.fn().mockResolvedValue([mockResponse]);
    const weather = await fetchStockholmWeather(
      okApi as unknown as typeof import('openmeteo').fetchWeatherApi
    );
    expect(weather).not.toBeNull();
    expect(weather!.temperatureC).toBe(-1);
    expect(weather!.conditionLabel).toBe('Snowfall');
    expect(weather!.extraWalkMinutes).toBeGreaterThan(0);
    expect(weather!.windGustsKmh).toBe(33);
    expect(weather!.tempMaxC).toBe(1);
    expect(weather!.tempMinC).toBe(-4);
    expect(weather!.daylightHours).toBe(7);
    expect(weather!.snowDepthCm).toBe(4.5);
    expect(weather!.visibilityKm).toBe(8.4);
    expect(weather!.sunrise).toBeDefined();
    expect(weather!.sunset).toBeDefined();
    expect(weather!.nextHours).toHaveLength(4);

    const cached = await fetchStockholmWeather(
      failApi as unknown as typeof import('openmeteo').fetchWeatherApi
    );
    expect(cached?.temperatureC).toBe(-1);
    expect(cached?.nextHours).toHaveLength(4);
  });

  it('computeCommuteWeatherDelay scales walk, transit mode, and interchange wait dynamically', () => {
    const snowWeather: LiveStockholmWeather = {
      temperatureC: -3,
      feelsLikeC: -8,
      windKmh: 24,
      precipitationMm: 1.5,
      weatherCode: 73,
      conditionLabel: 'Snowfall',
      advisory: 'Snow',
      extraWalkMinutes: 6,
      severity: 'harsh',
    };

    const metroUnderground = computeCommuteWeatherDelay(
      [
        { kind: 'walk', minutes: 10, fromLabel: 'Home', toLabel: 'Odenplan' },
        { kind: 'ride', minutes: 3, fromLabel: 'Odenplan', toLabel: 'T-Centralen', mode: 'green_metro', stops: 2 },
      ],
      snowWeather,
      'Underground'
    );
    expect(metroUnderground).toEqual({
      walkExtra: 6,
      transitExtra: 0,
      transferExtra: 0,
      totalExtra: 6,
      affectedMode: undefined,
    });

    const pendel = computeCommuteWeatherDelay(
      [
        { kind: 'walk', minutes: 10, fromLabel: 'Home', toLabel: 'Älvsjö' },
        { kind: 'ride', minutes: 9, fromLabel: 'Älvsjö', toLabel: 'T-Centralen', mode: 'pendeltag', stops: 3 },
      ],
      snowWeather,
      'Mixed'
    );
    expect(pendel).toEqual({
      walkExtra: 6,
      transitExtra: 8,
      transferExtra: 0,
      totalExtra: 14,
      affectedMode: 'pendeltag',
    });

    const busAndMetro = computeCommuteWeatherDelay(
      [
        { kind: 'walk', minutes: 10, fromLabel: 'Home', toLabel: 'Nacka Centrum' },
        { kind: 'ride', minutes: 12, fromLabel: 'Nacka Centrum', toLabel: 'Slussen', mode: 'bus', stops: 1 },
        { kind: 'transfer', minutes: 5, fromLabel: 'Slussen', toLabel: 'Slussen', mode: 'red_metro' },
        { kind: 'ride', minutes: 3, fromLabel: 'Slussen', toLabel: 'T-Centralen', mode: 'red_metro', stops: 2 },
      ],
      snowWeather,
      'Mixed'
    );
    expect(busAndMetro).toEqual({
      walkExtra: 6,
      transitExtra: 10,
      transferExtra: 3,
      totalExtra: 19,
      affectedMode: 'bus',
    });

    const mildDelay = computeCommuteWeatherDelay(
      [{ kind: 'walk', minutes: 10, fromLabel: 'Home', toLabel: 'Odenplan' }],
      { ...snowWeather, extraWalkMinutes: 0, severity: 'mild' },
      'Underground'
    );
    expect(mildDelay.totalExtra).toBe(0);
  });

  it('computes 4-season weather pill palettes and 1-2 word short descriptions', () => {
    expect(getWeatherSeasonPalette(-1).season).toBe('winter');
    expect(getWeatherSeasonPalette(7).season).toBe('autumn');
    expect(getWeatherSeasonPalette(15).season).toBe('spring');
    expect(getWeatherSeasonPalette(24).season).toBe('summer');

    expect(describeWeatherShort(71, 14, 'en')).toBe('Snow');
    expect(describeWeatherShort(71, 14, 'sv')).toBe('Snö');
    expect(describeWeatherShort(63, 12, 'en')).toBe('Rain');
    expect(describeWeatherShort(2, 34, 'en')).toBe('Windy');
    expect(describeWeatherShort(0, 8, 'sv')).toBe('Klart');
  });

  it('returns winter tip in winter/null weather and 4-season dynamic tips in autumn, spring, and summer', () => {
    const winterTip = 'Underground metro platforms stay warm; steep side streets near Slussen can get icy.';
    expect(
      getSeasonalCommuteTip({
        winterTip,
        stationShelter: 'Underground',
        stationName: 'Slussen',
        liveWeather: null,
        lang: 'en',
      })
    ).toBe(winterTip);

    const baseWeather: LiveStockholmWeather = {
      temperatureC: 1,
      feelsLikeC: -2,
      windKmh: 12,
      precipitationMm: 0,
      weatherCode: 3,
      conditionLabel: 'Overcast',
      advisory: '',
      extraWalkMinutes: 0,
      severity: 'mild',
    };

    expect(
      getSeasonalCommuteTip({
        winterTip,
        stationShelter: 'Underground',
        stationName: 'Slussen',
        liveWeather: baseWeather,
        lang: 'en',
      })
    ).toBe(winterTip);

    const rainyAutumn = getSeasonalCommuteTip({
      winterTip,
      stationShelter: 'Underground',
      stationName: 'Slussen',
      liveWeather: { ...baseWeather, temperatureC: 7, precipitationMm: 2.1, weatherCode: 63 },
      lang: 'en',
    });
    expect(rainyAutumn).toContain('autumn rain');
    expect(rainyAutumn).toContain('Slussen');

    const mildSpring = getSeasonalCommuteTip({
      winterTip,
      stationShelter: 'Outdoor',
      stationName: 'Alvik',
      liveWeather: { ...baseWeather, temperatureC: 15, precipitationMm: 0, weatherCode: 1 },
      lang: 'en',
    });
    expect(mildSpring).toContain('spring');
    expect(mildSpring).toContain('Alvik');

    const warmSummerSv = getSeasonalCommuteTip({
      winterTip,
      stationShelter: 'Underground',
      stationName: 'Odenplan',
      liveWeather: { ...baseWeather, temperatureC: 23, precipitationMm: 0, weatherCode: 0 },
      lang: 'sv',
    });
    expect(warmSummerSv).toContain('sommar');
    expect(warmSummerSv).toContain('Odenplan');
  });
});
