import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AVAILABLE_3D_FLYBY_IDS, FLYBY_BUILD_STATS } from '../../data/flybyManifest';
import { NEIGHBORHOODS } from '../../data/neighborhoods';
import type { PoiItem } from '../../types';
import type { FeaturedFlybyPoi, Suburb3DBuilding, Suburb3DBundle } from '../flybyTypes';
import {
  buildBuildingsGeoJson,
  buildFlybyStopsWithPois,
  buildGoogleEarth3dUrl,
  computeBearingMoveDelta,
  computePoiProximityStyle,
  computeZoomScaledMoveSpeed,
  filterPoisForBounds,
  getFeaturedSlotLabel,
  getSeason3DPalette,
  getStockholmFacadeColor,
  getStockholmRoofColor,
  haversineMeters,
  parsePoiCategoriesParam,
} from '../flybyUtils';

describe('explorer3d flybyUtils', () => {
  it('parses valid POI categories from URL query and ignores invalid ones', () => {
    expect(parsePoiCategoriesParam('ica,park,unknown_cat,gym,ica')).toEqual([
      'ica',
      'park',
      'gym',
    ]);
    expect(parsePoiCategoriesParam(null)).toEqual([]);
  });

  it('filters POIs by active categories and suburb bounding box', () => {
    const pois: PoiItem[] = [
      { id: '1', name: 'ICA Medis', category: 'ica', lat: 59.314, lng: 18.072, source: 'osm' },
      { id: '2', name: 'SATS Slussen', category: 'gym', lat: 59.319, lng: 18.071, source: 'osm' },
      { id: '3', name: 'Far Away ICA', category: 'ica', lat: 59.41, lng: 17.92, source: 'osm' },
    ];
    const bbox: [number, number, number, number] = [18.0245, 59.3025, 18.1095, 59.3242];
    const filtered = filterPoisForBounds(pois, bbox, ['ica']);
    expect(filtered.map((p) => p.id)).toEqual(['1']);
  });

  it('uses explicit OSM colors when present and falls back to Stockholm palette otherwise', () => {
    const explicit: Suburb3DBuilding = {
      id: '10',
      c: [
        [18.07, 59.31],
        [18.071, 59.31],
        [18.071, 59.311],
        [18.07, 59.31],
      ],
      h: 18,
      fc: '#D19A4E',
      rc: '#7D4436',
      rs: 'gabled',
    };
    expect(getStockholmFacadeColor(explicit, 0)).toBe('#D19A4E');
    expect(getStockholmRoofColor(explicit, 'summer')).toBe('#7D4436');

    const fallback: Suburb3DBuilding = { ...explicit, fc: undefined, rc: undefined };
    expect(getStockholmFacadeColor(fallback, 0)).toMatch(/^#[0-9A-F]{6}$/);
    expect(getStockholmRoofColor(fallback, 'winter')).not.toBe(
      getStockholmRoofColor(fallback, 'summer')
    );
  });

  it('builds GeoJSON features with lowered eave height for pitched roofs', () => {
    const bundle: Suburb3DBundle = {
      suburbId: 'sodermalm',
      name: 'Södermalm',
      municipality: 'Stockholms stad',
      center: [18.071, 59.315],
      bbox: [18.0245, 59.3025, 18.1095, 59.3242],
      generatedAt: '2026-12-14T00:00:00Z',
      source: 'OSM',
      stats: { buildingCount: 1, treeCount: 0, rawTreeCount: 0 },
      stops: [],
      trees: [],
      buildings: [
        {
          id: '100',
          c: [
            [18.07, 59.315],
            [18.071, 59.315],
            [18.071, 59.316],
            [18.07, 59.315],
          ],
          h: 20,
          rs: 'gabled',
          rh: 4,
        },
      ],
    };
    const geo = buildBuildingsGeoJson(bundle, 'autumn');
    expect(geo.features).toHaveLength(1);
    expect(geo.features[0].properties?.eaveHeight).toBe(16);
    expect(geo.features[0].properties?.facadePattern).toMatch(/^facade-/);
    expect(getSeason3DPalette('autumn').treeCrownColors).toHaveLength(3);
  });

  it('computes gradual POI grow and fade by distance from camera', () => {
    expect(computePoiProximityStyle(120)).toEqual({
      scale: 1.05,
      opacity: 1,
      labelOpacity: 1,
    });
    const mid = computePoiProximityStyle(500);
    expect(mid.scale).toBeGreaterThan(0.72);
    expect(mid.scale).toBeLessThan(1.05);
    expect(mid.opacity).toBeGreaterThan(0.25);
    expect(mid.opacity).toBeLessThan(1);
    expect(mid.labelOpacity).toBeGreaterThan(0);
    expect(mid.labelOpacity).toBeLessThan(1);
    expect(computePoiProximityStyle(900)).toEqual({
      scale: 0.65,
      opacity: 0,
      labelOpacity: 0,
    });
    expect(haversineMeters([18.071, 59.315], [18.071, 59.315])).toBe(0);
  });

  it('weaves up to 4 spatially distributed POIs into the flyby stops', () => {
    const baseStops = [
      {
        id: 'overview',
        titleEn: 'Overview',
        titleSv: 'Översikt',
        captionEn: 'Cap',
        captionSv: 'Text',
        center: [18.0675, 59.3182] as [number, number],
        zoom: 16.3,
        pitch: 71,
        bearing: 145,
        durationMs: 14000,
        orbitDeltaBearing: 20,
      },
    ];
    const pois: PoiItem[] = [
      { id: 'p1', name: 'ICA Medis', category: 'ica', lat: 59.314, lng: 18.072, source: 'osm' },
      { id: 'p2', name: 'ICA Too Close', category: 'ica', lat: 59.3142, lng: 18.0722, source: 'osm' },
      { id: 'p3', name: 'ICA Hornstull', category: 'ica', lat: 59.3155, lng: 18.034, source: 'osm' },
    ];
    const merged = buildFlybyStopsWithPois(baseStops, pois, 'en');
    expect(merged.map((s) => s.id)).toEqual(['overview', 'poi-p1', 'poi-p3']);
    expect(merged[1].titleEn).toBe('ICA Medis');
  });

  it('weaves all 7 featured tour highlight slots and deduplicates overlapping layer POIs', () => {
    const baseStops = [
      {
        id: 'overview',
        titleEn: 'Overview',
        titleSv: 'Översikt',
        captionEn: 'Cap',
        captionSv: 'Text',
        center: [18.071, 59.315] as [number, number],
        zoom: 16.3,
        pitch: 71,
        bearing: 145,
        durationMs: 14000,
        orbitDeltaBearing: 20,
      },
    ];
    const featured: FeaturedFlybyPoi[] = [
      { id: 'f1', slot: 'grocery', name: 'ICA Medis', category: 'ica', lat: 59.3144, lng: 18.0725, insideSuburb: true, source: 'osm' },
      { id: 'f2', slot: 'gym', name: 'SATS SoFo', category: 'gym', lat: 59.313, lng: 18.075, insideSuburb: true, source: 'osm' },
      { id: 'f3', slot: 'salon', name: 'Sax & Fön', category: 'salon', lat: 59.316, lng: 18.069, insideSuburb: true, source: 'osm' },
      { id: 'f4', slot: 'train_station', name: 'Medborgarplatsen', category: 'train_station', lat: 59.3142, lng: 18.0736, insideSuburb: true, source: 'fallback' },
      { id: 'f5', slot: 'park', name: 'Vitabergsparken', category: 'park', lat: 59.3118, lng: 18.088, insideSuburb: true, source: 'osm' },
      { id: 'f6', slot: 'museum', name: 'Stadsmuseet', category: 'museum_historic', lat: 59.3198, lng: 18.0706, insideSuburb: true, source: 'osm' },
      { id: 'f7', slot: 'culture', name: 'Tranströmerbiblioteket', category: 'library', lat: 59.3143, lng: 18.0721, insideSuburb: false, source: 'osm' },
    ];
    const layerPois: PoiItem[] = [
      { id: 'f1', name: 'ICA Medis', category: 'ica', lat: 59.3144, lng: 18.0725, source: 'osm' },
      { id: 'extra-1', name: 'Hornstull Coop', category: 'coop', lat: 59.3155, lng: 18.034, source: 'osm' },
    ];

    const merged = buildFlybyStopsWithPois(baseStops, layerPois, 'sv', featured);
    expect(merged).toHaveLength(9); // 1 base + 7 featured + 1 non-duplicate layer POI
    const cultureStop = merged.find((s) => s.id === 'poi-culture-f7');
    expect(cultureStop?.captionEn).toContain(getFeaturedSlotLabel('culture', 'en'));
    expect(cultureStop?.captionEn).toContain('Nearby area');
    expect(cultureStop?.captionSv).toContain(getFeaturedSlotLabel('culture', 'sv'));
    expect(cultureStop?.captionSv).toContain('Närliggande område');
  });

  it('builds a valid Google Earth 3D URL for suburb fallback', () => {
    expect(buildGoogleEarth3dUrl(59.315, 18.071)).toBe(
      'https://earth.google.com/web/@59.31500,18.07100,110a,1350d,35y,25h,60t,0r'
    );
  });

  it('computes heading-relative movement deltas and zoom-scaled speeds', () => {
    const start: [number, number] = [18.071, 59.315];
    const north = computeBearingMoveDelta(start, 0, 1, 0, 100);
    expect(north[1]).toBeGreaterThan(start[1]);
    expect(north[0]).toBeCloseTo(start[0], 6);

    const east = computeBearingMoveDelta(start, 90, 1, 0, 100);
    expect(east[0]).toBeGreaterThan(start[0]);
    expect(east[1]).toBeCloseTo(start[1], 6);

    const strafeRight = computeBearingMoveDelta(start, 0, 0, 1, 100);
    expect(strafeRight[0]).toBeGreaterThan(start[0]);

    const back = computeBearingMoveDelta(start, 0, -1, 0, 100);
    expect(back[1]).toBeLessThan(start[1]);

    expect(computeZoomScaledMoveSpeed(17, 1)).toBe(55);
    expect(computeZoomScaledMoveSpeed(15, 1)).toBeGreaterThan(computeZoomScaledMoveSpeed(18, 1));
  });

  it('keeps flybyManifest in sync with neighborhoods and public/3d/*.json bundles', () => {
    const validIds = new Set(NEIGHBORHOODS.map((n) => n.id));
    expect(FLYBY_BUILD_STATS.builtCount).toBe(AVAILABLE_3D_FLYBY_IDS.size);
    expect(AVAILABLE_3D_FLYBY_IDS.size).toBeGreaterThan(0);

    for (const id of AVAILABLE_3D_FLYBY_IDS) {
      expect(validIds.has(id)).toBe(true);
      const filePath = resolve(process.cwd(), 'public', '3d', `${id}.json`);
      expect(existsSync(filePath)).toBe(true);
      const raw = JSON.parse(readFileSync(filePath, 'utf8')) as {
        buildings?: unknown[];
        stops?: unknown[];
        featuredPois?: Array<{
          slot?: string;
          name?: string;
          lat?: number;
          lng?: number;
        }>;
      };
      expect(Array.isArray(raw.buildings) && raw.buildings.length).toBeGreaterThanOrEqual(15);
      expect(Array.isArray(raw.stops) && raw.stops.length).toBeGreaterThanOrEqual(1);
      expect(Array.isArray(raw.featuredPois) && raw.featuredPois.length).toBeGreaterThanOrEqual(5);
      for (const fp of raw.featuredPois ?? []) {
        expect(typeof fp.slot).toBe('string');
        expect(typeof fp.name).toBe('string');
        expect(Number.isFinite(fp.lat)).toBe(true);
        expect(Number.isFinite(fp.lng)).toBe(true);
      }
    }

    for (const skippedId of FLYBY_BUILD_STATS.skippedIds) {
      expect(AVAILABLE_3D_FLYBY_IDS.has(skippedId)).toBe(false);
    }
  });
});
