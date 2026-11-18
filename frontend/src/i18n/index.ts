import { en } from './translations/en';
import { kn } from './translations/kn';
import { hi } from './translations/hi';
import { ta } from './translations/ta';
import { ur } from './translations/ur';
import { es } from './translations/es';
import { SupportedLanguageCode, SUPPORTED_LANGUAGES, RTL_LANGUAGES } from '@neertrace/shared';

export type TranslationDictionary = typeof en;

const dictionaries: Record<string, any> = {
  en,
  kn,
  hi,
  ta,
  ur,
  es
};

/**
 * Access nested translation string by dot notation (e.g. 'nav.dashboard')
 */
export function getNestedTranslation(obj: any, path: string): string | undefined {
  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Main translation lookup function with fallback
 */
export function translateKey(
  lang: SupportedLanguageCode,
  key: string,
  params?: Record<string, string | number>
): string {
  // 1. Try selected language dictionary
  const dict = dictionaries[lang] || dictionaries['en'];
  let text = getNestedTranslation(dict, key);

  // 2. Fallback to English dictionary if key is missing in target language
  if (!text && lang !== 'en') {
    text = getNestedTranslation(dictionaries['en'], key);
  }

  // 3. Fallback to raw key if not found in English
  if (!text) {
    return key;
  }

  // Interpolate params (e.g. {count})
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`{${k}}`, 'g'), String(v));
    }
  }

  return text;
}

export { dictionaries, SUPPORTED_LANGUAGES, RTL_LANGUAGES };
