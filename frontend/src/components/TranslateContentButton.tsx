import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

interface TranslateContentButtonProps {
  originalText: string;
  sourceLangHint?: string;
}

export const TranslateContentButton: React.FC<TranslateContentButtonProps> = ({ originalText, sourceLangHint }) => {
  const { currentLanguage, currentLanguageMeta, translateDynamic, t } = useLanguage();
  const [isTranslated, setIsTranslated] = useState(false);
  const [translatedText, setTranslatedText] = useState('');
  const [provider, setProvider] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleToggle = async () => {
    if (isTranslated) {
      setIsTranslated(false);
      return;
    }

    if (translatedText) {
      setIsTranslated(true);
      return;
    }

    setIsLoading(true);
    try {
      const res = await translateDynamic(originalText);
      setTranslatedText(res.translatedText);
      setProvider(res.provider);
      setIsTranslated(true);
    } catch (e) {
      console.warn('Dynamic translation failed:', e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mt-2 text-xs">
      {isTranslated ? (
        <div className="p-2.5 rounded-lg bg-cyan-950/40 border border-cyan-800/60 text-cyan-100 space-y-1">
          <div className="flex items-center justify-between text-[10px] text-cyan-300 font-medium">
            <span className="flex items-center gap-1">
              <span>🌐</span> {currentLanguageMeta.name} ({provider})
            </span>
            <button
              onClick={handleToggle}
              className="text-slate-400 hover:text-white underline cursor-pointer"
            >
              {t('common.original')}
            </button>
          </div>
          <p className="leading-relaxed whitespace-pre-wrap">{translatedText}</p>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggle}
            disabled={isLoading}
            className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer disabled:opacity-50"
          >
            <span>🌐</span>
            <span>{isLoading ? t('common.translating') : `${t('common.translateCard')} (${currentLanguageMeta.nativeName})`}</span>
          </button>
        </div>
      )}
    </div>
  );
};
