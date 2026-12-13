import { describe, expect, it, vi } from 'vitest';
import { NEIGHBORHOOD_EXTRAS } from '../../data/neighborhoodExtras';
import { NEIGHBORHOODS } from '../../data/neighborhoods';
import { OFFICIAL_CITATIONS, RENTAL_SITES } from '../../data/resources';
import { STATION_DETAILS } from '../../data/stationDetails';
import { SV_CONTENT_PACK } from '../../data/sv';
import { loadAllCachedPois, saveCachedSourcePois } from '../../lib/dataCache';
import { fetchWikipediaStockholmPois } from '../../lib/externalPoiSources';
import { detectInitialLanguage, LANGUAGE_STORAGE_KEY } from '../LanguageContext';
import { TRANSLATIONS, translate } from '../translations';

function extractPlaceholders(text: string): string[] {
  return Array.from(text.matchAll(/\{\{(\w+)\}\}/g))
    .map((m) => m[1])
    .sort();
}

describe('i18n translations & Swedish data pack completeness', () => {
  it('has identical translation keys and placeholders in en and sv', () => {
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    const svKeys = Object.keys(TRANSLATIONS.sv).sort();
    expect(svKeys).toEqual(enKeys);

    for (const key of enKeys) {
      const enVal = TRANSLATIONS.en[key as keyof typeof TRANSLATIONS.en];
      const svVal = TRANSLATIONS.sv[key as keyof typeof TRANSLATIONS.sv];
      expect(svVal.trim().length, `Empty sv value for ${key}`).toBeGreaterThan(0);
      expect(extractPlaceholders(svVal), `Placeholder mismatch for ${key}`).toEqual(
        extractPlaceholders(enVal)
      );
    }

    expect(translate('sv', 'tabs.areas', { count: 72 })).toBe('Stadsdelar (72)');
  });

  it('covers 100% of all 72 suburbs, 72 extras, and 88 stations in Swedish packs', () => {
    for (const hood of NEIGHBORHOODS) {
      expect(
        SV_CONTENT_PACK.neighborhoods[hood.id],
        `Missing SV neighborhood patch for ${hood.id}`
      ).toBeDefined();
    }
    for (const hoodId of Object.keys(NEIGHBORHOOD_EXTRAS)) {
      expect(
        SV_CONTENT_PACK.neighborhoodExtras[hoodId],
        `Missing SV neighborhood extras for ${hoodId}`
      ).toBeDefined();
    }
    for (const stationId of Object.keys(STATION_DETAILS)) {
      expect(
        SV_CONTENT_PACK.stationDetails[stationId],
        `Missing SV station detail for ${stationId}`
      ).toBeDefined();
    }

    expect(SV_CONTENT_PACK.rentalSites).toHaveLength(RENTAL_SITES.length);
    expect(SV_CONTENT_PACK.officialCitations).toHaveLength(OFFICIAL_CITATIONS.length);

    for (const item of [...SV_CONTENT_PACK.rentalSites, ...SV_CONTENT_PACK.officialCitations]) {
      expect(item.url).not.toContain('translate.google.com');
    }
  });

  it('auto-detects Swedish from browser and respects localStorage override', () => {
    window.localStorage.clear();
    vi.stubGlobal('navigator', { languages: ['sv-SE', 'en-US'], language: 'sv-SE' });
    expect(detectInitialLanguage()).toBe('sv');

    vi.stubGlobal('navigator', { languages: ['en-US'], language: 'en-US' });
    expect(detectInitialLanguage()).toBe('en');

    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'sv');
    expect(detectInitialLanguage()).toBe('sv');

    vi.unstubAllGlobals();
  });

  it('fetches and caches sv.wikipedia.org landmarks separately for Swedish mode', async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        query: {
          geosearch: [
            {
              pageid: 12345,
              title: 'Stockholms stadshus',
              lat: 59.3275,
              lon: 18.0549,
            },
          ],
        },
      }),
    }) as unknown as typeof fetch;

    const svItems = await fetchWikipediaStockholmPois(fetcher, undefined, 0, 'sv');
    expect(fetcher).toHaveBeenCalled();
    expect(String((fetcher as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain(
      'https://sv.wikipedia.org/w/api.php'
    );
    expect(svItems[0].id).toBe('wiki-sv-12345');
    expect(svItems[0].website).toBe('https://sv.wikipedia.org/?curid=12345');

    await saveCachedSourcePois('wikipedia_sv', svItems);
    const loadedSv = await loadAllCachedPois('sv');
    expect(loadedSv.some((p) => p.id === 'wiki-sv-12345')).toBe(true);
  });
});
