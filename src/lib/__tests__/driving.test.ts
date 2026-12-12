import { describe, expect, it, vi } from 'vitest';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import { NEIGHBORHOODS } from '../../data/neighborhoods';
import { filterNeighborhoods, MUNICIPALITY_OPTIONS } from '../areaFilters';
import {
  buildGoogleMapsDrivingUrl,
  estimateStockholmDriving,
  fetchOsrmStockholmDriving,
  getSuburbDrivingInfo,
} from '../driving';
import { computeDrivingWeatherDelay } from '../weather';
import type { LiveStockholmWeather } from '../../types';

describe('driving distance, car weather delays & municipality filter', () => {
  it('estimates Stockholm road distance and drive time offline', () => {
    const vasastan = NEIGHBORHOODS.find((h) => h.id === 'vasastan')!;
    const nynashamn = NEIGHBORHOODS.find((h) => h.id === 'nynashamn')!;

    const inner = estimateStockholmDriving(vasastan.center, CENTRALEN_DESTINATION);
    expect(inner.source).toBe('estimated');
    expect(inner.distanceKm).toBeGreaterThan(1);
    expect(inner.distanceKm).toBeLessThan(6);
    expect(inner.driveMinutes).toBeGreaterThanOrEqual(2);

    const outer = estimateStockholmDriving(nynashamn.center, CENTRALEN_DESTINATION);
    expect(outer.distanceKm).toBeGreaterThan(45);
    expect(outer.driveMinutes).toBeGreaterThan(40);
  });

  it('fetches OSRM road distances & durations and falls back cleanly on errors', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        code: 'Ok',
        distances: [[0], ...NEIGHBORHOODS.map((_, i) => [(i + 1) * 2000])],
        durations: [[0], ...NEIGHBORHOODS.map((_, i) => [(i + 1) * 180])],
      }),
    });

    const snap = await fetchOsrmStockholmDriving(
      CENTRALEN_DESTINATION,
      mockFetch as unknown as typeof fetch
    );
    expect(snap).not.toBeNull();
    expect(snap?.bySuburbId[NEIGHBORHOODS[0].id]).toEqual({
      distanceKm: 2,
      driveMinutes: 3,
    });

    const info = getSuburbDrivingInfo(NEIGHBORHOODS[0], CENTRALEN_DESTINATION, snap);
    expect(info.source).toBe('osrm');
    expect(info.distanceKm).toBe(2);

    const failFetch = vi.fn().mockRejectedValue(new Error('offline'));
    expect(
      await fetchOsrmStockholmDriving(CENTRALEN_DESTINATION, failFetch as unknown as typeof fetch)
    ).toBeNull();
  });

  it('computes car weather delays dynamically by severity', () => {
    const baseWeather: LiveStockholmWeather = {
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

    expect(computeDrivingWeatherDelay(20, baseWeather)).toEqual({
      extraMinutes: 7,
      reason: 'snow_ice',
    });
    expect(computeDrivingWeatherDelay(10, baseWeather)).toEqual({
      extraMinutes: 6,
      reason: 'snow_ice',
    });
    expect(
      computeDrivingWeatherDelay(25, { ...baseWeather, extraWalkMinutes: 4 })
    ).toEqual({
      extraMinutes: 5,
      reason: 'wind_wet',
    });
    expect(
      computeDrivingWeatherDelay(15, { ...baseWeather, extraWalkMinutes: 2, severity: 'caution' })
    ).toEqual({
      extraMinutes: 2,
      reason: 'wet_cold',
    });
    expect(
      computeDrivingWeatherDelay(20, { ...baseWeather, extraWalkMinutes: 0, severity: 'mild' })
    ).toEqual({
      extraMinutes: 0,
      reason: 'mild',
    });
  });

  it('filters by Municipality and Drive distance bands', () => {
    expect(MUNICIPALITY_OPTIONS.length).toBe(19);
    const huddinge = filterNeighborhoods({
      search: '',
      selectedMunicipalities: ['Huddinge'],
      lineFilter: 'all',
      office: CENTRALEN_DESTINATION,
      maxCommuteMinutes: 60,
    });
    expect(huddinge.length).toBe(5);
    expect(huddinge.every((item) => item.hood.municipality === 'Huddinge')).toBe(true);

    const shortDrive = filterNeighborhoods({
      search: '',
      selectedDriveBands: ['0-5'],
      lineFilter: 'all',
      office: CENTRALEN_DESTINATION,
      maxCommuteMinutes: 60,
    });
    expect(shortDrive.length).toBeGreaterThan(0);
    expect(shortDrive.every((item) => item.driving.distanceKm <= 5)).toBe(true);

    const url = buildGoogleMapsDrivingUrl(NEIGHBORHOODS[0].center, CENTRALEN_DESTINATION);
    expect(url).toContain('travelmode=driving');
  });
});
