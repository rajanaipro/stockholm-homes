import { describe, expect, it } from 'vitest';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import { FALLBACK_POIS } from '../../data/fallbackPois';
import { SAMPLE_HOMES } from '../../data/sampleHomes';
import { SV_CONTENT_PACK } from '../../data/sv';
import { retrieveAssistantResponse, type RetrieverContext } from '../assistantRetriever';

const baseCtx = {
  office: CENTRALEN_DESTINATION,
  maxCommuteMinutes: 30,
  pois: FALLBACK_POIS,
  liveWeather: null,
  selectedNeighborhoodIds: [],
};

describe('assistantRetriever', () => {
  it('retrieves Hornstull station exits, platform, amenities, and syncs map/area card', () => {
    const res = retrieveAssistantResponse('Hornstull station exits & amenities', baseCtx);

    expect(res.matchedNeighborhoodId).toBe('hornstull');
    expect(res.matchedStationId).toBe('hornstull');
    expect(res.actions.focusNeighborhoodIds).toEqual(['hornstull']);
    expect(res.actions.highlightNeighborhoodId).toBe('hornstull');
    expect(res.instantAnswer).toContain('Hornstull');
    expect(res.facts.some((f) => f.title.includes('Station: Hornstull'))).toBe(true);
    expect(
      res.facts
        .flatMap((f) => f.items)
        .some((item) => item.includes('Hornstull Galleria'))
    ).toBe(true);
  });

  it('retrieves gyms near Alvik with typical opening hours and enables gym layer', () => {
    const res = retrieveAssistantResponse('Gyms near Alvik & opening hours', baseCtx);

    expect(res.matchedNeighborhoodId).toBe('alvik');
    expect(res.actions.enablePoiCategories).toContain('gym');
    expect(res.facts.some((f) => f.title.includes('Nearby POIs'))).toBe(true);
    expect(
      res.facts.flatMap((f) => f.items).some((item) => /Typical:/i.test(item))
    ).toBe(true);
  });

  it('folds Swedish diacritics and retrieves Vasastan parks & annual events', () => {
    const res = retrieveAssistantResponse('Vasastan parks and annual events', baseCtx);

    expect(res.matchedNeighborhoodId).toBe('vasastan');
    expect(res.instantAnswer).toMatch(/Vasaparken|Rörstrandsgatan/i);
  });

  it('inherits follow-up suburb context when no place name is repeated', () => {
    const res = retrieveAssistantResponse('What gyms are nearby?', {
      ...baseCtx,
      lastNeighborhoodId: 'liljeholmen',
    });

    expect(res.matchedNeighborhoodId).toBe('liljeholmen');
    expect(res.actions.enablePoiCategories).toContain('gym');
  });

  it('handles winter commute comparison across sheltered suburbs', () => {
    const res = retrieveAssistantResponse('Best winter commute suburbs', baseCtx);

    expect(res.actions.focusNeighborhoodIds?.length).toBeGreaterThanOrEqual(4);
    expect(res.instantAnswer).toMatch(/underground|indoor/i);
  });

  it('lists nearby tram, bus, and neighboring metro stations when asked what other stations are in Alvik', () => {
    const res = retrieveAssistantResponse('what other stations are in alvik?', baseCtx);

    expect(res.matchedNeighborhoodId).toBe('alvik');
    expect(res.actions.enablePoiCategories).toEqual(
      expect.arrayContaining(['train_station', 'tram_stop', 'bus_stop'])
    );
    const transitSection = res.facts.find((f) => f.title.includes('Other Stations & Transit Stops'));
    expect(transitSection).toBeDefined();
    const joined = transitSection!.items.join(' | ');
    expect(joined).toContain('Alvik Tram');
    expect(joined).toContain('Alvik Bus Terminal');
    expect(joined).toContain('Stora mossen');
  });

  it('answers "what are things to do in alvik?" with dining, culture, parks, and events instead of station exits', () => {
    const res = retrieveAssistantResponse('what are things to do in alvik?', baseCtx);

    expect(res.matchedNeighborhoodId).toBe('alvik');
    expect(res.instantAnswer).toMatch(/Things to do in Alvik/i);
    expect(res.instantAnswer).toMatch(/Sjöpaviljongen|Ulvsunda|Alviks strand/i);
    expect(res.instantAnswer).not.toMatch(/covered-surface platform/i);
    expect(res.facts[0].title).toBe('Suburb: Alvik (Green West)');
    expect(res.actions.enablePoiCategories).toEqual(
      expect.arrayContaining(['park', 'pub_restaurant', 'museum_historic'])
    );
  });

  it('retrieves Blue Line suburb and station details (Sundbyberg)', () => {
    const res = retrieveAssistantResponse('Sundbyberg station exits and parks', baseCtx);

    expect(res.matchedNeighborhoodId).toBe('sundbyberg');
    expect(res.matchedStationId).toBe('sundbybergs-centrum');
    expect(res.instantAnswer).toContain('Sundbybergs centrum');
    expect(res.instantAnswer).toContain('T10');
  });

  it('compares 3 named suburbs side by side and focuses them on the map', () => {
    const res = retrieveAssistantResponse('compare Alvik, Sundbyberg, and Hornstull', baseCtx);

    expect(res.actions.focusNeighborhoodIds).toHaveLength(3);
    expect(res.actions.focusNeighborhoodIds).toEqual(
      expect.arrayContaining(['alvik', 'sundbyberg', 'hornstull'])
    );
    expect(res.facts[0].title).toContain('Quick Comparison (3 suburbs)');
    expect(res.instantAnswer).toContain('Comparing 3 suburbs:');
  });

  it('compares filtered suburbs and caps comparison at max 10 suburbs', () => {
    const res = retrieveAssistantResponse('Compare these areas', {
      ...baseCtx,
      filteredNeighborhoodIds: [
        'vasastan',
        'kungsholmen',
        'ostermalm',
        'sodermalm',
        'hornstull',
        'alvik',
        'liljeholmen',
        'aspudden',
        'sundbyberg',
        'kista',
        'farsta',
        'blackeberg',
      ],
    });

    expect(res.actions.focusNeighborhoodIds).toHaveLength(10);
    expect(res.instantAnswer).toContain('top 10 of 12 areas');
  });

  it('prioritizes selected card over stale lastNeighborhoodId and keeps city-wide questions city-wide when unselected', () => {
    const selectedWins = retrieveAssistantResponse('Tell me about parks and events', {
      ...baseCtx,
      selectedNeighborhoodIds: ['alvik'],
      lastNeighborhoodId: 'vasastan',
    });
    expect(selectedWins.matchedNeighborhoodId).toBe('alvik');

    const cityWide = retrieveAssistantResponse('Best winter commute suburbs', {
      ...baseCtx,
      selectedNeighborhoodIds: [],
      lastNeighborhoodId: 'vasastan',
    });
    expect(cityWide.matchedNeighborhoodId).toBeUndefined();
    expect(cityWide.instantAnswer).toMatch(/underground/i);
  });

  it('matches short suburb aliases and 1-letter typos after unselecting cards', () => {
    const solna = retrieveAssistantResponse('Tell me about Solna', baseCtx);
    expect(solna.matchedNeighborhoodId).toBe('solna-centrum');

    const barkarby = retrieveAssistantResponse('What is Barkarby like?', baseCtx);
    expect(barkarby.matchedNeighborhoodId).toBe('barkarby');

    const typo = retrieveAssistantResponse('Tell me about vasatan', baseCtx);
    expect(typo.matchedNeighborhoodId).toBe('vasastan');

    const brommaGyms = retrieveAssistantResponse('any gyms in bromma', baseCtx);
    expect(brommaGyms.matchedNeighborhoodId).toBe('brommaplan');
    expect(brommaGyms.actions.enablePoiCategories).toContain('gym');
    expect(brommaGyms.instantAnswer).not.toMatch(/Try asking about/i);

    expect(retrieveAssistantResponse('gyms in sumpan', baseCtx).matchedNeighborhoodId).toBe('sundbyberg');
    expect(retrieveAssistantResponse('parks near arsta', baseCtx).matchedNeighborhoodId).toBe('enskede');
    expect(retrieveAssistantResponse('shopping in arenastaden', baseCtx).matchedNeighborhoodId).toBe('solna-centrum');
    expect(retrieveAssistantResponse('things to do in saltsjobaden', baseCtx).matchedNeighborhoodId).toBe('nacka');
    expect(retrieveAssistantResponse('cafes in sofo', baseCtx).matchedNeighborhoodId).toBe('sodermalm');
    expect(retrieveAssistantResponse('commute from flemingsberg', baseCtx).matchedNeighborhoodId).toBe('flemingsberg');
  });

  it('answers Swedish queries in Swedish with native Swedish links', () => {
    const svCtx: RetrieverContext = {
      ...baseCtx,
      lang: 'sv',
      svContent: SV_CONTENT_PACK,
    };

    const gymRes = retrieveAssistantResponse('Finns det gym i Alvik?', svCtx);
    expect(gymRes.matchedNeighborhoodId).toBe('alvik');
    expect(gymRes.instantAnswer).toMatch(/Närliggande platser:/);
    expect(gymRes.facts.some((f) => f.title.startsWith('Område: Alvik'))).toBe(true);

    const cmpRes = retrieveAssistantResponse('Jämför Vasastan och Södermalm', svCtx);
    expect(cmpRes.actions.focusNeighborhoodIds).toEqual(
      expect.arrayContaining(['vasastan', 'sodermalm'])
    );
    expect(cmpRes.instantAnswer).toContain('Jämför 2 områden:');

    const todoRes = retrieveAssistantResponse('Vad kan man göra i Hornstull?', svCtx);
    expect(todoRes.instantAnswer).toContain('Att göra i Hornstull:');
    const suburbSec = todoRes.facts.find((f) => f.title.includes('Hornstull'));
    expect(suburbSec?.links?.some((l) => l.url.includes('qasa.se/se/'))).toBe(true);
  });

  it('searches cached legend data for safety score methodology and transit symbols, cross-referencing areas', () => {
    const safetyRes = retrieveAssistantResponse(
      'How are safety scores calculated and what does above-average mean?',
      baseCtx
    );
    expect(safetyRes.instantAnswer).toContain('Trygghetsmätningen');
    expect(safetyRes.instantAnswer).toContain('Active Urban & Transit');
    expect(safetyRes.actions.focusNeighborhoodIds?.length).toBeGreaterThan(0);
    expect(
      safetyRes.facts.some((f) => f.title.includes('Safety Scores & Cross-Referenced Suburbs'))
    ).toBe(true);

    const transitRes = retrieveAssistantResponse(
      'What do the transit legend symbols T J L B F mean?',
      baseCtx
    );
    expect(transitRes.instantAnswer).toContain('Tunnelbana');
    expect(transitRes.instantAnswer).toContain('Järnväg');
    expect(transitRes.instantAnswer).toContain('Lokalbanor');
    expect(transitRes.facts.some((f) => f.title.includes('Transit Legend Symbols'))).toBe(true);
  });

  it('answers shortlist questions, filters by parking/balcony, cross-references cached POIs, and supports Swedish + notes', () => {
    const shortlistCtx: RetrieverContext = {
      ...baseCtx,
      homes: SAMPLE_HOMES,
    };

    const compareRes = retrieveAssistantResponse('Compare my shortlisted homes', shortlistCtx);
    expect(compareRes.actions.focusHomeIds).toHaveLength(3);
    expect(compareRes.llmContext).toContain('Södermalm 2:a (Samtrygg)');
    expect(compareRes.llmContext).toContain('Årstadal Duplex (Qasa)');
    expect(compareRes.llmContext).toContain('Vasastan 2-Room (Residensportalen)');

    const parkingRes = retrieveAssistantResponse(
      'Which of my saved homes have parking and a balcony?',
      shortlistCtx
    );
    expect(parkingRes.actions.focusHomeIds).toEqual(
      expect.arrayContaining(['sample-samtrygg', 'sample-qasa'])
    );
    expect(parkingRes.actions.focusHomeIds).not.toContain('sample-residensportalen');

    const gymRes = retrieveAssistantResponse(
      'Which saved home is closest to a gym?',
      shortlistCtx
    );
    expect(gymRes.actions.enablePoiCategories).toContain('gym');
    expect(gymRes.facts.some((f) => f.title.includes('Nearest Cached Amenities'))).toBe(true);

    const notesRes = retrieveAssistantResponse(
      'What are my notes on Årstadal Duplex?',
      shortlistCtx
    );
    expect(notesRes.instantAnswer).toContain('Two sunny terraces');

    const svCheapest = retrieveAssistantResponse(
      'Vilken av mina sparade bostäder är billigast?',
      { ...shortlistCtx, lang: 'sv', svContent: SV_CONTENT_PACK }
    );
    expect(svCheapest.instantAnswer).toContain('18');
    expect(svCheapest.instantAnswer).toContain('Södermalm 2:a (Samtrygg)');
  });
});
