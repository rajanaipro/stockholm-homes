import { describe, expect, it, vi } from 'vitest';
import {
  createChromeNanoSession,
  generateWithChromeNano,
  probeChromeGeminiNano,
  type ChromeNanoSession,
} from '../chromeAi';

describe('chromeAi', () => {
  it('returns unavailable when no Prompt API exists on scope', async () => {
    expect(await probeChromeGeminiNano({})).toBe('unavailable');
    expect(await probeChromeGeminiNano(undefined)).toBe('unavailable');
  });

  it('normalizes LanguageModel.availability() values', async () => {
    expect(
      await probeChromeGeminiNano({
        LanguageModel: { availability: async () => 'available' },
      })
    ).toBe('available');
    expect(
      await probeChromeGeminiNano({
        LanguageModel: { availability: async () => 'readily' },
      })
    ).toBe('available');
    expect(
      await probeChromeGeminiNano({
        LanguageModel: { availability: async () => 'after-download' },
      })
    ).toBe('downloadable');
    expect(
      await probeChromeGeminiNano({
        LanguageModel: { availability: async () => 'downloading' },
      })
    ).toBe('downloading');
    expect(
      await probeChromeGeminiNano({
        LanguageModel: { availability: async () => 'no' },
      })
    ).toBe('unavailable');
  });

  it('falls back to legacy ai.languageModel.capabilities()', async () => {
    expect(
      await probeChromeGeminiNano({
        ai: {
          languageModel: {
            capabilities: async () => ({ available: 'readily' }),
          },
        },
      })
    ).toBe('available');
  });

  it('creates a session via LanguageModel.create()', async () => {
    const mockSession: ChromeNanoSession = { prompt: async () => 'ok' };
    const createSpy = vi.fn().mockResolvedValue(mockSession);
    const session = await createChromeNanoSession({
      lang: 'sv',
      scope: { LanguageModel: { create: createSpy } },
    });
    expect(session).toBe(mockSession);
    expect(createSpy).toHaveBeenCalledTimes(1);
  });

  it('streams incremental and cumulative chunks in generateWithChromeNano', async () => {
    const tokens: string[] = [];
    const session: ChromeNanoSession = {
      prompt: async () => 'unused',
      promptStreaming: async function* () {
        yield 'Alvik ';
        yield 'is a green-line hub.';
      },
    };
    const result = await generateWithChromeNano(
      session,
      'Tell me about Alvik',
      'Alvik: Green Line',
      (partial) => tokens.push(partial),
      'en'
    );
    expect(result).toBe('Alvik is a green-line hub.');
    expect(tokens).toEqual(['Alvik ', 'Alvik is a green-line hub.']);

    const cumulativeTokens: string[] = [];
    const cumulativeSession: ChromeNanoSession = {
      prompt: async () => 'unused',
      promptStreaming: async function* () {
        yield 'Alvik';
        yield 'Alvik is great.';
      },
    };
    const cumulativeResult = await generateWithChromeNano(
      cumulativeSession,
      'Tell me about Alvik',
      'Alvik: Green Line',
      (partial) => cumulativeTokens.push(partial),
      'en'
    );
    expect(cumulativeResult).toBe('Alvik is great.');
    expect(cumulativeTokens).toEqual(['Alvik', 'Alvik is great.']);
  });

  it('falls back to prompt() when promptStreaming is absent', async () => {
    const tokens: string[] = [];
    const session: ChromeNanoSession = {
      prompt: async () => '  Bromma has tram and metro.  ',
    };
    const result = await generateWithChromeNano(
      session,
      'How is Bromma transit?',
      'Bromma: Tvärbanan',
      (partial) => tokens.push(partial),
      'en'
    );
    expect(result).toBe('Bromma has tram and metro.');
    expect(tokens).toEqual(['Bromma has tram and metro.']);
  });
});
