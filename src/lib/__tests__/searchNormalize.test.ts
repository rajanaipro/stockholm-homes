import { describe, expect, it } from 'vitest';
import { FALLBACK_POIS } from '../../data/fallbackPois';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import { SV_CONTENT_PACK } from '../../data/sv';
import { filterNeighborhoods } from '../areaFilters';
import { retrieveAssistantResponse } from '../assistantRetriever';
import { expandQueryVariants, foldDiacritics } from '../searchNormalize';

const baseCtx = {
  office: CENTRALEN_DESTINATION,
  maxCommuteMinutes: 60,
  pois: FALLBACK_POIS,
  liveWeather: null,
  selectedNeighborhoodIds: [],
};

describe('searchNormalize — diacritics, digraphs & transit synonyms', () => {
  it('folds Swedish/European diacritics and S:t abbreviations cleanly', () => {
    expect(foldDiacritics('Södermalm')).toBe('sodermalm');
    expect(foldDiacritics('Östermalm')).toBe('ostermalm');
    expect(foldDiacritics('Täby')).toBe('taby');
    expect(foldDiacritics('Lidingö')).toBe('lidingo');
    expect(foldDiacritics('S:t Eriksplan')).toBe('st eriksplan');
    expect(foldDiacritics('Tvärbanan')).toBe('tvarbanan');
    expect(foldDiacritics('Pendeltåg')).toBe('pendeltag');
  });

  it('expands ASCII digraphs (ae/oe/aa) into folded variants', () => {
    expect(expandQueryVariants('Soedermalm')).toEqual(['soedermalm', 'sodermalm']);
    expect(expandQueryVariants('Taeby')).toEqual(['taeby', 'taby']);
    expect(expandQueryVariants('Oestermalm')).toEqual(['oestermalm', 'ostermalm']);
    expect(expandQueryVariants('Lidingoe')).toEqual(['lidingoe', 'lidingo']);
  });

  it('filters suburbs in top search ignoring diacritics, digraphs, and transit synonyms', () => {
    const searchIds = (query: string) =>
      filterNeighborhoods({
        search: query,
        lineFilter: 'all',
        office: CENTRALEN_DESTINATION,
        maxCommuteMinutes: 60,
      }).map((i) => i.hood.id);

    expect(searchIds('Sodermalm')).toContain('sodermalm');
    expect(searchIds('Soedermalm')).toContain('sodermalm');
    expect(searchIds('Taby')).toContain('taby');
    expect(searchIds('Taeby')).toContain('taby');
    expect(searchIds('Vallingby')).toContain('vallingby');
    expect(searchIds('Skarholmen')).toContain('skarholmen');
    expect(searchIds('Sumpan')).toContain('sundbyberg');
    expect(searchIds('Bagis')).toContain('bagarmossen');
    expect(searchIds('St Eriksplan')).toContain('vasastan');
    expect(searchIds('Sankt Eriksplan')).toContain('vasastan');
    expect(searchIds('KTH')).toContain('ostermalm');
    expect(searchIds('Tvarbanan')).toContain('alvik');
    expect(searchIds('Norrmalm')).toContain('norrmalm');
    expect(searchIds('Hotorget')).toContain('norrmalm');
    expect(searchIds('Sergels torg')).toContain('norrmalm');
    expect(searchIds('T-Centralen')).toContain('norrmalm');
    expect(searchIds('Gamla Stan')).toContain('gamla-stan');
    expect(searchIds('Old Town')).toContain('gamla-stan');
  });

  it('resolves Ask AI suburbs and stations via diacritic-free, digraph, and synonym queries', () => {
    const soedermalm = retrieveAssistantResponse('Tell me about Soedermalm', baseCtx);
    expect(soedermalm.matchedNeighborhoodId).toBe('sodermalm');

    const taeby = retrieveAssistantResponse('What is Taeby like?', baseCtx);
    expect(taeby.matchedNeighborhoodId).toBe('taby');

    const stEriksplan = retrieveAssistantResponse('St Eriksplan exits', baseCtx);
    expect(stEriksplan.matchedStationId).toBe('st-eriksplan');

    const sanktEriksplan = retrieveAssistantResponse('Sankt Eriksplan exits', baseCtx);
    expect(sanktEriksplan.matchedStationId).toBe('st-eriksplan');

    const kth = retrieveAssistantResponse('KTH station exits', baseCtx);
    expect(kth.matchedStationId).toBe('tekniska-hogskolan');

    const kungsanSv = retrieveAssistantResponse('Kungsan utgångar', {
      ...baseCtx,
      lang: 'sv',
      svContent: SV_CONTENT_PACK,
    });
    expect(kungsanSv.matchedStationId).toBe('kungstradgarden');
    expect(kungsanSv.instantAnswer).toContain('Kungsträdgården');
  });
});
