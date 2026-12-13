import type { Language } from '../types';

export type ChromeNanoAvailability =
  | 'available'
  | 'downloadable'
  | 'downloading'
  | 'unavailable';

export interface ChromeNanoSession {
  prompt: (input: string) => Promise<string>;
  promptStreaming?: (input: string) => AsyncIterable<string>;
  destroy?: () => void;
}

interface ChromeLanguageModelApi {
  availability?: (options?: {
    expectedOutputs?: Array<{ type: 'text'; languages?: string[] }>;
  }) => Promise<string>;
  create?: (options?: {
    initialPrompts?: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
    expectedOutputs?: Array<{ type: 'text'; languages?: string[] }>;
    monitor?: (monitor: {
      addEventListener: (
        type: string,
        listener: (event: { loaded?: number; total?: number }) => void
      ) => void;
    }) => void;
  }) => Promise<ChromeNanoSession>;
}

interface LegacyAiScope {
  LanguageModel?: ChromeLanguageModelApi;
  ai?: {
    languageModel?: {
      capabilities?: () => Promise<{ available?: string }>;
      create?: (options?: {
        systemPrompt?: string;
        monitor?: (monitor: {
          addEventListener: (
            type: string,
            listener: (event: { loaded?: number; total?: number }) => void
          ) => void;
        }) => void;
      }) => Promise<ChromeNanoSession>;
    };
  };
}

function normalizeAvailability(raw: unknown): ChromeNanoAvailability {
  if (raw === 'available' || raw === 'readily') return 'available';
  if (raw === 'downloadable' || raw === 'after-download') return 'downloadable';
  if (raw === 'downloading') return 'downloading';
  return 'unavailable';
}

/**
 * Probes Chrome's built-in Prompt API (Gemini Nano) availability without triggering a download.
 */
export async function probeChromeGeminiNano(
  scope: unknown = typeof globalThis !== 'undefined' ? globalThis : undefined
): Promise<ChromeNanoAvailability> {
  if (!scope || typeof scope !== 'object') return 'unavailable';
  const apiScope = scope as LegacyAiScope;

  try {
    if (typeof apiScope.LanguageModel?.availability === 'function') {
      const raw = await apiScope.LanguageModel.availability({
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
      });
      return normalizeAvailability(raw);
    }
    if (typeof apiScope.ai?.languageModel?.capabilities === 'function') {
      const caps = await apiScope.ai.languageModel.capabilities();
      return normalizeAvailability(caps?.available);
    }
  } catch {
    return 'unavailable';
  }

  return 'unavailable';
}

function buildSystemPrompt(lang: Language): string {
  if (lang === 'sv') {
    return 'Du är en hjälpsam lokal guide för Stockholm. Svara kortfattat och tydligt på svenska baserat på den givna kontexten.';
  }
  return 'You are a helpful local guide for Stockholm. Answer clearly and concisely in English based only on the provided context.';
}

/**
 * Creates a Chrome Gemini Nano Prompt API session, forwarding download progress when available.
 */
export async function createChromeNanoSession(options: {
  lang?: Language;
  onProgress?: (percent: number) => void;
  scope?: unknown;
} = {}): Promise<ChromeNanoSession> {
  const {
    lang = 'en',
    onProgress,
    scope = typeof globalThis !== 'undefined' ? globalThis : undefined,
  } = options;

  if (!scope || typeof scope !== 'object') {
    throw new Error('Chrome Built-in AI is unavailable in this environment.');
  }

  const apiScope = scope as LegacyAiScope;
  const systemPrompt = buildSystemPrompt(lang);

  const attachMonitor = (monitor: {
    addEventListener: (
      type: string,
      listener: (event: { loaded?: number; total?: number }) => void
    ) => void;
  }) => {
    if (!onProgress) return;
    monitor.addEventListener('downloadprogress', (event) => {
      const loaded = typeof event?.loaded === 'number' ? event.loaded : 0;
      const total = typeof event?.total === 'number' && event.total > 0 ? event.total : 1;
      const ratio = loaded <= 1 && total === 1 ? loaded : loaded / total;
      onProgress(Math.max(0, Math.min(100, Math.round(ratio * 100))));
    });
  };

  if (typeof apiScope.LanguageModel?.create === 'function') {
    return apiScope.LanguageModel.create({
      initialPrompts: [{ role: 'system', content: systemPrompt }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
      monitor: attachMonitor,
    });
  }

  if (typeof apiScope.ai?.languageModel?.create === 'function') {
    return apiScope.ai.languageModel.create({
      systemPrompt,
      monitor: attachMonitor,
    });
  }

  throw new Error('Chrome Built-in AI Prompt API is unavailable.');
}

/**
 * Generates an answer using an active Chrome Gemini Nano session, streaming tokens when supported.
 */
export async function generateWithChromeNano(
  session: ChromeNanoSession,
  question: string,
  context: string,
  onToken: (partial: string) => void,
  lang: Language = 'en'
): Promise<string> {
  const promptText =
    lang === 'sv'
      ? `Kontext:\n${context}\n\nFråga:\n${question}`
      : `Context:\n${context}\n\nQuestion:\n${question}`;

  if (typeof session.promptStreaming === 'function') {
    const stream = session.promptStreaming(promptText);
    let accumulated = '';
    for await (const chunk of stream) {
      const textChunk = typeof chunk === 'string' ? chunk : String(chunk ?? '');
      // Some Chrome Prompt API versions yield cumulative text; others yield deltas.
      if (textChunk.startsWith(accumulated) && accumulated.length > 0) {
        accumulated = textChunk;
      } else {
        accumulated += textChunk;
      }
      onToken(accumulated);
    }
    return accumulated.trim();
  }

  const full = await session.prompt(promptText);
  const trimmed = full.trim();
  onToken(trimmed);
  return trimmed;
}
