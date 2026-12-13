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
import { useLanguage } from '../i18n/LanguageContext';
import type { DataCacheMeta } from '../lib/dataCache';
import { getPoiCategoryShortLabel, type CacheAllProgress } from '../lib/overpass';
import { retrieveAssistantResponse } from '../lib/assistantRetriever';
import { llmClient, type LlmClientState } from '../lib/llmClient';
import { FormattedAssistantText } from './FormattedAssistantText';
import type {
  AssistantAction,
  AssistantMessage,
  LegendKnowledgeSnapshot,
  LiveStockholmWeather,
  OfficeLocation,
  PoiItem,
  RoadRoutingSnapshot,
  SafetyRefreshSnapshot,
  SavedHome,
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
  safetySnapshot?: SafetyRefreshSnapshot | null;
  legendSnapshot?: LegendKnowledgeSnapshot | null;
  homes?: SavedHome[];
  selectedHomeIds?: string[];
  roadRouting?: RoadRoutingSnapshot | null;
}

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
  safetySnapshot = null,
  legendSnapshot = null,
  homes = [],
  selectedHomeIds = [],
  roadRouting = null,
}: AssistantPanelProps) {
  const { lang, svContent, t } = useLanguage();
  const starterPrompts = [
    t('ai.starter1'),
    t('ai.starter2'),
    t('ai.starter3'),
    t('ai.starter4'),
  ];
  const [llmState, setLlmState] = useState<LlmClientState>(() => llmClient.getState());
  const aiDownloadStartRef = useRef<number | null>(null);
  const cacheStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (llmState.status === 'downloading') {
      if (aiDownloadStartRef.current === null) aiDownloadStartRef.current = Date.now();
    } else {
      aiDownloadStartRef.current = null;
    }
  }, [llmState.status]);

  useEffect(() => {
    if (isCachingAll) {
      if (cacheStartRef.current === null) cacheStartRef.current = Date.now();
    } else {
      cacheStartRef.current = null;
    }
  }, [isCachingAll]);

  const formatEta = (sec: number) => {
    const rounded = Math.max(1, Math.round(sec));
    if (rounded < 60) return `${rounded}s`;
    const mins = Math.floor(rounded / 60);
    const rem = rounded % 60;
    return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  };

  const aiEtaText = (() => {
    if (llmState.status !== 'downloading') return '';
    const pct = llmState.progress?.percent ?? 0;
    if (pct <= 1 || aiDownloadStartRef.current === null) {
      return t('ai.etaEstimating');
    }
    const elapsedSec = (Date.now() - aiDownloadStartRef.current) / 1000;
    if (elapsedSec < 0.5) return t('ai.etaEstimating');
    const remainingSec = (elapsedSec / pct) * (100 - pct);
    return t('ai.etaLeft', { eta: formatEta(remainingSec) });
  })();

  const cacheEtaText = (() => {
    if (!isCachingAll || !cacheProgress) return '';
    const { completed, total } = cacheProgress;
    if (completed <= 0 || cacheStartRef.current === null) {
      return t('ai.etaLeft', { eta: formatEta(Math.max(10, total * 1.5)) });
    }
    const elapsedSec = (Date.now() - cacheStartRef.current) / 1000;
    const remainingSec = (elapsedSec / completed) * Math.max(0, total - completed);
    return t('ai.etaLeft', { eta: formatEta(remainingSec) });
  })();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      mode: 'instant',
      text: t('ai.welcome'),
    },
  ]);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome' ? { ...m, text: t('ai.welcome') } : m))
    );
  }, [lang, t]);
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
      lang,
      svContent,
      safetySnapshot,
      legendData: legendSnapshot,
      homes,
      selectedHomeIds,
      roadRouting,
    });

    if (retrieved.matchedNeighborhoodId) {
      setLastNeighborhoodId(retrieved.matchedNeighborhoodId);
    }
    if (retrieved.matchedStationId) {
      setLastStationId(retrieved.matchedStationId);
    }

    if (
      retrieved.actions.focusNeighborhoodIds?.length ||
      retrieved.actions.focusHomeIds?.length ||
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
      text: useAi ? t('ai.thinking') : retrieved.instantAnswer,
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
        const finalText = await llmClient.generate(
          query,
          retrieved.llmContext,
          (partial) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, text: partial || m.text, isStreaming: true } : m
              )
            );
          },
          lang
        );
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
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0 z-[1290] bg-black/35 backdrop-blur-[2px] lg:hidden"
            aria-hidden="true"
          />

          <motion.aside
            role="complementary"
            aria-labelledby="assistant-panel-title"
            data-tour="assistant-panel"
            initial={{ opacity: 0, x: 56, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{
              opacity: 0,
              x: 48,
              scale: 0.985,
              transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
            }}
            transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.85 }}
            style={{
              width: `min(92vw, ${width}px)`,
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              transformOrigin: 'right center',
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
                      {t('ai.title')}
                    </h2>
                  </div>
                  <p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {t('ai.subtitle')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-7 h-7 flex items-center justify-center rounded-md border cursor-pointer shrink-0"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  aria-label={t('ai.close')}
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
                            ? t('ai.statusDownloading')
                            : llmState.isEnabled
                              ? t('ai.statusEnabled', {
                                  backend:
                                    llmState.backend === 'chrome-nano'
                                      ? 'Gemini Nano'
                                      : llmState.backend === 'webgpu'
                                        ? 'WebGPU'
                                        : 'WASM',
                                })
                              : llmState.isDownloaded
                                ? t('ai.statusCached')
                                : t('ai.statusDisabled')}
                        </span>
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 shrink-0 text-[9.5px] tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Database className="w-2.5 h-2.5" style={{ color: 'var(--accent)' }} />
                          {cachedPoisCount > 0
                            ? t('ai.poisChip', { count: cachedPoisCount.toLocaleString() })
                            : t('ai.cache60d')}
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
                          <span>{t('ai.modelProfile')}</span>
                          <span>
                            {llmState.profile.label} · {llmState.profile.sizeLabel}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[9.5px]" style={{ color: 'var(--text-muted)' }}>
                          <span>{t('ai.chromeNanoLabel')}</span>
                          <span>{t(`ai.chromeNano.${llmState.chromeNanoStatus}`)}</span>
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
                                {llmState.progress?.file ?? t('ai.preparingWeights')}
                                {aiEtaText ? ` · ${aiEtaText}` : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => llmClient.disableModel()}
                                className="underline font-semibold cursor-pointer"
                                style={{ color: 'var(--accent)' }}
                              >
                                {t('ai.cancel')}
                              </button>
                            </div>
                          </div>
                        )}

                        {llmState.status !== 'downloading' && !llmState.isDownloaded && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[9.5px]" style={{ color: 'var(--text-secondary)' }}>
                              {t('ai.instantActiveNow')}
                            </span>
                            <button
                              type="button"
                              onClick={() => llmClient.enableAndLoad()}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold text-white cursor-pointer shrink-0"
                              style={{ backgroundColor: '#0065BD' }}
                            >
                              <Download className="w-3 h-3" />
                              {t('ai.downloadBtn', { size: llmState.profile.sizeLabel })}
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
                              {llmState.isEnabled ? t('ai.disableBtn') : t('ai.enableBtn')}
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
                              {t('ai.deleteBtn')}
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
                              {t('ai.localCacheLabel', { ttl: dataCacheMeta?.ttlDays ?? 60 })}
                            </span>
                            <span className="text-[9.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                              {t('ai.cacheStats', {
                                suburbs: NEIGHBORHOODS.length,
                                stations: METRO_STATIONS.length,
                                pois:
                                  cachedPoisCount > 0
                                    ? t('ai.poisSaved', { count: cachedPoisCount.toLocaleString() })
                                    : t('ai.curatedPois'),
                              })}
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
                                  {t('ai.cachingProgress', {
                                    completed: cacheProgress.completed,
                                    total: cacheProgress.total,
                                    stage:
                                      cacheProgress.stageLabel ??
                                      getPoiCategoryShortLabel(cacheProgress.currentCategory, lang),
                                  })}
                                  {cacheEtaText ? ` · ${cacheEtaText}` : ''}
                                </span>
                                {onCancelCacheAll && (
                                  <button
                                    type="button"
                                    onClick={onCancelCacheAll}
                                    className="underline font-semibold cursor-pointer shrink-0"
                                    style={{ color: 'var(--accent)' }}
                                  >
                                    {t('ai.cancel')}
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
                                  ? t('ai.cachingBtn')
                                  : dataCacheMeta
                                    ? t('ai.refreshCacheBtn')
                                    : t('ai.cacheAllPoisBtn')}
                              </button>
                              {dataCacheMeta && onClearDataCache && !isCachingAll && (
                                <button
                                  type="button"
                                  onClick={onClearDataCache}
                                  aria-label={t('ai.clearCacheAria')}
                                  className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9.5px] font-medium cursor-pointer"
                                  style={{
                                    backgroundColor: 'var(--bg-surface)',
                                    borderColor: 'var(--border-subtle)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                  {t('ai.clearBtn')}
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
                  const label =
                    selCount >= 2
                      ? compareCount > 10
                        ? t('ai.compareTop10Selected', { count: compareCount })
                        : t('ai.compareSelected', { count: compareCount })
                      : compareCount > 10
                        ? t('ai.compareTop10Filtered', { count: compareCount })
                        : t('ai.compareFiltered', { count: compareCount });
                  return (
                    <button
                      type="button"
                      onClick={() => void handleAsk(t('ai.compareQuery'))}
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
                {starterPrompts.map((prompt) => (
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
                          <span>{msg.mode === 'ai' ? t('ai.modeAi') : t('ai.modeInstant')}</span>
                          {msg.isStreaming && <span>{t('ai.generating')}</span>}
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
                              title={t('ai.syncTitle')}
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
                              {t('ai.undoView')}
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
                                {t('ai.hideDetails', { count: msg.facts.length })}
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" />
                                {t('ai.showDetails', { count: msg.facts.length })}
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
                placeholder={t('ai.inputPlaceholder')}
                aria-label={t('ai.inputAria')}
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
                aria-label={t('ai.sendAria')}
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
