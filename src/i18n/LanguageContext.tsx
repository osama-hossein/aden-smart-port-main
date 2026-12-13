import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CustomsClearanceStatus,
  SeaRouteCorridor,
  UserRole,
  VesselStatus,
} from '../types/port';
import {
  AppLang,
  CUSTOMS_STATUS_BILINGUAL,
  ROLE_LABELS_BILINGUAL,
  ROUTE_CORRIDOR_BILINGUAL,
  translateDomainText,
  VESSEL_STATUS_BILINGUAL,
} from './domainTranslator';

export type { AppLang } from './domainTranslator';

interface LanguageContextValue {
  lang: AppLang;
  isAr: boolean;
  dir: 'rtl' | 'ltr';
  setLang: (next: AppLang) => void;
  toggleLang: () => void;
  /** Returns `ar` in Arabic mode and `en` in English mode */
  t: (ar: string, en: string) => string;
  /** Translates dynamic/dataset Arabic strings into English when lang === 'en' */
  tx: (arText: string | undefined | null) => string;
  /** Formats ISO timestamps using Arabic or English locale */
  formatDateTime: (
    iso: string,
    opts?: Intl.DateTimeFormatOptions
  ) => string;
  formatRole: (
    role: UserRole | 'public_registration' | 'vts_simulation'
  ) => string;
  formatVesselStatus: (status: VesselStatus) => string;
  formatCustomsStatus: (status: CustomsClearanceStatus) => string;
  formatCorridor: (corridor: SeaRouteCorridor) => string;
}

const STORAGE_KEY = 'aden_port_lang';

function readInitialLang(): AppLang {
  if (typeof window === 'undefined') return 'ar';
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return saved === 'en' ? 'en' : 'ar';
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLang>(readInitialLang);

  useEffect(() => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
    document.title =
      lang === 'ar'
        ? 'بوابة عدن البحرية — نظام إدارة ميناء عدن الذكي | اليمن'
        : 'Aden Maritime Gateway — Aden Smart Port Management System | Yemen';
    window.localStorage.setItem(STORAGE_KEY, lang);
  }, [lang]);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const t = useCallback(
    (ar: string, en: string) => (lang === 'ar' ? ar : en),
    [lang]
  );

  const tx = useCallback(
    (arText: string | undefined | null) => translateDomainText(arText, lang),
    [lang]
  );

  const formatDateTime = useCallback(
    (iso: string, opts?: Intl.DateTimeFormatOptions) => {
      const defaults: Intl.DateTimeFormatOptions = opts ?? {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      };
      return new Intl.DateTimeFormat(
        lang === 'ar' ? 'ar-YE' : 'en-US',
        defaults
      ).format(new Date(iso));
    },
    [lang]
  );

  const formatRole = useCallback(
    (role: UserRole | 'public_registration' | 'vts_simulation') =>
      ROLE_LABELS_BILINGUAL[role]?.[lang] ?? role,
    [lang]
  );

  const formatVesselStatus = useCallback(
    (status: VesselStatus) => VESSEL_STATUS_BILINGUAL[status]?.[lang] ?? status,
    [lang]
  );

  const formatCustomsStatus = useCallback(
    (status: CustomsClearanceStatus) =>
      CUSTOMS_STATUS_BILINGUAL[status]?.[lang] ?? status,
    [lang]
  );

  const formatCorridor = useCallback(
    (corridor: SeaRouteCorridor) =>
      ROUTE_CORRIDOR_BILINGUAL[corridor]?.[lang] ?? corridor,
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isAr: lang === 'ar',
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      setLang,
      toggleLang,
      t,
      tx,
      formatDateTime,
      formatRole,
      formatVesselStatus,
      formatCustomsStatus,
      formatCorridor,
    }),
    [
      lang,
      setLang,
      toggleLang,
      t,
      tx,
      formatDateTime,
      formatRole,
      formatVesselStatus,
      formatCustomsStatus,
      formatCorridor,
    ]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
