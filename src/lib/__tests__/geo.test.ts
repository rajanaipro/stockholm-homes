import { describe, expect, it } from 'vitest';
import {
  buildQasaAreaUrl,
  buildResidensportalenAreaUrl,
  buildSamtryggAreaUrl,
  NEIGHBORHOODS,
} from '../../data/neighborhoods';
import { NEIGHBORHOOD_EXTRAS } from '../../data/neighborhoodExtras';
import { METRO_STATIONS } from '../../data/metro';
import { getStationDetail } from '../../data/stationDetails';
import { OFFICIAL_CITATIONS, RENTAL_SITES } from '../../data/resources';
import { findNeighborhoodForPoint, summarizeAreaPois } from '../geo';

describe('neighborhoods, geo matching, and citations', () => {
  it('matches Södermalm coordinate to Södermalm with English City of Stockholm citation', () => {
    const hood = findNeighborhoodForPoint({ lat: 59.316, lng: 18.071 });
    expect(hood?.id).toBe('sodermalm');
    expect(hood?.citations.some((c) => c.url.includes('start.stockholm') && c.url.includes('tl=en'))).toBe(true);
  });

  it('returns null for pin outside all curated polygons — never invents a score (Review Focus #3)', () => {
    const hood = findNeighborhoodForPoint({ lat: 59.65, lng: 17.92 });
    expect(hood).toBeNull();
  });

  it('neighboring municipality (Danderyd) cites Polisen and City of Stockholm with non-Stockholms-stad note (Review Focus #3)', () => {
    const danderyd = NEIGHBORHOODS.find((n) => n.id === 'danderyd');
    expect(danderyd?.municipality).toBe('Danderyd');
    expect(danderyd?.safetyNote).toMatch(/outside Stockholms stad/i);
    expect(danderyd?.citations.some((c) => c.url.includes('polisen.se'))).toBe(true);
    expect(danderyd?.citations.some((c) => c.url.includes('start.stockholm'))).toBe(true);
  });

  it('every neighborhood is a single area with valid citations, blurbs, and matching area search URLs', () => {
    expect(NEIGHBORHOODS.length).toBeGreaterThanOrEqual(30);
    for (const n of NEIGHBORHOODS) {
      expect(n.name).not.toContain('&');
      expect(n.name).not.toContain(',');
      expect(n.polygon.length).toBeGreaterThanOrEqual(8);
      expect(n.searchAreaQuery).toBe(n.name);
      expect(n.citations.length).toBeGreaterThanOrEqual(2);
      expect(n.citations.every((c) => c.url.startsWith('https://'))).toBe(true);
      expect(n.entertainmentAndDining.length).toBeGreaterThan(20);
      expect(n.cultureAndHistory.length).toBeGreaterThan(20);
      expect(n.shopping.length).toBeGreaterThan(10);
      expect(n.weatherCommute.label.length).toBeGreaterThan(4);
      expect(n.weatherCommute.tip.length).toBeGreaterThan(15);
      expect(n.searchAreaQuery).not.toMatch(/Stockholm/i);
      expect(buildQasaAreaUrl(n.searchAreaQuery)).toContain('https://qasa.se');
      expect(buildQasaAreaUrl(n.searchAreaQuery)).toContain('minMonthlyCost=20000');
      expect(buildQasaAreaUrl(n.searchAreaQuery)).toContain('maxMonthlyCost=40000');
      expect(buildSamtryggAreaUrl(n.searchAreaQuery, n.center)).toContain(
        'https://www.samtrygg.se/RentalObject/NewSearch?'
      );
      expect(buildSamtryggAreaUrl(n.searchAreaQuery, n.center)).toContain(`lat=${n.center.lat}`);
      expect(buildSamtryggAreaUrl(n.searchAreaQuery, n.center)).toContain(`lng=${n.center.lng}`);
      expect(buildResidensportalenAreaUrl(n.searchAreaQuery)).toBe(
        'https://www.residensportalen.com/objects/'
      );
    }
  });

  it('rental sites and official citations include all major Stockholm platforms', () => {
    expect(RENTAL_SITES.length).toBeGreaterThanOrEqual(8);
    expect(OFFICIAL_CITATIONS.length).toBeGreaterThanOrEqual(5);
    expect(RENTAL_SITES.some((s) => s.name.includes('Qasa'))).toBe(true);
    expect(RENTAL_SITES.some((s) => s.name === 'Samtrygg')).toBe(true);
    expect(RENTAL_SITES.some((s) => s.name === 'Bostadsförmedlingen i Stockholm')).toBe(true);
  });

  it('summarizeAreaPois returns POI category counts inside a neighborhood and every Red/Green area has transit stops', () => {
    const kungsholmen = NEIGHBORHOODS.find((n) => n.id === 'kungsholmen')!;
    const summary = summarizeAreaPois(kungsholmen);
    expect(summary.length).toBeGreaterThan(3);
    expect(summary.some((item) => item.category === 'museum_historic')).toBe(true);

    for (const hood of NEIGHBORHOODS) {
      const areaSummary = summarizeAreaPois(hood);
      const hasTransit = areaSummary.some(
        (item) =>
          item.category === 'bus_stop' ||
          item.category === 'tram_stop' ||
          item.category === 'train_station'
      );
      expect(hasTransit, `${hood.name} should have at least one transit POI`).toBe(true);
    }
  });

  it('every suburb has enriched extras and every serving metro station has station details', () => {
    for (const hood of NEIGHBORHOODS) {
      const extra = NEIGHBORHOOD_EXTRAS[hood.id];
      expect(extra, `Missing NEIGHBORHOOD_EXTRAS for ${hood.id}`).toBeDefined();
      expect(extra.parksAndNature.length).toBeGreaterThanOrEqual(2);
      expect(extra.annualEvents.length).toBeGreaterThanOrEqual(2);
      expect(extra.localTips.length).toBeGreaterThanOrEqual(1);

      for (const stationName of hood.servingStations) {
        const st = METRO_STATIONS.find(
          (m) => m.name.toLowerCase() === stationName.toLowerCase()
        );
        expect(st, `Unknown serving station ${stationName}`).toBeDefined();
        expect(
          getStationDetail(st!),
          `Missing STATION_DETAILS for ${st!.id}`
        ).not.toBeNull();
      }
    }
  });
});
