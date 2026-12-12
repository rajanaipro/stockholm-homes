import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CACHE_TTL_DAYS,
  clearAllDataCache,
  isCacheFresh,
  loadAllCachedPois,
  loadCachedCategoryPois,
  loadCachedSourcePois,
  loadCachedWeather,
  loadCacheMeta,
  saveCachedCategoryPois,
  saveCachedSourcePois,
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

    await saveCachedSourcePois('wikipedia', [
      {
        id: 'wiki-999',
        name: 'Drottningholm Palace',
        category: 'museum_historic',
        lat: 59.3217,
        lng: 17.8868,
        source: 'wikipedia',
      },
    ]);
    expect((await loadCachedSourcePois('wikipedia'))?.length).toBe(1);
    expect(CACHE_TTL_DAYS).toBe(60);
    expect(isCacheFresh(new Date().toISOString())).toBe(true);
    expect(
      isCacheFresh(new Date(Date.now() - 61 * 24 * 60 * 60 * 1000).toISOString())
    ).toBe(false);

    const all = await loadAllCachedPois();
    expect(all.some((p) => p.id === 'test-ica-1')).toBe(true);
    expect(all.some((p) => p.id === 'wiki-999')).toBe(true);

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

  it('cacheAllStockholmData caches all 22 categories plus Wikipedia and SL with 60-day TTL', async () => {
    const mockFetch = vi.fn(async (url: string) => {
      const s = String(url);
      if (s.includes('wikipedia.org')) {
        return {
          ok: true,
          json: async () => ({
            query: {
              geosearch: [
                { pageid: 101, title: 'Vasa Museum', lat: 59.328, lon: 18.0914 },
              ],
            },
          }),
        } as Response;
      }
      if (s.includes('transport.integration.sl.se')) {
        return {
          ok: true,
          json: async () => [
            { id: 9001, name: 'Slussen', lat: 59.3204, lon: 18.0722 },
          ],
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
      mockFetch as unknown as typeof fetch,
      { politeDelayMs: 0 }
    );

    expect(meta.categoriesCached).toBe(22);
    expect(meta.totalCategories).toBe(22);
    expect(meta.suburbsCount).toBe(70);
    expect(meta.ttlDays).toBe(60);
    expect(meta.sourcesCached).toEqual(['OpenStreetMap', 'Wikipedia', 'SL']);
    expect(meta.stationsCount).toBeGreaterThanOrEqual(90);
    expect(progressCalls[progressCalls.length - 1]).toBe(24);
    expect((await loadCacheMeta())?.categoriesCached).toBe(22);
  });
});
