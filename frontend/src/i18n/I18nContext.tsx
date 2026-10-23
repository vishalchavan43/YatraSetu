import React, { createContext, useContext, useEffect, useState } from 'react';
import { SupportedLanguage } from '../types/api';
import { LANGUAGE_LABELS, TranslationBundle, translations } from './translations';

interface I18nContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationBundle;
  languageLabels: Record<SupportedLanguage, string>;
}

const LANG_STORAGE_KEY = 'yatrasetu.ui.lang';

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'hi' || saved === 'mr') {
        return saved;
      }
    } catch {
      // Ignore storage access errors in restricted frames
    }
    return 'en';
  });

  const setLanguage = (next: SupportedLanguage) => {
    setLanguageState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Safe fallback
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <I18nContext.Provider
      value={{
        language,
        setLanguage,
        t: translations[language] as unknown as TranslationBundle,
        languageLabels: LANGUAGE_LABELS,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
