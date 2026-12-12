import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getNeighborhoodCitations } from '../data/neighborhoods';
import type {
  Language,
  Neighborhood,
  NeighborhoodExtra,
  StationDetail,
  SvContentPack,
} from '../types';
import { translate, type TranslationKey } from './translations';

export const LANGUAGE_STORAGE_KEY = 'stockholm_explorer_lang';

export function detectInitialLanguage(): Language {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'en' || saved === 'sv') {
        return saved;
      }
    }
  } catch {
    // ignore storage access errors
  }

  try {
    if (typeof navigator !== 'undefined') {
      const candidates: string[] = [];
      if (Array.isArray(navigator.languages)) {
        candidates.push(...navigator.languages);
      }
      if (typeof navigator.language === 'string') {
        candidates.push(navigator.language);
      }
      for (const code of candidates) {
        if (typeof code === 'string' && code.trim().toLowerCase().startsWith('sv')) {
          return 'sv';
        }
      }
    }
  } catch {
    // ignore navigator access errors
  }

  return 'en';
}

export interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  svContent: SvContentPack | null;
  svContentLoading: boolean;
  localizeNeighborhood: (hood: Neighborhood) => Neighborhood;
  localizeNeighborhoodExtra: (
    neighborhoodId: string,
    extra?: NeighborhoodExtra
  ) => NeighborhoodExtra | undefined;
  localizeStationDetail: (detail: StationDetail) => StationDetail;
}

const DEFAULT_CONTEXT_VALUE: LanguageContextValue = {
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (key, params) => translate('en', key, params),
  svContent: null,
  svContentLoading: false,
  localizeNeighborhood: (hood) => hood,
  localizeNeighborhoodExtra: (_id, extra) => extra,
  localizeStationDetail: (detail) => detail,
};

const LanguageContext = createContext<LanguageContextValue>(DEFAULT_CONTEXT_VALUE);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => detectInitialLanguage());
  const [svContent, setSvContent] = useState<SvContentPack | null>(null);
  const [svContentLoading, setSvContentLoading] = useState(false);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'sv' : 'en');
  }, [lang, setLang]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  useEffect(() => {
    if (lang !== 'sv' || svContent) return;
    let cancelled = false;
    setSvContentLoading(true);
    import('../data/sv')
      .then((mod) => {
        if (!cancelled) {
          setSvContent(mod.SV_CONTENT_PACK);
          setSvContentLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSvContentLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [lang, svContent]);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(lang, key, params),
    [lang]
  );

  const localizeNeighborhood = useCallback(
    (hood: Neighborhood): Neighborhood => {
      if (lang !== 'sv') return hood;
      const patch = svContent?.neighborhoods[hood.id];
      const citations = getNeighborhoodCitations('sv');
      if (!patch) {
        return { ...hood, citations };
      }
      return {
        ...hood,
        safetyLabel: patch.safetyLabel,
        safetyNote: patch.safetyNote,
        weatherCommute: {
          ...hood.weatherCommute,
          ...patch.weatherCommute,
        } as unknown as Neighborhood['weatherCommute'],
        vibe: patch.vibe,
        entertainmentAndDining: patch.entertainmentAndDining,
        cultureAndHistory: patch.cultureAndHistory,
        shopping: patch.shopping,
        rentRangeSek: patch.rentRangeSek,
        citations,
      };
    },
    [lang, svContent]
  );

  const localizeNeighborhoodExtra = useCallback(
    (neighborhoodId: string, extra?: NeighborhoodExtra): NeighborhoodExtra | undefined => {
      if (lang !== 'sv') return extra;
      return svContent?.neighborhoodExtras[neighborhoodId] ?? extra;
    },
    [lang, svContent]
  );

  const localizeStationDetail = useCallback(
    (detail: StationDetail): StationDetail => {
      if (lang !== 'sv') return detail;
      const patch = svContent?.stationDetails[detail.stationId];
      if (!patch) return detail;
      return {
        ...detail,
        accessibility: patch.accessibility,
        amenities: patch.amenities,
        transfers: patch.transfers,
        artOrHighlight: patch.artOrHighlight,
        entrances: patch.entrances ?? detail.entrances,
      };
    },
    [lang, svContent]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t,
      svContent,
      svContentLoading,
      localizeNeighborhood,
      localizeNeighborhoodExtra,
      localizeStationDetail,
    }),
    [
      lang,
      setLang,
      toggleLang,
      t,
      svContent,
      svContentLoading,
      localizeNeighborhood,
      localizeNeighborhoodExtra,
      localizeStationDetail,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
