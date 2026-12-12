import { describe, expect, it } from 'vitest';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import { NEIGHBORHOODS } from '../../data/neighborhoods';
import { ASSUMED_HOME_TO_TRANSIT_MINUTES } from '../../types';
import {
  filterNeighborhoods,
  getDirectToCentralenInfo,
} from '../areaFilters';

describe('Pendeltåg (Commuter Rail), 10-min walk & leg-by-leg hops', () => {
  it('computes direct Pendeltåg train times, 10m walk, and stop counts to T-Centralen', () => {
    const expectations = [
      { id: 'alvsjo', train: 9, stops: 3 },
      { id: 'spanga', train: 12, stops: 3 },
      { id: 'sollentuna', train: 16, stops: 5 },
      { id: 'flemingsberg', train: 18, stops: 6 },
      { id: 'vega', train: 22, stops: 7 },
      { id: 'nynashamn', train: 59, stops: 12 },
    ];

    for (const exp of expectations) {
      const hood = NEIGHBORHOODS.find((h) => h.id === exp.id);
      expect(hood, `Missing suburb ${exp.id}`).toBeDefined();
      const info = getDirectToCentralenInfo(hood!);
      expect(info.walkMinutes).toBe(ASSUMED_HOME_TO_TRANSIT_MINUTES);
      expect(info.trainMinutes).toBe(exp.train);
      expect(info.totalMinutes).toBe(ASSUMED_HOME_TO_TRANSIT_MINUTES + exp.train);
      expect(info.stopsCount).toBe(exp.stops);
      expect(info.transfersCount).toBe(0);
      expect(info.legs).toHaveLength(2);
      expect(info.legs[0].kind).toBe('walk');
      expect(info.legs[1].kind).toBe('ride');
      expect(info.legs.reduce((sum, l) => sum + l.minutes, 0)).toBe(info.totalMinutes);
    }
  });

  it('guarantees every suburb uses 10m walk to first transit (no 85m walks)', () => {
    const results = filterNeighborhoods({
      search: '',
      lineFilter: 'all',
      office: CENTRALEN_DESTINATION,
      maxCommuteMinutes: 60,
    });

    expect(results.length).toBe(NEIGHBORHOODS.length);
    for (const item of results) {
      expect(item.directCentralen.walkMinutes).toBe(10);
      expect(item.directCentralen.legs.reduce((sum, l) => sum + l.minutes, 0)).toBe(
        item.directCentralen.totalMinutes
      );
      expect(item.commute.walkToStationMinutes).toBeLessThanOrEqual(10);
    }
  });

  it('routes Greater Stockholm feeder suburbs via real SL interchanges without long walks', () => {
    const feederExpectations = [
      { id: 'nacka', via: 'Slussen' },
      { id: 'lidingo', via: 'Ropsten' },
      { id: 'taby', via: 'Tekniska högskolan' },
      { id: 'tyreso', via: 'Gullmarsplan' },
    ];

    for (const exp of feederExpectations) {
      const hood = NEIGHBORHOODS.find((h) => h.id === exp.id);
      expect(hood).toBeDefined();
      const info = getDirectToCentralenInfo(hood!);
      expect(info.transfersCount).toBe(1);
      expect(info.transferStation?.name).toBe(exp.via);
      expect(info.legs.map((l) => l.kind)).toEqual(['walk', 'ride', 'transfer', 'ride']);
      expect(info.legs[2].minutes).toBe(5);
      expect(info.legs.reduce((sum, l) => sum + l.minutes, 0)).toBe(info.totalMinutes);
    }
  });

  it('filters Commuter Rail corridor accurately (26 suburbs) and excludes non-rail Greater Stockholm', () => {
    const commuter = filterNeighborhoods({
      search: '',
      selectedCorridors: ['Commuter Rail'],
      lineFilter: 'all',
      office: CENTRALEN_DESTINATION,
      maxCommuteMinutes: 60,
    });
    const ids = new Set(commuter.map((c) => c.hood.id));
    expect(commuter.length).toBe(26);
    expect(ids.has('alvsjo')).toBe(true);
    expect(ids.has('sollentuna')).toBe(true);
    expect(ids.has('nynashamn')).toBe(true);
    expect(ids.has('nacka')).toBe(false);
    expect(ids.has('lidingo')).toBe(false);
    expect(ids.has('taby')).toBe(false);
    expect(ids.has('tyreso')).toBe(false);
  });

  it('matches new Pendeltåg suburbs with diacritic-free queries', () => {
    const queries = ['arstaberg', 'alvsjo', 'spanga', 'marsta', 'nynashamn', 'barkarby'];
    for (const q of queries) {
      const hits = filterNeighborhoods({
        search: q,
        lineFilter: 'all',
        office: CENTRALEN_DESTINATION,
        maxCommuteMinutes: 60,
      });
      expect(hits.length, `No hits for "${q}"`).toBeGreaterThanOrEqual(1);
    }
  });
});
