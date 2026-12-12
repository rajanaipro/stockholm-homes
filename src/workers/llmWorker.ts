/// <reference lib="webworker" />
import type { DeviceModelProfile, Language } from '../types';

type WorkerRequest =
  | { type: 'load'; profile: DeviceModelProfile }
  | { type: 'generate'; id: string; question: string; context: string; lang?: Language }
  | { type: 'unload' };

let generatorPipeline: unknown = null;
let activeBackend: 'webgpu' | 'wasm' = 'wasm';
let loadedModelId: string | null = null;
let isLoading = false;

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  if (msg.type === 'unload') {
    generatorPipeline = null;
    loadedModelId = null;
    self.postMessage({ type: 'unloaded' });
    return;
  }

  if (msg.type === 'load') {
    if (isLoading) return;
    if (generatorPipeline && loadedModelId === msg.profile.modelId) {
      self.postMessage({ type: 'ready', backend: activeBackend, modelId: loadedModelId });
      return;
    }

    isLoading = true;
    try {
      const transformers = await import('@huggingface/transformers');
      const { pipeline, env } = transformers;

      env.allowLocalModels = false;
      env.useBrowserCache = true;
      if (env.backends?.onnx?.wasm) {
        // GitHub Pages has no COOP/COEP headers; keep WASM single-threaded
        env.backends.onnx.wasm.numThreads = 1;
      }

      const tryLoad = async (device: 'webgpu' | 'wasm') => {
        return pipeline('text-generation', msg.profile.modelId, {
          device,
          dtype: msg.profile.dtype,
          progress_callback: (info: Record<string, unknown>) => {
            self.postMessage({
              type: 'progress',
              status: String(info.status ?? 'loading'),
              file: typeof info.file === 'string' ? info.file : undefined,
              progress: typeof info.progress === 'number' ? info.progress : undefined,
              loaded: typeof info.loaded === 'number' ? info.loaded : undefined,
              total: typeof info.total === 'number' ? info.total : undefined,
            });
          },
        });
      };

      const canUseWebGpu =
        msg.profile.preferWebGpu &&
        typeof navigator !== 'undefined' &&
        'gpu' in navigator;

      if (canUseWebGpu) {
        try {
          generatorPipeline = await tryLoad('webgpu');
          activeBackend = 'webgpu';
        } catch {
          generatorPipeline = await tryLoad('wasm');
          activeBackend = 'wasm';
        }
      } else {
        generatorPipeline = await tryLoad('wasm');
        activeBackend = 'wasm';
      }

      loadedModelId = msg.profile.modelId;
      self.postMessage({ type: 'ready', backend: activeBackend, modelId: loadedModelId });
    } catch (err) {
      generatorPipeline = null;
      loadedModelId = null;
      self.postMessage({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load local AI model.',
      });
    } finally {
      isLoading = false;
    }
    return;
  }

  if (msg.type === 'generate') {
    if (!generatorPipeline) {
      self.postMessage({
        type: 'generate-error',
        id: msg.id,
        message: 'Local AI model is not loaded.',
      });
      return;
    }

    try {
      const { TextStreamer } = await import('@huggingface/transformers');
      const pipe = generatorPipeline as ((
        input: unknown,
        options: Record<string, unknown>
      ) => Promise<Array<{ generated_text?: unknown }>>) & {
        tokenizer?: unknown;
      };

      const trimRepeatedLines = (text: string): string => {
        const lines = text.split('\n');
        const seen = new Set<string>();
        const kept: string[] = [];
        for (const line of lines) {
          const normalized = line
            .toLowerCase()
            .replace(/^\d+[.)]\s*/, '')
            .replace(/^[-*•]\s*/, '')
            .trim();
          if (normalized.length > 8 && seen.has(normalized)) {
            break;
          }
          if (normalized.length > 8) seen.add(normalized);
          kept.push(line);
        }
        return kept.join('\n').trim();
      };

      const isSv = msg.lang === 'sv';
      const messages = [
        {
          role: 'system',
          content: isSv
            ? 'Du är assistenten i Stockholm Explorer. Svara på naturlig svenska i 2-4 korta, tydliga meningar baserat ENDAST på Stockholmsfakta nedan. Använd inte rå markdown-syntax. Upprepa aldrig punkter eller skapa numrerade loopar. Hitta aldrig på stationer, utgångar eller öppettider. Om en detalj saknas, nämn det kort.'
            : 'You are the Stockholm Explorer assistant. Answer in 2-4 concise plain-language sentences using ONLY the Stockholm Facts provided below. Do not use raw markdown syntax. Never repeat items or generate numbered loops. Never invent stations, exits, or opening hours. If a detail is missing, say so briefly.',
        },
        {
          role: 'user',
          content: isSv
            ? `Stockholmsfakta:\n${msg.context}\n\nFråga: ${msg.question}`
            : `Stockholm Facts:\n${msg.context}\n\nQuestion: ${msg.question}`,
        },
      ];

      let streamedText = '';
      const streamer = pipe.tokenizer
        ? new TextStreamer(pipe.tokenizer as never, {
            skip_prompt: true,
            skip_special_tokens: true,
            callback_function: (token: string) => {
              streamedText += token;
              const cleaned = trimRepeatedLines(streamedText);
              self.postMessage({ type: 'token', id: msg.id, text: cleaned });
            },
          })
        : undefined;

      const output = await pipe(messages, {
        max_new_tokens: 120,
        temperature: 0.2,
        do_sample: false,
        repetition_penalty: 1.25,
        no_repeat_ngram_size: 4,
        ...(streamer ? { streamer } : {}),
      });

      let finalText = trimRepeatedLines(streamedText);
      if (!finalText && Array.isArray(output) && output[0]?.generated_text) {
        const gen = output[0].generated_text;
        if (Array.isArray(gen)) {
          const last = gen[gen.length - 1] as { content?: string } | undefined;
          finalText = trimRepeatedLines(last?.content ?? '');
        } else if (typeof gen === 'string') {
          finalText = trimRepeatedLines(gen);
        }
      }

      self.postMessage({ type: 'done', id: msg.id, text: finalText });
    } catch (err) {
      self.postMessage({
        type: 'generate-error',
        id: msg.id,
        message: err instanceof Error ? err.message : 'Generation failed.',
      });
    }
  }
};
