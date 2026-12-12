import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MAX_COMMUTE_MINUTES,
  WINTER_WALK_WARNING_MINUTES,
  WALK_SPEED_KMH,
  WALK_DETOUR_FACTOR,
  TRANSFER_PENALTY_MINUTES,
} from '../types';

describe('domain constants', () => {
  it('matches spec commute constants', () => {
    expect(DEFAULT_MAX_COMMUTE_MINUTES).toBe(30);
    expect(WINTER_WALK_WARNING_MINUTES).toBe(10);
    expect(WALK_SPEED_KMH).toBe(4.5);
    expect(WALK_DETOUR_FACTOR).toBe(1.25);
    expect(TRANSFER_PENALTY_MINUTES).toBe(3);
  });
});
