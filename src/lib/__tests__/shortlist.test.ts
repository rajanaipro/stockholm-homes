import { describe, expect, it } from 'vitest';
import { SAMPLE_HOMES } from '../../data/sampleHomes';
import {
  decodeSharePayload,
  detectListingSource,
  encodeSharePayload,
  mergeShortlists,
  parseShortlistJson,
  sanitizeHttpUrl,
} from '../shortlist';

describe('shortlist storage, URL detection, and safe share links', () => {
  it('detectListingSource identifies major Swedish rental platforms', () => {
    expect(detectListingSource('https://qasa.se/p2/en/home/123')).toBe('Qasa');
    expect(detectListingSource('https://bostad.blocket.se/p2/en/home/456')).toBe('Blocket Bostad');
    expect(detectListingSource('https://www.samtrygg.se/RentalObject/NewShow/1')).toBe('Samtrygg');
    expect(detectListingSource('https://www.hemnet.se/bostad/1')).toBe('Hemnet');
    expect(detectListingSource('https://bostad.stockholm.se/en/123')).toBe('Bostadsförmedlingen');
    expect(detectListingSource('https://www.homeq.se/lagenhet/1')).toBe('HomeQ');
    expect(detectListingSource('https://example.com/flat')).toBe('Other');
    expect(detectListingSource('')).toBe('Manual');
  });

  it('encodeSharePayload / decodeSharePayload round-trips homes, commute limit, and office', () => {
    const hash = encodeSharePayload({
      homes: SAMPLE_HOMES,
      maxCommuteMinutes: 25,
      office: { name: 'Custom HQ', address: 'Odenplan', lat: 59.3429, lng: 18.0497 },
    });
    const decoded = decodeSharePayload(`#share=${hash}`);
    expect(decoded?.homes).toHaveLength(SAMPLE_HOMES.length);
    expect(decoded?.maxCommuteMinutes).toBe(25);
    expect(decoded?.office?.name).toBe('Custom HQ');
  });

  it('corrupt share hash or invalid JSON returns null without throwing (Review Focus #5)', () => {
    expect(decodeSharePayload('#share=not_valid_compressed_data!!!')).toBeNull();
    expect(decodeSharePayload('')).toBeNull();
    expect(parseShortlistJson('{bad json')).toBeNull();
    expect(parseShortlistJson('{"not": "an array"}')).toBeNull();
  });

  it('mergeShortlists deduplicates matching URLs without overwriting existing notes (Review Focus #5)', () => {
    const existing = [{ ...SAMPLE_HOMES[0], notes: 'My custom note' }];
    const incoming = [{ ...SAMPLE_HOMES[0], notes: 'Shared note' }, SAMPLE_HOMES[1]];
    const { merged, addedCount } = mergeShortlists(existing, incoming);
    expect(merged).toHaveLength(2);
    expect(addedCount).toBe(1);
    expect(merged[0].notes).toBe('My custom note');
  });

  it('sanitizeHttpUrl blocks javascript: and data: URLs and detectListingSource checks hostname', () => {
    expect(sanitizeHttpUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeHttpUrl('https://qasa.se/p2/en/home/123')).toBe('https://qasa.se/p2/en/home/123');
    expect(detectListingSource('https://evil.example/?q=qasa.se')).toBe('Other');
    expect(detectListingSource("javascript:alert('qasa.se')")).toBe('Manual');
  });

  it('handles partial home JSON missing url safely and prevents duplicate id collisions on merge', () => {
    const partialJson = JSON.stringify([
      { id: SAMPLE_HOMES[0].id, title: 'Different Home', lat: 59.35, lng: 18.08 },
    ]);
    const parsed = parseShortlistJson(partialJson);
    expect(parsed).toHaveLength(1);
    expect(parsed![0].url).toBe('');

    const { merged, addedCount } = mergeShortlists([SAMPLE_HOMES[0]], parsed!);
    expect(addedCount).toBe(1);
    expect(merged).toHaveLength(2);
    expect(merged[0].id).not.toBe(merged[1].id);
  });
});
