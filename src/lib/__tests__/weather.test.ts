import { describe, expect, it, vi } from 'vitest';
import { clearAllDataCache } from '../dataCache';
import {
  computeWeatherAdvisory,
  describeWeatherCode,
  fetchStockholmWeather,
} from '../weather';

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
    expect(snowy.extraWalkMinutes).toBeGreaterThanOrEqual(2);
    expect(snowy.advisory).toMatch(/snow|icy/i);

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
});
