import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllDataCache,
  loadAllCachedPois,
  loadCachedCategoryPois,
  loadCachedWeather,
  loadCacheMeta,
  saveCachedCategoryPois,
  saveCachedWeather,
  saveCacheMeta,
} from '../dataCache';
import { cacheAllStockholmData, clearPoiCache } from '../overpass';
import type { LiveStockholmWeather, PoiItem } from '../../types';

describe('dataCache & cacheAllStockholmData', () => {
  beforeEach(async () => {
    clearPoiCache();
    await clearAllDataCache();
  });

  it('persists and clears per-category POIs, metadata, and weather', async () => {
    const samplePoi: PoiItem = {
      id: 'test-ica-1',
      name: 'ICA Test',
      category: 'ica',
      lat: 59.33,
      lng: 18.06,
      source: 'osm',
    };
    await saveCachedCategoryPois('ica', [samplePoi]);
    const loadedIca = await loadCachedCategoryPois('ica');
    expect(loadedIca).toHaveLength(1);
    expect(loadedIca![0].name).toBe('ICA Test');

    const all = await loadAllCachedPois();
    expect(all.some((p) => p.id === 'test-ica-1')).toBe(true);

    await saveCacheMeta({
      cachedAt: '2026-12-12T00:00:00.000Z',
      categoriesCached: 20,
      totalCategories: 20,
      totalPois: 1,
      suburbsCount: 46,
      stationsCount: 100,
      stationDetailsCount: 75,
    });
    expect((await loadCacheMeta())?.suburbsCount).toBe(46);

    const sampleWeather: LiveStockholmWeather = {
      temperatureC: 2,
      feelsLikeC: -1,
      windKmh: 12,
      precipitationMm: 0,
      weatherCode: 1,
      conditionLabel: 'Partly cloudy',
      advisory: 'Comfortable walking weather.',
      extraWalkMinutes: 0,
      severity: 'mild',
    };
    await saveCachedWeather(sampleWeather);
    expect((await loadCachedWeather())?.temperatureC).toBe(2);

    await clearAllDataCache();
    expect(await loadCachedCategoryPois('ica')).toBeNull();
    expect(await loadCacheMeta()).toBeNull();
    expect(await loadCachedWeather()).toBeNull();
  });

  it('cacheAllStockholmData caches all 20 categories and reports progress', async () => {
    const mockFetch = vi.fn(async (url: string) => {
      if (String(url).includes('open-meteo')) {
        return {
          ok: true,
          json: async () => ({
            current: {
              temperature_2m: 3,
              apparent_temperature: 1,
              precipitation: 0,
              wind_speed_10m: 8,
              weather_code: 0,
            },
          }),
        } as Response;
      }
      return {
        ok: true,
        json: async () => ({ elements: [] }),
      } as Response;
    });

    const progressCalls: number[] = [];
    const meta = await cacheAllStockholmData(
      (p) => progressCalls.push(p.completed),
      mockFetch as unknown as typeof fetch
    );

    expect(meta.categoriesCached).toBe(22);
    expect(meta.totalCategories).toBe(22);
    expect(meta.suburbsCount).toBe(46);
    expect(meta.stationsCount).toBeGreaterThanOrEqual(90);
    expect(progressCalls[progressCalls.length - 1]).toBe(22);
    expect((await loadCacheMeta())?.categoriesCached).toBe(22);
  });
});
