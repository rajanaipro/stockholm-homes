import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  ExternalLink,
  Power,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { METRO_STATIONS } from '../data/metro';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import type { DataCacheMeta } from '../lib/dataCache';
import { POI_CATEGORY_META, type CacheAllProgress } from '../lib/overpass';
import { retrieveAssistantResponse } from '../lib/assistantRetriever';
import { llmClient, type LlmClientState } from '../lib/llmClient';
import { FormattedAssistantText } from './FormattedAssistantText';
import type {
  AssistantAction,
  AssistantMessage,
  LiveStockholmWeather,
  OfficeLocation,
  PoiItem,
} from '../types';

export interface AssistantPanelProps {
  isOpen: boolean;
  onClose: () => void;
  width?: number;
  office: OfficeLocation;
  maxCommuteMinutes: number;
  pois: PoiItem[];
  liveWeather: LiveStockholmWeather | null;
  selectedNeighborhoodIds: string[];
  filteredNeighborhoodIds?: string[];
  hasActiveSuburbFilter?: boolean;
  onApplyActions: (actions: AssistantAction) => void;
  onUndoLastView: () => void;
  canUndoView: boolean;
  onLlmStateChange?: (state: LlmClientState) => void;
  cachedPoisCount?: number;
  dataCacheMeta?: DataCacheMeta | null;
  cacheProgress?: CacheAllProgress | null;
  onCacheAllData?: () => void;
  onCancelCacheAll?: () => void;
  onClearDataCache?: () => void;
  isCachingAll?: boolean;
}

const STARTER_PROMPTS = [
  'Hornstull station exits & amenities',
  'Gyms near Alvik & opening hours',
  'Vasastan parks & annual events',
  'Best winter commute suburbs',
];

export function AssistantPanel({
  isOpen,
  onClose,
  width = 390,
  office,
  maxCommuteMinutes,
  pois,
  liveWeather,
  selectedNeighborhoodIds,
  filteredNeighborhoodIds,
  hasActiveSuburbFilter = false,
  onApplyActions,
  onUndoLastView,
  canUndoView,
  onLlmStateChange,
  cachedPoisCount = 0,
  dataCacheMeta = null,
  cacheProgress = null,
  onCacheAllData,
  onCancelCacheAll,
  onClearDataCache,
  isCachingAll = false,
}: AssistantPanelProps) {
  const [llmState, setLlmState] = useState<LlmClientState>(() => llmClient.getState());
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      mode: 'instant',
      text: 'Ask about any Stockholm suburb, Red/Green station exits & amenities, parks, annual events, or nearby POIs and hours. Asking a question also updates the map and Area card.',
    },
  ]);
  const [expandedFacts, setExpandedFacts] = useState<Record<string, boolean>>({});
  const [controlsExpanded, setControlsExpanded] = useState(false);
  const [lastNeighborhoodId, setLastNeighborhoodId] = useState<string | null>(null);
  const [lastStationId, setLastStationId] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return llmClient.subscribe((next) => {
      setLlmState(next);
      onLlmStateChange?.(next);
    });
  }, [onLlmStateChange]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  // Clear remembered suburb/station only when user unselects cards
  const prevSelectedIdsRef = useRef<string[]>(selectedNeighborhoodIds);
  useEffect(() => {
    const prev = prevSelectedIdsRef.current;
    prevSelectedIdsRef.current = selectedNeighborhoodIds;
    if (selectedNeighborhoodIds.length === 0 && prev.length > 0) {
      setLastNeighborhoodId(null);
      setLastStationId(null);
    } else if (prev.length > selectedNeighborhoodIds.length) {
      setLastNeighborhoodId((cur) => {
        if (cur && !selectedNeighborhoodIds.includes(cur)) {
          setLastStationId(null);
          return null;
        }
        return cur;
      });
    }
  }, [selectedNeighborhoodIds]);

  async function handleAsk(rawText: string) {
    const query = rawText.trim();
    if (!query) return;

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: query,
    };

    const retrieved = retrieveAssistantResponse(query, {
      office,
      maxCommuteMinutes,
      pois,
      liveWeather,
      selectedNeighborhoodIds,
      filteredNeighborhoodIds,
      lastNeighborhoodId,
      lastStationId,
    });

    if (retrieved.matchedNeighborhoodId) {
      setLastNeighborhoodId(retrieved.matchedNeighborhoodId);
    }
    if (retrieved.matchedStationId) {
      setLastStationId(retrieved.matchedStationId);
    }

    if (
      retrieved.actions.focusNeighborhoodIds?.length ||
      retrieved.actions.flyTo ||
      retrieved.actions.enablePoiCategories?.length
    ) {
      onApplyActions(retrieved.actions);
    }

    const assistantMsgId = `assistant-${Date.now() + 1}`;
    const useAi = llmState.isEnabled && llmState.status === 'ready' && Boolean(retrieved.llmContext);

    const initialAssistantMsg: AssistantMessage = {
      id: assistantMsgId,
      role: 'assistant',
      mode: useAi ? 'ai' : 'instant',
      isStreaming: useAi,
      text: useAi ? 'Thinking from local Stockholm facts…' : retrieved.instantAnswer,
      facts: retrieved.facts,
      actions: retrieved.actions,
    };

    setMessages((prev) => [...prev, userMsg, initialAssistantMsg]);
    setInput('');
    setExpandedFacts((prev) => ({
      ...prev,
      [assistantMsgId]: !useAi,
    }));

    if (useAi) {
      try {
        const finalText = await llmClient.generate(query, retrieved.llmContext, (partial) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, text: partial || m.text, isStreaming: true } : m
            )
          );
        });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  text: finalText || retrieved.instantAnswer,
                  isStreaming: false,
                }
              : m
          )
        );
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  mode: 'instant',
                  text: retrieved.instantAnswer,
                  isStreaming: false,
                }
              : m
          )
        );
      }
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Mobile / Portrait iPad backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 z-[1290] bg-black/35 lg:hidden"
            aria-hidden="true"
          />

          <motion.aside
            role="complementary"
            aria-labelledby="assistant-panel-title"
            data-tour="assistant-panel"
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 28 }}
            transition={{ duration: 0.18 }}
            style={{
              width: `min(92vw, ${width}px)`,
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
            className="absolute inset-y-0 right-0 z-[1300] lg:static lg:inset-auto lg:h-full lg:shrink-0 border-l flex flex-col overflow-hidden shadow-2xl lg:shadow-none"
          >
            {/* Compact Header + AI Model & Local Cache Bar */}
            <div
              className="p-2.5 border-b space-y-1.5 shrink-0"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                    <h2 id="assistant-panel-title" className="text-xs font-bold leading-tight truncate">
                      Stockholm Explorer Assistant
                    </h2>
                  </div>
                  <p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                    Stations, exits, POI hours, parks &amp; events synced with the map.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-7 h-7 flex items-center justify-center rounded-md border cursor-pointer shrink-0"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  aria-label="Close assistant"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Expandable / Collapsible Local AI + Local Stockholm Cache Pill */}
              {(() => {
                const showControlsBody =
                  controlsExpanded || llmState.status === 'downloading' || isCachingAll;
                return (
                  <div
                    className="rounded-xl border px-2.5 py-1.5 space-y-1.5 text-[10px]"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <button
                      type="button"
                      aria-expanded={showControlsBody}
                      onClick={() => setControlsExpanded((v) => !v)}
                      className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5 font-semibold min-w-0">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: llmState.isEnabled
                              ? 'var(--sl-green)'
                              : 'var(--text-muted)',
                          }}
                        />
                        <span className="truncate">
                          {llmState.status === 'downloading'
                            ? 'Local AI: Downloading…'
                            : llmState.isEnabled
                              ? `Local AI: Enabled (${llmState.backend === 'webgpu' ? 'WebGPU' : 'WASM'})`
                              : llmState.isDownloaded
                                ? 'Local AI: Disabled (Cached)'
                                : 'Local AI: Disabled'}
                        </span>
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 shrink-0 text-[9.5px] tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Database className="w-2.5 h-2.5" style={{ color: 'var(--accent)' }} />
                          {cachedPoisCount > 0 ? `${cachedPoisCount.toLocaleString()} POIs` : 'Cache (60d)'}
                        </span>
                        {showControlsBody ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </span>
                    </button>

                    {showControlsBody && (
                      <div
                        className="pt-1.5 border-t space-y-1.5"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <div className="flex items-center justify-between gap-2 text-[9.5px]" style={{ color: 'var(--text-muted)' }}>
                          <span>Model profile</span>
                          <span>
                            {llmState.profile.label} · {llmState.profile.sizeLabel}
                          </span>
                        </div>

                        {llmState.status === 'downloading' && (
                          <div className="space-y-1">
                            <div
                              className="w-full h-1.5 rounded-full overflow-hidden"
                              style={{ backgroundColor: 'var(--bg-surface)' }}
                            >
                              <div
                                className="h-full transition-all duration-200"
                                style={{
                                  width: `${llmState.progress?.percent ?? 0}%`,
                                  backgroundColor: 'var(--accent)',
                                }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[9.5px]" style={{ color: 'var(--text-muted)' }}>
                              <span className="truncate max-w-[190px]">
                                {llmState.progress?.file ?? 'Preparing model weights…'}
                              </span>
                              <button
                                type="button"
                                onClick={() => llmClient.disableModel()}
                                className="underline font-semibold cursor-pointer"
                                style={{ color: 'var(--accent)' }}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}

                        {llmState.status !== 'downloading' && !llmState.isDownloaded && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[9.5px]" style={{ color: 'var(--text-secondary)' }}>
                              Instant Lookup active now.
                            </span>
                            <button
                              type="button"
                              onClick={() => llmClient.enableAndLoad()}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold text-white cursor-pointer shrink-0"
                              style={{ backgroundColor: '#0065BD' }}
                            >
                              <Download className="w-3 h-3" />
                              Download Local AI ({llmState.profile.sizeLabel})
                            </button>
                          </div>
                        )}

                        {llmState.status !== 'downloading' && llmState.isDownloaded && (
                          <div className="flex items-center justify-between gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() =>
                                llmState.isEnabled ? llmClient.disableModel() : llmClient.enableAndLoad()
                              }
                              className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                              style={{
                                backgroundColor: llmState.isEnabled
                                  ? 'rgba(23, 157, 77, 0.14)'
                                  : '#0065BD',
                                borderColor: llmState.isEnabled
                                  ? 'var(--sl-green)'
                                  : '#0065BD',
                                color: llmState.isEnabled ? 'var(--sl-green)' : '#ffffff',
                              }}
                            >
                              <Power className="w-3 h-3" />
                              {llmState.isEnabled ? 'Disable Local AI' : 'Enable Local AI'}
                            </button>

                            <button
                              type="button"
                              onClick={() => void llmClient.deleteLocalModelCache()}
                              className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                              style={{
                                backgroundColor: 'rgba(220, 38, 38, 0.10)',
                                borderColor: '#dc2626',
                                color: '#dc2626',
                              }}
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete Local Model
                            </button>
                          </div>
                        )}

                        {llmState.error && (
                          <p className="text-[10px]" style={{ color: 'var(--safety-mixed)' }}>
                            {llmState.error}
                          </p>
                        )}

                        {/* Compact Local Stockholm Cache */}
                        <div
                          className="pt-1.5 border-t space-y-1"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <div className="flex items-center justify-between gap-1.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                              <Database className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                              Local Stockholm Cache {dataCacheMeta?.ttlDays ? `(${dataCacheMeta.ttlDays}d)` : '(60d)'}
                            </span>
                            <span className="text-[9.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                              {NEIGHBORHOODS.length} suburbs · {METRO_STATIONS.length} stations ·{' '}
                              {cachedPoisCount > 0 ? `${cachedPoisCount.toLocaleString()} POIs saved` : 'curated POIs'}
                            </span>
                          </div>

                          {isCachingAll && cacheProgress && (
                            <div className="space-y-0.5">
                              <div className="w-full h-1 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface)' }}>
                                <div
                                  className="h-full transition-all duration-200"
                                  style={{
                                    width: `${Math.round((cacheProgress.completed / cacheProgress.total) * 100)}%`,
                                    backgroundColor: 'var(--accent)',
                                  }}
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[9px]" style={{ color: 'var(--text-muted)' }}>
                                <span className="truncate">
                                  Caching {cacheProgress.completed}/{cacheProgress.total}:{' '}
                                  {cacheProgress.stageLabel ?? POI_CATEGORY_META[cacheProgress.currentCategory].shortLabel}…
                                </span>
                                {onCancelCacheAll && (
                                  <button
                                    type="button"
                                    onClick={onCancelCacheAll}
                                    className="underline font-semibold cursor-pointer shrink-0"
                                    style={{ color: 'var(--accent)' }}
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {onCacheAllData && (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={isCachingAll}
                                onClick={onCacheAllData}
                                className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[9.5px] font-semibold cursor-pointer disabled:opacity-50"
                                style={{
                                  backgroundColor: 'var(--bg-surface)',
                                  borderColor: 'var(--border-subtle)',
                                  color: 'var(--accent)',
                                }}
                              >
                                <RefreshCw className={`w-2.5 h-2.5 ${isCachingAll ? 'animate-spin' : ''}`} />
                                {isCachingAll
                                  ? 'Caching…'
                                  : dataCacheMeta
                                    ? 'Refresh Cache'
                                    : 'Cache all POIs'}
                              </button>
                              {dataCacheMeta && onClearDataCache && !isCachingAll && (
                                <button
                                  type="button"
                                  onClick={onClearDataCache}
                                  aria-label="Clear cached Stockholm data"
                                  className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9.5px] font-medium cursor-pointer"
                                  style={{
                                    backgroundColor: 'var(--bg-surface)',
                                    borderColor: 'var(--border-subtle)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                  Clear
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Conversation Stream */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {/* Starter Quick Chips + Dynamic Multi-Area Compare Chip */}
              <div className="flex flex-wrap gap-1.5">
                {(() => {
                  const selCount = selectedNeighborhoodIds.length;
                  const filtCount = hasActiveSuburbFilter ? (filteredNeighborhoodIds?.length ?? 0) : 0;
                  const compareCount = selCount >= 2 ? selCount : filtCount >= 2 ? filtCount : 0;
                  if (compareCount < 2) return null;
                  const sourceWord = selCount >= 2 ? 'selected' : 'filtered';
                  const label =
                    compareCount > 10
                      ? `Compare top 10 of ${compareCount} ${sourceWord} areas`
                      : `Compare ${compareCount} ${sourceWord} areas`;
                  return (
                    <button
                      type="button"
                      onClick={() => void handleAsk('Compare these areas')}
                      className="rounded-full border px-3 min-h-[36px] text-[11px] font-semibold text-left transition-colors cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent)',
                      }}
                    >
                      {label}
                    </button>
                  );
                })()}
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void handleAsk(prompt)}
                    className="rounded-full border px-3 min-h-[36px] text-[11px] font-medium text-left transition-colors hover:border-[var(--accent)] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const factsOpen = Boolean(expandedFacts[msg.id]);
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className="max-w-[95%] rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed space-y-2"
                      style={{
                        backgroundColor: isUser ? 'var(--accent)' : 'var(--bg-muted)',
                        borderColor: isUser ? 'var(--accent)' : 'var(--border-subtle)',
                        color: isUser ? '#ffffff' : 'var(--text-primary)',
                      }}
                    >
                      {!isUser && msg.mode && (
                        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider opacity-80">
                          <span>{msg.mode === 'ai' ? 'Local AI Summary' : 'Instant Lookup'}</span>
                          {msg.isStreaming && <span>Generating…</span>}
                        </div>
                      )}

                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      ) : (
                        <FormattedAssistantText text={msg.text} />
                      )}

                      {/* Applied Map / Area Sync Badges + Undo */}
                      {msg.actions && msg.actions.summaryLabels.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {msg.actions.summaryLabels.map((lbl) => (
                            <button
                              key={lbl}
                              type="button"
                              onClick={() => onApplyActions(msg.actions!)}
                              title="Show in left Areas panel and map"
                              className="rounded-full px-2 py-0.5 text-[10px] font-semibold underline decoration-dotted underline-offset-2 cursor-pointer transition-opacity hover:opacity-85"
                              style={{
                                backgroundColor: 'var(--accent-soft)',
                                color: 'var(--accent)',
                              }}
                            >
                              {lbl}
                            </button>
                          ))}
                          {canUndoView && (
                            <button
                              type="button"
                              onClick={onUndoLastView}
                              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                              style={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              <Undo2 className="w-3 h-3" />
                              Undo view
                            </button>
                          )}
                        </div>
                      )}

                      {/* Structured Grounded Facts */}
                      {msg.facts && msg.facts.length > 0 && (
                        <div
                          className="pt-1.5 border-t"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFacts((prev) => ({ ...prev, [msg.id]: !factsOpen }))
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                            style={{ color: 'var(--accent)' }}
                          >
                            {factsOpen ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" />
                                Hide verified Stockholm details ({msg.facts.length})
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" />
                                View verified Stockholm details ({msg.facts.length})
                              </>
                            )}
                          </button>

                          {factsOpen && (
                            <div className="mt-2 space-y-2.5">
                              {msg.facts.map((sec) => (
                                <div
                                  key={sec.title}
                                  className="rounded-xl border p-2.5 space-y-1.5"
                                  style={{
                                    backgroundColor: 'var(--bg-surface)',
                                    borderColor: 'var(--border-subtle)',
                                  }}
                                >
                                  <div className="font-bold text-[11px]">{sec.title}</div>
                                  <ul className="space-y-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                                    {sec.items.map((item, idx) => (
                                      <li key={idx} className="leading-snug">
                                        • {item}
                                      </li>
                                    ))}
                                  </ul>
                                  {sec.links && sec.links.length > 0 && (
                                    <div className="flex flex-wrap gap-2 pt-1">
                                      {sec.links.map((lnk) => (
                                        <a
                                          key={lnk.url + lnk.label}
                                          href={lnk.url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 text-[10px] font-semibold underline"
                                          style={{ color: 'var(--accent)' }}
                                        >
                                          {lnk.label}
                                          <ExternalLink className="w-2.5 h-2.5" />
                                        </a>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={scrollEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAsk(input);
              }}
              className="p-3 border-t flex items-center gap-2 shrink-0"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about a station, suburb, hours, parks…"
                aria-label="Ask about Stockholm suburbs"
                className="flex-1 min-h-[44px] rounded-xl border px-3 text-xs outline-none focus:border-[var(--accent)]"
                style={{
                  backgroundColor: 'var(--bg-muted)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send question"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-white transition-opacity disabled:opacity-40 cursor-pointer shrink-0"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
