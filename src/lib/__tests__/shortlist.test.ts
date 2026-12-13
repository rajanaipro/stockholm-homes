import { describe, expect, it } from 'vitest';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import { SAMPLE_HOMES } from '../../data/sampleHomes';
import {
  extractPropertyListing,
  hasExtractedFeatures,
  parseListingWithRegex,
} from '../listingExtractor';
import {
  buildGoogleStreetViewUrl,
  buildShortlistPrintHtml,
  decodeSharePayload,
  detectListingSource,
  encodeSharePayload,
  exportShortlistCsv,
  exportShortlistTsv,
  getHomeDisplayName,
  loadShortlist,
  mergeShortlists,
  parseShortlistJson,
  resolveTransitLinkOrigin,
  sanitizeHttpUrl,
} from '../shortlist';

describe('shortlist storage, URL detection, and safe share links', () => {
  it('detectListingSource identifies major Swedish rental platforms', () => {
    expect(detectListingSource('https://qasa.se/p2/en/home/123')).toBe('Qasa');
    expect(detectListingSource('https://qasa.com/se/en/home/1518483')).toBe('Qasa');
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

describe('bilingual listing extraction and graceful degradation', () => {
  it('parses Swedish Qasa/Samtrygg listing details including parking, floor, balcony, and elevator', () => {
    const rawText = `
      Ljus 2:a på Storgatan 14, Solna
      Hyra: 16 500 kr/mån • 54 kvm • 2 rum • Våning 4
      Balkong finns, hiss finns, garageplats med laddbox ingår.
      Möblerad • Förstahand • Inflytt 2026-09-01
    `;
    const parsed = parseListingWithRegex('https://qasa.se/p2/sv/home/solna-2a', rawText);
    expect(parsed.sourceSite).toBe('Qasa');
    expect(parsed.rentSek).toBe(16500);
    expect(parsed.sizeSqm).toBe(54);
    expect(parsed.rooms).toBe(2);
    expect(parsed.floor).toBe('4');
    expect(parsed.hasBalcony).toBe(true);
    expect(parsed.hasElevator).toBe(true);
    expect(parsed.hasParking).toBe(true);
    expect(parsed.furnished).toBe('furnished');
    expect(parsed.contractType).toBe('First-hand');
    expect(parsed.suburbId).toBe('solna-centrum');
    expect(hasExtractedFeatures(parsed)).toBe(true);
  });

  it('parses English Hemnet sale listing and enriches suburb coords + safety tier', async () => {
    const rawText = `
      Bright apartment at Ringvägen 82, Södermalm
      Asking price: 4 250 000 kr • 48 sqm • 2 rooms • Floor 3 • Balcony • Elevator • Parking available
    `;
    const extracted = await extractPropertyListing({
      url: 'https://www.hemnet.se/bostad/lagenhet-2rum-sodermalm-123',
      rawText,
      lang: 'en',
      fetchFn: (async () => ({ ok: false })) as unknown as typeof fetch,
    });
    expect(extracted.sourceSite).toBe('Hemnet');
    expect(extracted.listingMode).toBe('buy');
    expect(extracted.askingPriceSek).toBe(4250000);
    expect(extracted.sizeSqm).toBe(48);
    expect(extracted.rooms).toBe(2);
    expect(extracted.hasParking).toBe(true);
    expect(extracted.suburbId).toBe('sodermalm');
    expect(extracted.safetyTier).toBeDefined();
    expect(extracted.lat).toBeGreaterThan(59);
    expect(extracted.lng).toBeGreaterThan(17.5);
  });

  it('gracefully degrades without throwing on empty/malformed input or throwing fetchFn', async () => {
    const emptyResult = await extractPropertyListing({
      url: 'not-a-valid-url',
      rawText: '',
    });
    expect(emptyResult.extractionSource).toBe('manual');
    expect(emptyResult.locationSource).toBe('none');
    expect(hasExtractedFeatures(emptyResult)).toBe(false);

    const unparseableResult = await extractPropertyListing({
      url: 'not-a-valid-url',
      rawText: 'no numbers or address here',
    });
    expect(unparseableResult.locationSource).toBe('none');
    expect(unparseableResult.rentSek).toBeUndefined();

    const throwingFetch = (async () => {
      throw new Error('Network offline');
    }) as unknown as typeof fetch;

    const partialResult = await extractPropertyListing({
      url: 'https://www.samtrygg.se/RentalObject/NewShow/999',
      rawText: 'Rent 18 000 SEK/mo in Täby',
      fetchFn: throwingFetch,
    });
    expect(partialResult.rentSek).toBe(18000);
    expect(partialResult.suburbId).toBe('taby');
    expect(partialResult.sizeSqm).toBeUndefined();
    expect(partialResult.hasParking).toBeUndefined();
    expect(partialResult.locationSource).toBe('suburb-center');
  });

  it('extracts closest transit station and specs from URL only, and resolves 1st/2nd preference transit origin', async () => {
    const urlOnly = await extractPropertyListing({
      url: 'https://qasa.se/p2/sv/home/2rum-54kvm-telefonplan?monthlyCost=16500',
      lang: 'sv',
      fetchFn: (async () => ({ ok: false })) as unknown as typeof fetch,
    });
    expect(urlOnly.closestTransitName).toBe('Telefonplan');
    expect(urlOnly.locationSource).toBe('transit-station');
    expect(urlOnly.rooms).toBe(2);
    expect(urlOnly.sizeSqm).toBe(54);
    expect(urlOnly.rentSek).toBe(16500);

    // 1st preference: exact pin (pin / url-coords / geocoded)
    const pinOrigin = resolveTransitLinkOrigin({
      lat: 59.301,
      lng: 18.005,
      locationSource: 'pin',
      closestTransitLat: 59.2983,
      closestTransitLng: 17.9972,
    });
    expect(pinOrigin).toEqual({ lat: 59.301, lng: 18.005 });

    // 2nd preference: closest transit station when locationSource is suburb-center or transit-station
    const transitOrigin = resolveTransitLinkOrigin({
      lat: 59.31,
      lng: 18.02,
      locationSource: 'suburb-center',
      closestTransitLat: 59.2983,
      closestTransitLng: 17.9972,
    });
    expect(transitOrigin).toEqual({ lat: 59.2983, lng: 17.9972 });
  });

  it('extracts full Samtrygg listing details from live-fetched markdown and detects Qasa anti-bot checkpoint', async () => {
    const samtryggMarkdown = [
      'Title: 2 rum på Tjärhovsgatan, Stockholm | Samtrygg',
      'URL Source: https://www.samtrygg.se/object/ujmrvj9q756statt6mbx/stockholm/stockholm/tjarhovsgatan-35/2-rok',
      '# Södermalm - 2rok - 5mån - 18 745 kr/mån',
      'Tjärhovsgatan 35, 116 28 Stockholm',
      '18 745 kr/mån · inkl. serviceavgift, el & bredband',
      'Boendeform Bostadsrätt',
      'Möblering Möblerad',
      'Storlek 66 m²',
      'Rum 2',
      'Våning 5',
      'Från 1 jan. 2027',
      'Hiss',
      'Balkong/uteplats',
      'Parkeringsplats — tillgängligt mot kostnad',
      'https://www.google.com/maps?q=59.3162148,18.0842699',
    ].join('\n');

    const samtryggFetch = (async () => ({
      ok: true,
      status: 200,
      text: async () => samtryggMarkdown,
    })) as unknown as typeof fetch;

    const samtryggResult = await extractPropertyListing({
      url: 'https://www.samtrygg.se/object/ujmrvj9q756statt6mbx/stockholm/stockholm/tjarhovsgatan-35/2-rok',
      fetchFn: samtryggFetch,
    });
    expect(samtryggResult.sourceSite).toBe('Samtrygg');
    expect(samtryggResult.listingMode).toBe('rent');
    expect(samtryggResult.title).toBe('Södermalm - 2rok - 5mån - 18 745 kr/mån');
    expect(samtryggResult.address).toBe('Tjärhovsgatan 35, 116 28 Stockholm');
    expect(samtryggResult.rentSek).toBe(18745);
    expect(samtryggResult.sizeSqm).toBe(66);
    expect(samtryggResult.rooms).toBe(2);
    expect(samtryggResult.floor).toBe('5');
    expect(samtryggResult.hasElevator).toBe(true);
    expect(samtryggResult.hasBalcony).toBe(true);
    expect(samtryggResult.hasParking).toBe(true);
    expect(samtryggResult.furnished).toBe('furnished');
    expect(samtryggResult.moveInDate).toBe('1 jan. 2027');
    expect(samtryggResult.lat).toBeCloseTo(59.3162148, 5);
    expect(samtryggResult.lng).toBeCloseTo(18.0842699, 5);
    expect(samtryggResult.locationSource).toBe('url-coords');

    const qasaBlockedFetch = (async () => ({
      ok: true,
      status: 200,
      text: async () =>
        'Title: Vercel Security Checkpoint\nWarning: Target URL returned error 429: Too Many Requests\nVercel Security Checkpoint',
    })) as unknown as typeof fetch;

    const qasaResult = await extractPropertyListing({
      url: 'https://qasa.com/se/en/home/1518483',
      fetchFn: qasaBlockedFetch,
    });
    expect(qasaResult.sourceSite).toBe('Qasa');
    expect(qasaResult.pageFetchBlocked).toBe(true);
    expect(qasaResult.extractionSource).toBe('manual');
    expect(hasExtractedFeatures(qasaResult)).toBe(false);
  });

  it('extracts monthly rent accurately with commas, narrow NBSP, currency prefixes, and ignores service fees or years', () => {
    const commaAndServiceFee = parseListingWithRegex(
      'https://www.samtrygg.se/object/abc/stockholm/tjarhovsgatan-35/2-rok',
      'Hyra 2027\nserviceavgift 1 401 kr\n18,745 kr/mo · incl. electricity'
    );
    expect(commaAndServiceFee.rentSek).toBe(18745);
    expect(commaAndServiceFee.listingMode).toBe('rent');

    const narrowNbsp = parseListingWithRegex(
      'https://www.samtrygg.se/object/abc/stockholm/tjarhovsgatan-35/2-rok',
      'Boendeform Bostadsrätt\n18\u202F745 kr/mån'
    );
    expect(narrowNbsp.rentSek).toBe(18745);
    expect(narrowNbsp.listingMode).toBe('rent');

    const currencyPrefix = parseListingWithRegex(
      'https://qasa.com/se/en/home/1518483',
      'SEK 24,951 / month\nService fee SEK 1,401'
    );
    expect(currencyPrefix.rentSek).toBe(24951);
  });

  it('flags dead/removed 404 or soft-404 pages without extracting similar listings and preserves customName/Not available', async () => {
    const http404Fetch = (async () => ({
      ok: false,
      status: 404,
      text: async () => 'Not Found',
    })) as unknown as typeof fetch;

    const dead404 = await extractPropertyListing({
      url: 'https://www.samtrygg.se/object/dead-id/stockholm/tjarhovsgatan-35/2-rok',
      fetchFn: http404Fetch,
    });
    expect(dead404.pageNotFound).toBe(true);
    expect(dead404.rentSek).toBeUndefined();

    const soft404Fetch = (async () => ({
      ok: true,
      status: 200,
      text: async () =>
        'Bostaden är uthyrd.\nLiknande bostäder i närheten: 29 000 kr/mån 85 m²',
    })) as unknown as typeof fetch;

    const softDead = await extractPropertyListing({
      url: 'https://qasa.com/se/en/home/9999999',
      fetchFn: soft404Fetch,
    });
    expect(softDead.pageNotFound).toBe(true);
    expect(softDead.rentSek).toBeUndefined();
    expect(softDead.sizeSqm).toBeUndefined();

    expect(
      getHomeDisplayName({ title: 'Tjärhovsgatan 35', customName: 'Sunny Södermalm 2:a' })
    ).toBe('Sunny Södermalm 2:a');
    expect(getHomeDisplayName({ title: 'Tjärhovsgatan 35' })).toBe('Tjärhovsgatan 35');

    const parsed = parseShortlistJson(
      JSON.stringify([
        {
          id: 'h-unavail',
          title: 'Old Listing',
          customName: 'My Fav Flat',
          lat: 59.316,
          lng: 18.084,
          status: 'Not available',
        },
      ])
    );
    expect(parsed).toHaveLength(1);
    expect(parsed![0].customName).toBe('My Fav Flat');
    expect(parsed![0].status).toBe('Not available');
  });

  it('extracts Residensportalen listing fields and includes 3 real samples from Samtrygg, Qasa, and Residensportalen', async () => {
    const residensMarkdown = [
      '# Norrmalm-Vasastan, 2 rooms (57 m²)',
      'Address: Sigtunagatan',
      'Living area 57',
      'Number of rooms 2',
      'Floor 2',
      'Monthly Rent 22,500',
      'Furnishing Furnished',
      'Available between 2027-02-01 to 2028-02-01',
      'Balcony',
    ].join('\n');

    const res = await extractPropertyListing({
      url: 'https://www.residensportalen.com/object/stockholm/stockholm/norrmalm-vasastan/30903/',
      fetchFn: (async () => ({
        ok: true,
        status: 200,
        text: async () => residensMarkdown,
      })) as unknown as typeof fetch,
    });
    expect(res.sourceSite).toBe('Residensportalen');
    expect(res.address).toBe('Sigtunagatan');
    expect(res.rentSek).toBe(22500);
    expect(res.sizeSqm).toBe(57);
    expect(res.rooms).toBe(2);
    expect(res.floor).toBe('2');
    expect(res.hasBalcony).toBe(true);
    expect(res.furnished).toBe('furnished');
    expect(res.moveInDate).toBe('2027-02-01');

    expect(SAMPLE_HOMES).toHaveLength(3);
    expect(SAMPLE_HOMES.map((h) => h.sourceSite)).toEqual([
      'Samtrygg',
      'Qasa',
      'Residensportalen',
    ]);
  });

  it('loadShortlist upgrades stale sample cards while keeping user-added homes', () => {
    window.localStorage.setItem(
      'stockholm_homes_shortlist_v1',
      JSON.stringify([
        {
          id: 'user-home-1',
          title: 'My Own Flat',
          address: 'Sveavägen 10',
          lat: 59.335,
          lng: 18.06,
          url: '',
          sourceSite: 'Manual',
          propertyType: 'Apartment',
          contractType: 'First-hand',
          status: 'Favorite',
          notes: 'Keep me',
          isSample: false,
          createdAt: '2026-12-12T08:00:00Z',
        },
        {
          id: 'sample-liljeholmen',
          title: 'Old Synthetic Sample',
          address: 'Old',
          lat: 59.31,
          lng: 18.02,
          url: '',
          sourceSite: 'Qasa',
          propertyType: 'Apartment',
          contractType: 'Second-hand',
          status: 'New',
          notes: '',
          isSample: true,
          createdAt: '2026-12-12T08:00:00Z',
        },
      ])
    );

    const loaded = loadShortlist();
    expect(loaded).toHaveLength(4);
    expect(loaded[0].id).toBe('user-home-1');
    expect(loaded.slice(1).map((h) => h.sourceSite)).toEqual([
      'Samtrygg',
      'Qasa',
      'Residensportalen',
    ]);

    // When user cleared all samples, keep empty/user-only shortlist untouched
    window.localStorage.setItem('stockholm_homes_shortlist_v1', JSON.stringify([]));
    expect(loadShortlist()).toEqual([]);
  });
});

describe('shortlist CSV, TSV, and PDF print exports', () => {
  it('exports CSV and TSV cleanly for both full canonical homes and minimal legacy homes', () => {
    const fullHome = {
      ...SAMPLE_HOMES[0],
      floor: '3',
      hasElevator: true,
      hasBalcony: true,
      hasParking: true,
      parkingDetails: 'Garage space',
      furnished: 'furnished' as const,
      moveInDate: '2026-09-01',
    };
    const minimalHome = {
      id: 'min-1',
      title: 'Minimal Flat',
      address: 'Testgatan 1',
      lat: 59.33,
      lng: 18.06,
      url: '',
      sourceSite: 'Manual',
      propertyType: 'Apartment' as const,
      contractType: 'Unknown' as const,
      status: 'New' as const,
      notes: '',
      createdAt: '2026-01-01T00:00:00.000Z',
    };

    const csv = exportShortlistCsv([fullHome, minimalHome], {
      office: CENTRALEN_DESTINATION,
      lang: 'en',
    });
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Garage space');
    expect(csv).toContain('Minimal Flat');
    expect(csv).not.toContain('undefined');
    expect(csv).not.toContain('NaN');

    const tsv = exportShortlistTsv([fullHome, minimalHome], {
      office: CENTRALEN_DESTINATION,
      lang: 'sv',
    });
    expect(tsv).toContain('\t');
    expect(tsv).not.toContain('undefined');
    expect(tsv).not.toContain('NaN');
  });

  it('escapes HTML safely in buildShortlistPrintHtml', () => {
    const xssHome = {
      ...SAMPLE_HOMES[0],
      customName: undefined,
      title: '<script>alert("xss")</script>',
      notes: 'Note with <b>bold</b> & "quotes"',
    };
    const html = buildShortlistPrintHtml([xssHome], {
      office: CENTRALEN_DESTINATION,
      lang: 'en',
    });
    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(html).toContain('&lt;b&gt;bold&lt;/b&gt; &amp; &quot;quotes&quot;');
  });

  it('builds a Google Street View URL for home coordinates', () => {
    expect(buildGoogleStreetViewUrl({ lat: 59.314567, lng: 18.081234 })).toBe(
      'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=59.31457%2C18.08123'
    );
  });
});
