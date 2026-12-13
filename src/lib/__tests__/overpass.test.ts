import { describe, expect, it, vi } from 'vitest';
import { FALLBACK_POIS } from '../../data/fallbackPois';
import {
  buildGoogleMapsPlaceUrl,
  buildOsmUrl,
  classifyOsmElement,
  clearPoiCache,
  fetchPoisWithFallback,
  findNearestPoi,
  getPoiWebsiteUrl,
} from '../overpass';

describe('POI classification, Overpass loader, and fallback', () => {
  it('classifyOsmElement separates ICA, Hemköp, Coop, Other Grocers, and lifestyle POIs', () => {
    expect(classifyOsmElement({ shop: 'supermarket', name: 'ICA Kvantum Liljeholmen' })).toBe('ica');
    expect(classifyOsmElement({ shop: 'supermarket', name: 'Hemköp Hornstull' })).toBe('hemkop');
    expect(classifyOsmElement({ shop: 'supermarket', name: 'Stora Coop Bromma' })).toBe('coop');
    expect(classifyOsmElement({ shop: 'supermarket', name: 'Willys Hemma Fridhemsplan' })).toBe('other_grocer');
    expect(classifyOsmElement({ shop: 'supermarket', name: 'City Gross Bromma' })).toBe('other_grocer');
    expect(classifyOsmElement({ leisure: 'fitness_centre', name: 'SATS Odenplan' })).toBe('gym');
    expect(classifyOsmElement({ shop: 'hairdresser', name: 'Salong Kungsholmen' })).toBe('salon');
    expect(classifyOsmElement({ amenity: 'pub', name: 'Oliver Twist' })).toBe('pub_restaurant');
    expect(classifyOsmElement({ amenity: 'cinema', name: 'Filmstaden Sergel' })).toBe('cinema');
    expect(classifyOsmElement({ amenity: 'library', name: 'Stockholms stadsbibliotek' })).toBe('library');
    expect(classifyOsmElement({ shop: 'mall', name: 'Liljeholmstorget Galleria' })).toBe('mall');
    expect(classifyOsmElement({ amenity: 'university', name: 'KTH Royal Institute of Technology' })).toBe('university');
    expect(classifyOsmElement({ building: 'office', name: 'Stockholm Waterfront' })).toBe('office_complex');
    expect(classifyOsmElement({ tourism: 'museum', name: 'Vasa Museum' })).toBe('museum_historic');
    expect(classifyOsmElement({ tourism: 'hotel', name: 'Grand Hôtel' })).toBe('hotel');
    expect(classifyOsmElement({ amenity: 'police', name: 'Polisen Solna' })).toBe('police_station');
    expect(classifyOsmElement({ amenity: 'fire_station', name: 'Johannes brandstation' })).toBe('fire_station');
    expect(classifyOsmElement({ amenity: 'hospital', name: 'Södersjukhuset' })).toBe('hospital');
    expect(classifyOsmElement({ railway: 'station', name: 'Stockholm Södra' })).toBe('train_station');
    expect(classifyOsmElement({ railway: 'tram_stop', name: 'Liljeholmen' })).toBe('tram_stop');
    expect(classifyOsmElement({ highway: 'bus_stop', name: 'Hornstull' })).toBe('bus_stop');
  });

  it('fetchPoisWithFallback falls back cleanly on Overpass 429 or network error (Review Focus #4)', async () => {
    clearPoiCache();
    const failingFetch = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    const res = await fetchPoisWithFallback(
      ['ica', 'gym', 'salon'],
      failingFetch as unknown as typeof fetch
    );
    expect(res.usedFallback).toBe(true);
    expect(res.pois.some((p) => p.category === 'ica')).toBe(true);
    expect(res.pois.some((p) => p.category === 'gym')).toBe(true);
    expect(res.pois.some((p) => p.category === 'salon')).toBe(true);
  });

  it('FALLBACK_POIS covers all 26 POI categories including police, fire station, hospital, hotel, airport, ferry, train, tram, and bus layers', () => {
    const categories = new Set(FALLBACK_POIS.map((p) => p.category));
    expect(categories.size).toBe(26);
    expect(categories.has('police_station')).toBe(true);
    expect(categories.has('fire_station')).toBe(true);
    expect(categories.has('hospital')).toBe(true);
    expect(categories.has('hotel')).toBe(true);
    expect(categories.has('airport')).toBe(true);
    expect(categories.has('ferry')).toBe(true);
    expect(categories.has('university')).toBe(true);
    expect(categories.has('office_complex')).toBe(true);
    expect(categories.has('museum_historic')).toBe(true);
    expect(categories.has('train_station')).toBe(true);
    expect(categories.has('tram_stop')).toBe(true);
    expect(categories.has('bus_stop')).toBe(true);
  });

  it('getPoiWebsiteUrl returns English-friendly website links for POIs', () => {
    const kth = FALLBACK_POIS.find((p) => p.category === 'university')!;
    expect(getPoiWebsiteUrl(kth)).toContain('https://www.kth.se/en');
    const ica = FALLBACK_POIS.find((p) => p.category === 'ica')!;
    expect(getPoiWebsiteUrl(ica)).toContain('tl=en');
  });

  it('findNearestPoi returns closest store and builds valid OSM and Google Maps URLs', () => {
    const nearest = findNearestPoi({ lat: 59.3108, lng: 18.023 }, FALLBACK_POIS, 'ica');
    expect(nearest).not.toBeNull();
    expect(nearest!.distanceKm).toBeLessThan(1);
    expect(buildOsmUrl(nearest!.poi)).toContain('https://www.openstreetmap.org');
    expect(buildGoogleMapsPlaceUrl(nearest!.poi)).toContain('https://www.google.com/maps/search');
  });

  it('does not permanently cache Overpass 429 failures and merges sparse live responses with fallback POIs', async () => {
    clearPoiCache();
    const failFetch = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    const first = await fetchPoisWithFallback(['ica'], failFetch as unknown as typeof fetch);
    expect(first.usedFallback).toBe(true);

    // Next call retries Overpass; even if Overpass returns only 1 ICA, fallback POIs are merged so map/nearest scores stay complete
    const sparseFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        elements: [
          {
            id: 99999,
            type: 'node',
            lat: 59.332,
            lon: 18.06,
            tags: { shop: 'supermarket', name: 'ICA Live Test' },
          },
        ],
      }),
    });
    const second = await fetchPoisWithFallback(['ica'], sparseFetch as unknown as typeof fetch);
    expect(sparseFetch).toHaveBeenCalledTimes(1);
    expect(second.pois.some((p) => p.name === 'ICA Live Test')).toBe(true);
    expect(second.pois.length).toBeGreaterThan(5);
  });
});
