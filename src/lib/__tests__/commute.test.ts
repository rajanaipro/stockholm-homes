import { describe, expect, it } from 'vitest';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import {
  buildGoogleMapsTransitUrl,
  computeCommute,
  computeStationCatchZones,
  estimateWalkMinutes,
  findShortestMetroPath,
  haversineKm,
} from '../commute';
import type { OfficeLocation } from '../../types';

describe('commute engine', () => {
  it('computes haversine distance accurately', () => {
    const km = haversineKm({ lat: 59.3326, lng: 18.0558 }, { lat: 59.331, lng: 18.0593 });
    expect(km).toBeGreaterThan(0.2);
    expect(km).toBeLessThan(0.35);
  });

  it('estimateWalkMinutes applies 1.25 detour factor at 4.5 km/h', () => {
    // 0.9 km * 1.25 = 1.125 km; at 4.5 km/h = 0.25 h = 15 min
    expect(estimateWalkMinutes(0.9)).toBeCloseTo(15, 1);
  });

  it('direct walk beats metro when home is 500m from Centralen (Review Focus #1)', () => {
    const res = computeCommute({ lat: 59.3345, lng: 18.055 }, CENTRALEN_DESTINATION, 30);
    expect(res.isDirectWalk).toBe(true);
    expect(res.totalMinutes).toBeLessThan(12);
    expect(res.withinLimit).toBe(true);
  });

  it('Liljeholmen to Centralen uses Red line to T-Centralen within 30 min', () => {
    const res = computeCommute({ lat: 59.3108, lng: 18.023 }, CENTRALEN_DESTINATION, 30);
    expect(res.isDirectWalk).toBe(false);
    expect(res.originStation?.id).toBe('liljeholmen');
    expect(res.destStation?.id).toBe('t-centralen');
    expect(res.trainMinutes).toBeGreaterThanOrEqual(8);
    expect(res.trainMinutes).toBeLessThanOrEqual(12);
    expect(res.withinLimit).toBe(true);
  });

  it('cross-line commute to custom office includes 3-minute transfer penalty', () => {
    const customOffice: OfficeLocation = {
      name: 'Alvik Office',
      address: 'Alvik',
      lat: 59.3335,
      lng: 17.9802,
    };
    const res = computeCommute({ lat: 59.3108, lng: 18.023 }, customOffice, 45);
    expect(res.transferStation).toBeTruthy();
    expect(res.trainMinutes).toBeGreaterThan(18);
    expect(res.usedLines).toContain('red');
    expect(res.usedLines).toContain('green');
  });

  it('flags walks over 10 minutes as winter walk warning', () => {
    // Gröndal waterfront — ~1 km walk to Liljeholmen/Aspudden (>10 min winter walk)
    const res = computeCommute({ lat: 59.3145, lng: 18.005 }, CENTRALEN_DESTINATION, 30);
    expect(res.totalWalkMinutes).toBeGreaterThan(10);
    expect(res.isWinterWalkWarning).toBe(true);
  });

  it('computeStationCatchZones excludes stations whose ride exceeds maxMinutes (Review Focus #2)', () => {
    const zones = computeStationCatchZones(CENTRALEN_DESTINATION, 15);
    expect(zones.every((z) => z.radiusMeters > 0)).toBe(true);
    expect(zones.some((z) => z.station.id === 'norsborg')).toBe(false);
    expect(zones.some((z) => z.station.id === 'liljeholmen')).toBe(true);
  });

  it('builds a valid Google Maps transit verification URL', () => {
    const url = buildGoogleMapsTransitUrl({ lat: 59.3108, lng: 18.023 }, CENTRALEN_DESTINATION);
    expect(url).toContain('https://www.google.com/maps/dir/?api=1');
    expect(url).toContain('travelmode=transit');
  });

  it('computes Blue Line commute from Sundbybergs centrum to T-Centralen', () => {
    const path = findShortestMetroPath('sundbybergs-centrum', 't-centralen');
    expect(path).not.toBeNull();
    expect(path?.usedLines).toContain('blue');
    expect(path?.minutes).toBeGreaterThanOrEqual(10);
    expect(path?.minutes).toBeLessThanOrEqual(16);
  });
});
