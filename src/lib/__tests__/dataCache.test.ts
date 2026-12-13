import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CACHE_TTL_DAYS,
  clearAllDataCache,
  isCacheFresh,
  loadAllCachedPois,
  loadCachedCategoryPois,
  loadCachedLegendData,
  loadCachedRoadRouting,
  loadCachedSafetyData,
  loadCachedSourcePois,
  loadCachedWeather,
  loadCacheMeta,
  loadStartupCacheBundle,
  saveCachedCategoryPois,
  saveCachedSourcePois,
  saveCachedWeather,
  saveCacheMeta,
} from '../dataCache';
import { NEIGHBORHOODS } from '../../data/neighborhoods';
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
      if (s.includes('polisen.se/api/events')) {
        return {
          ok: true,
          json: async () => [
            {
              id: 1,
              datetime: '2026-12-12 10:00:00 +01:00',
              name: '12 december 10.00, Trafikolycka, Stockholm',
              type: 'Trafikolycka',
              location: { name: 'Stockholm', gps: '59.3194,18.0721' },
            },
          ],
        } as Response;
      }
      if (s.includes('api.kolada.se')) {
        return {
          ok: true,
          json: async () => ({
            values: [
              {
                municipality: '0180',
                period: 2024,
                values: [{ gender: 'T', value: 14500 }],
              },
            ],
          }),
        } as Response;
      }
      if (s.includes('router.project-osrm.org')) {
        return {
          ok: true,
          json: async () => ({
            code: 'Ok',
            distances: [
              [0],
              ...NEIGHBORHOODS.map((_, i) => [(i + 1) * 1500]),
            ],
            durations: [
              [0],
              ...NEIGHBORHOODS.map((_, i) => [(i + 1) * 120]),
            ],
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
      mockFetch as unknown as typeof fetch,
      { politeDelayMs: 0 }
    );

    expect(meta.categoriesCached).toBe(26);
    expect(meta.totalCategories).toBe(26);
    expect(meta.suburbsCount).toBe(NEIGHBORHOODS.length);
    expect(meta.ttlDays).toBe(60);
    expect(meta.sourcesCached).toEqual([
      'OpenStreetMap',
      'Wikipedia (EN & SV)',
      'SL',
      'Polisen & Brå',
      'OSRM Road',
      'Legend (Transit & Safety)',
    ]);
    expect(meta.stationsCount).toBeGreaterThanOrEqual(125);
    expect(progressCalls[progressCalls.length - 1]).toBe(31);
    expect((await loadCacheMeta())?.categoriesCached).toBe(26);

    const safety = await loadCachedSafetyData();
    expect(safety).not.toBeNull();
    expect(safety?.sourcesUsed).toEqual(['Polisen', 'Kolada/Brå']);
    expect(safety?.municipalityStats['stockholms stad']?.crimesPer100k).toBe(14500);
    expect(safety?.polisenEventsCount).toBe(1);

    const roads = await loadCachedRoadRouting();
    expect(roads).not.toBeNull();
    expect(roads?.bySuburbId[NEIGHBORHOODS[0].id]?.distanceKm).toBe(1.5);

    const legend = await loadCachedLegendData();
    expect(legend).not.toBeNull();
    expect(legend?.transitSymbols.map((s) => s.symbol)).toEqual(['T', 'J', 'L', 'B', 'F']);
    const totalSuburbsInTiers =
      legend?.safetyTiers.reduce((sum, t) => sum + t.suburbIds.length, 0) ?? 0;
    expect(totalSuburbsInTiers).toBe(NEIGHBORHOODS.length);

    const startupBundle = await loadStartupCacheBundle();
    expect(startupBundle.meta?.categoriesCached).toBe(26);
    expect(startupBundle.safety?.sourcesUsed).toEqual(['Polisen', 'Kolada/Brå']);
    expect(startupBundle.roads?.bySuburbId[NEIGHBORHOODS[0].id]?.distanceKm).toBe(1.5);
    expect(startupBundle.legend?.transitSymbols).toHaveLength(5);
  });
});
