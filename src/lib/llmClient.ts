import { detectDeviceModelProfile } from './llmDevice';
import {
  createChromeNanoSession,
  generateWithChromeNano,
  probeChromeGeminiNano,
  type ChromeNanoAvailability,
  type ChromeNanoSession,
} from './chromeAi';
import type { DeviceModelProfile, Language, LlmStatus } from '../types';

const MODEL_CACHE_FLAG_KEY = 'stockholm_llm_downloaded_model';

export interface LlmProgressState {
  percent: number;
  file?: string;
}

export interface LlmClientState {
  status: LlmStatus;
  profile: DeviceModelProfile;
  isDownloaded: boolean;
  isEnabled: boolean;
  backend: 'chrome-nano' | 'webgpu' | 'wasm' | null;
  chromeNanoStatus: ChromeNanoAvailability;
  progress: LlmProgressState | null;
  error: string | null;
}

type Listener = (state: LlmClientState) => void;

class BrowserLlmClient {
  private worker: Worker | null = null;
  private listeners = new Set<Listener>();
  private state: LlmClientState;
  private chromeSession: ChromeNanoSession | null = null;
  private pendingRequests = new Map<
    string,
    {
      onToken: (text: string) => void;
      resolve: (text: string) => void;
      reject: (err: Error) => void;
    }
  >();

  constructor() {
    const profile = detectDeviceModelProfile();
    const downloadedModel = this.readDownloadedFlag();
    const isDownloaded = downloadedModel === profile.modelId;
    this.state = {
      status: 'disabled',
      profile,
      isDownloaded,
      isEnabled: false,
      backend: null,
      chromeNanoStatus: 'unavailable',
      progress: null,
      error: null,
    };
    void this.probeBuiltInAi();
  }

  public async probeBuiltInAi(): Promise<ChromeNanoAvailability> {
    const chromeNanoStatus = await probeChromeGeminiNano();
    this.setState({ chromeNanoStatus });
    return chromeNanoStatus;
  }

  private readDownloadedFlag(): string | null {
    try {
      return typeof localStorage !== 'undefined'
        ? localStorage.getItem(MODEL_CACHE_FLAG_KEY)
        : null;
    } catch {
      return null;
    }
  }

  private writeDownloadedFlag(modelId: string | null): void {
    try {
      if (typeof localStorage === 'undefined') return;
      if (modelId) {
        localStorage.setItem(MODEL_CACHE_FLAG_KEY, modelId);
      } else {
        localStorage.removeItem(MODEL_CACHE_FLAG_KEY);
      }
    } catch {
      // ignore storage quota/privacy mode
    }
  }

  public getState(): LlmClientState {
    return this.state;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(patch: Partial<LlmClientState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    if (typeof Worker === 'undefined') {
      throw new Error('Web Workers are not available in this browser.');
    }
    const worker = new Worker(new URL('../workers/llmWorker.ts', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (event: MessageEvent<Record<string, unknown>>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        const rawPct = typeof msg.progress === 'number' ? msg.progress : 0;
        const pct = Math.max(0, Math.min(100, Math.round(rawPct)));
        this.setState({
          status: 'downloading',
          progress: {
            percent: pct,
            file: typeof msg.file === 'string' ? msg.file : undefined,
          },
        });
      } else if (msg.type === 'ready') {
        const backend = msg.backend === 'webgpu' ? 'webgpu' : 'wasm';
        this.writeDownloadedFlag(this.state.profile.modelId);
        this.setState({
          status: 'ready',
          isDownloaded: true,
          isEnabled: true,
          backend,
          progress: null,
          error: null,
        });
      } else if (msg.type === 'error') {
        this.setState({
          status: 'error',
          isEnabled: false,
          progress: null,
          error: typeof msg.message === 'string' ? msg.message : 'Model failed to load.',
        });
      } else if (msg.type === 'token') {
        const id = String(msg.id ?? '');
        const pending = this.pendingRequests.get(id);
        if (pending && typeof msg.text === 'string') {
          pending.onToken(msg.text);
        }
      } else if (msg.type === 'done') {
        const id = String(msg.id ?? '');
        const pending = this.pendingRequests.get(id);
        if (pending) {
          this.pendingRequests.delete(id);
          pending.resolve(typeof msg.text === 'string' ? msg.text : '');
        }
      } else if (msg.type === 'generate-error') {
        const id = String(msg.id ?? '');
        const pending = this.pendingRequests.get(id);
        if (pending) {
          this.pendingRequests.delete(id);
          pending.reject(
            new Error(typeof msg.message === 'string' ? msg.message : 'Generation failed')
          );
        }
      }
    };

    worker.onerror = () => {
      this.setState({
        status: 'error',
        isEnabled: false,
        progress: null,
        error: 'Local AI worker stopped (memory limit or browser restriction). Using Instant Lookup.',
      });
      this.terminateWorker();
    };

    this.worker = worker;
    return worker;
  }

  private terminateWorker(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    for (const [, p] of this.pendingRequests) {
      p.reject(new Error('Local AI stopped.'));
    }
    this.pendingRequests.clear();
  }

  public async enableAndLoad(): Promise<void> {
    const nanoStatus = await this.probeBuiltInAi();
    if (nanoStatus === 'available' || nanoStatus === 'downloadable') {
      try {
        this.setState({
          status: 'downloading',
          progress: nanoStatus === 'available' ? null : { percent: 0 },
          error: null,
        });
        this.chromeSession?.destroy?.();
        this.chromeSession = await createChromeNanoSession({
          onProgress: (percent) => {
            this.setState({
              status: 'downloading',
              progress: { percent },
            });
          },
        });
        this.setState({
          status: 'ready',
          isEnabled: true,
          backend: 'chrome-nano',
          chromeNanoStatus: 'available',
          progress: null,
          error: null,
        });
        return;
      } catch {
        this.chromeSession?.destroy?.();
        this.chromeSession = null;
      }
    }

    try {
      const worker = this.ensureWorker();
      this.setState({
        status: 'downloading',
        progress: { percent: 0 },
        error: null,
      });
      worker.postMessage({ type: 'load', profile: this.state.profile });
    } catch (err) {
      this.setState({
        status: 'error',
        isEnabled: false,
        error: err instanceof Error ? err.message : 'Unable to start local AI worker.',
      });
    }
  }

  public disableModel(): void {
    this.chromeSession?.destroy?.();
    this.chromeSession = null;
    this.terminateWorker();
    this.setState({
      status: 'disabled',
      isEnabled: false,
      backend: null,
      progress: null,
      error: null,
    });
  }

  public async deleteLocalModelCache(): Promise<void> {
    this.chromeSession?.destroy?.();
    this.chromeSession = null;
    this.terminateWorker();
    this.writeDownloadedFlag(null);

    try {
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => /transformers|huggingface|onnx/i.test(k))
            .map((k) => caches.delete(k))
        );
      }
    } catch {
      // ignore Cache API errors in restricted contexts
    }

    this.setState({
      status: 'disabled',
      isDownloaded: false,
      isEnabled: false,
      backend: null,
      progress: null,
      error: null,
    });
  }

  public generate(
    question: string,
    context: string,
    onToken: (partial: string) => void,
    lang: Language = 'en'
  ): Promise<string> {
    if (this.state.status !== 'ready' || !this.state.isEnabled) {
      return Promise.reject(new Error('Local AI is disabled.'));
    }
    if (this.state.backend === 'chrome-nano' && this.chromeSession) {
      return generateWithChromeNano(this.chromeSession, question, context, onToken, lang);
    }
    if (!this.worker) {
      return Promise.reject(new Error('Local AI is disabled.'));
    }
    const id = `gen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    return new Promise<string>((resolve, reject) => {
      this.pendingRequests.set(id, { onToken, resolve, reject });
      this.worker!.postMessage({ type: 'generate', id, question, context, lang });
    });
  }
}

export const llmClient = new BrowserLlmClient();
