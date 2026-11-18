import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { SupportedLanguageCode, SupportedLanguage, SUPPORTED_LANGUAGES, RTL_LANGUAGES } from '@neertrace/shared';
import { translateKey } from '../i18n';
import { api } from '../api/client';

interface LanguageContextType {
  currentLanguage: SupportedLanguageCode;
  setLanguage: (lang: SupportedLanguageCode) => void;
  isRTL: boolean;
  currentLanguageMeta: SupportedLanguage;
  t: (key: string, params?: Record<string, string | number>) => string;
  translateDynamic: (text: string, context?: string) => Promise<{
    translatedText: string;
    provider: string;
  }>;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentLanguage, setCurrentLanguageState] = useState<SupportedLanguageCode>(() => {
    const saved = localStorage.getItem('neertrace_lang') as SupportedLanguageCode;
    if (saved && SUPPORTED_LANGUAGES.some(l => l.code === saved)) {
      return saved;
    }
    return 'en';
  });

  const isRTL = RTL_LANGUAGES.includes(currentLanguage);
  const currentLanguageMeta = SUPPORTED_LANGUAGES.find(l => l.code === currentLanguage) || SUPPORTED_LANGUAGES[0];

  // Update DOM dir & lang attributes dynamically whenever language changes
  useEffect(() => {
    document.documentElement.lang = currentLanguage;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    if (isRTL) {
      document.body.classList.add('rtl-layout');
    } else {
      document.body.classList.remove('rtl-layout');
    }
  }, [currentLanguage, isRTL]);

  const setLanguage = useCallback((lang: SupportedLanguageCode) => {
    if (!SUPPORTED_LANGUAGES.some(l => l.code === lang)) return;
    setCurrentLanguageState(lang);
    localStorage.setItem('neertrace_lang', lang);

    // Sync with backend user profile if authenticated
    const token = localStorage.getItem('neertrace_token');
    if (token) {
      api.auth.updatePreferences({ preferredLanguage: lang }).catch(() => {
        // Non-blocking preference sync
      });
    }
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      return translateKey(currentLanguage, key, params);
    },
    [currentLanguage]
  );

  const translateDynamic = useCallback(
    async (text: string, context?: string) => {
      try {
        const res = await api.translate.translateText({
          text,
          targetLanguage: currentLanguage,
          context
        });
        return {
          translatedText: res.data.translatedText,
          provider: res.data.provider
        };
      } catch (err) {
        return {
          translatedText: text,
          provider: 'FALLBACK'
        };
      }
    },
    [currentLanguage]
  );

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        setLanguage,
        isRTL,
        currentLanguageMeta,
        t,
        translateDynamic
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
