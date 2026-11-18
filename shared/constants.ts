// ============================================================================
// NEERTRACE INDIA — Constants & Configuration Defaults
// ============================================================================

import { SupportedLanguage } from './types';

export const MYSURU_PILOT_CONFIG = {
  city: 'Mysuru',
  district: 'Mysuru District',
  state: 'Karnataka',
  country: 'India',
  centerLat: 12.2958,
  centerLng: 76.6394,
  bounds: {
    minLat: 12.2300,
    maxLat: 12.3800,
    minLng: 76.5700,
    maxLng: 76.7300,
  },
  wards: [
    { number: 1, name: 'Chamundipuram' },
    { number: 2, name: 'Saraswathipuram' },
    { number: 3, name: 'Gokulam' },
    { number: 4, name: 'Jayalakshmipuram' },
    { number: 5, name: 'Kuvempunagar' },
    { number: 6, name: 'Devaraja Mohalla' },
    { number: 7, name: 'Mandi Mohalla' },
    { number: 8, name: 'Lashkar Mohalla' },
    { number: 9, name: 'Nazarbad' },
    { number: 10, name: 'Bannimantap' },
    { number: 11, name: 'Hebbal Industrial Area' },
    { number: 12, name: 'Vijayanagar 2nd Stage' },
    { number: 13, name: 'Ramakrishnanagar' },
    { number: 14, name: 'Dattagalli' },
    { number: 15, name: 'Siddhartha Layout' }
  ]
};

// NRIE Formula Weights & Tuning
export const NRIE_CONFIG = {
  MAX_VALID_REPORT_DISTANCE_METERS: 500,
  CORROBORATION_RADIUS_METERS: 250,
  CORROBORATION_TIME_WINDOW_HOURS: 12,
  MIN_CORROBORATING_REPORTS: 2,
  MIN_INDEPENDENT_RESTORATION_OBSERVATIONS: 2,
  RESTORATION_MAX_DISTANCE_METERS: 150,

  SCORING_WEIGHTS: {
    BASELINE_OPERATIONAL: 85,
    RECENT_VERIFIED_OPERATIONAL_BONUS: 15,
    TIME_DECAY_DAILY_PENALTY: 2.5,
    MAX_TIME_DECAY_PENALTY: 35,
    DEGRADED_PENALTY: 25,
    SUSPECTED_FAILURE_PENALTY: 45,
    CONFIRMED_FAILURE_PENALTY: 80,
    UNDER_MAINTENANCE_PENALTY: 65,
    MAINTENANCE_RESOLVED_BONUS: 10,
  },

  CONFIDENCE_THRESHOLDS: {
    HIGH_MIN_SCORE: 80,
    MEDIUM_MIN_SCORE: 50,
    STALE_DATA_HOURS: 48,
    VERY_STALE_DATA_HOURS: 120,
  }
};

// ============================================================================
// Comprehensive Multilingual Language Catalog (23 Indian + 12 International)
// ============================================================================

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  // Tier 1: Full Native Translation & Dedicated Regional Speech
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    script: 'Latin',
    direction: 'ltr',
    isIndian: true,
    isPopular: true,
    speechCode: 'en-IN',
    tier: 'FULL'
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    script: 'Kannada',
    direction: 'ltr',
    isIndian: true,
    isPopular: true,
    speechCode: 'kn-IN',
    tier: 'FULL'
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    script: 'Devanagari',
    direction: 'ltr',
    isIndian: true,
    isPopular: true,
    speechCode: 'hi-IN',
    tier: 'FULL'
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    script: 'Tamil',
    direction: 'ltr',
    isIndian: true,
    isPopular: true,
    speechCode: 'ta-IN',
    tier: 'FULL'
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    script: 'Telugu',
    direction: 'ltr',
    isIndian: true,
    isPopular: true,
    speechCode: 'te-IN',
    tier: 'FULL'
  },
  {
    code: 'ml',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    script: 'Malayalam',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'ml-IN',
    tier: 'FULL'
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    script: 'Devanagari',
    direction: 'ltr',
    isIndian: true,
    isPopular: true,
    speechCode: 'mr-IN',
    tier: 'FULL'
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    script: 'Bengali',
    direction: 'ltr',
    isIndian: true,
    isPopular: true,
    speechCode: 'bn-IN',
    tier: 'FULL'
  },
  {
    code: 'gu',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    script: 'Gujarati',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'gu-IN',
    tier: 'FULL'
  },
  {
    code: 'pa',
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    script: 'Gurmukhi',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'pa-IN',
    tier: 'FULL'
  },
  {
    code: 'or',
    name: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    script: 'Odia',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'or-IN',
    tier: 'FULL'
  },
  {
    code: 'as',
    name: 'Assamese',
    nativeName: 'অসমীয়া',
    script: 'Bengali',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'as-IN',
    tier: 'FULL'
  },
  {
    code: 'ur',
    name: 'Urdu',
    nativeName: 'اردو',
    script: 'Arabic/Perso-Arabic',
    direction: 'rtl',
    isIndian: true,
    isPopular: true,
    speechCode: 'ur-IN',
    tier: 'FULL'
  },
  {
    code: 'sa',
    name: 'Sanskrit',
    nativeName: 'संस्कृतम्',
    script: 'Devanagari',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'sa-IN',
    tier: 'EXTENDED'
  },
  {
    code: 'ks',
    name: 'Kashmiri',
    nativeName: 'کٲشُر / कॉशुर',
    script: 'Perso-Arabic/Devanagari',
    direction: 'rtl',
    isIndian: true,
    isPopular: false,
    speechCode: 'ks-IN',
    tier: 'EXTENDED'
  },
  {
    code: 'kok',
    name: 'Konkani',
    nativeName: 'कोंकणी',
    script: 'Devanagari',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'kok-IN',
    tier: 'EXTENDED'
  },
  {
    code: 'mni',
    name: 'Manipuri',
    nativeName: 'ꯃꯤꯇꯩꯂꯣꯟ',
    script: 'Meitei Mayek',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'mni-IN',
    tier: 'EXTENDED'
  },
  {
    code: 'ne',
    name: 'Nepali',
    nativeName: 'नेपाली',
    script: 'Devanagari',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'ne-NP',
    tier: 'EXTENDED'
  },
  {
    code: 'sd',
    name: 'Sindhi',
    nativeName: 'سنڌي',
    script: 'Perso-Arabic',
    direction: 'rtl',
    isIndian: true,
    isPopular: false,
    speechCode: 'sd-IN',
    tier: 'EXTENDED'
  },
  {
    code: 'doi',
    name: 'Dogri',
    nativeName: 'डोगरी',
    script: 'Devanagari',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'doi-IN',
    tier: 'EXTENDED'
  },
  {
    code: 'mai',
    name: 'Maithili',
    nativeName: 'मैथिली',
    script: 'Devanagari',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'mai-IN',
    tier: 'EXTENDED'
  },
  {
    code: 'brx',
    name: 'Bodo',
    nativeName: 'बर’',
    script: 'Devanagari',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'brx-IN',
    tier: 'EXTENDED'
  },
  {
    code: 'sat',
    name: 'Santali',
    nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ',
    script: 'Ol Chiki',
    direction: 'ltr',
    isIndian: true,
    isPopular: false,
    speechCode: 'sat-IN',
    tier: 'EXTENDED'
  },

  // International Extensible Languages
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    script: 'Latin',
    direction: 'ltr',
    isIndian: false,
    isPopular: true,
    speechCode: 'es-ES',
    tier: 'FULL'
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    script: 'Latin',
    direction: 'ltr',
    isIndian: false,
    isPopular: false,
    speechCode: 'fr-FR',
    tier: 'FULL'
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    script: 'Latin',
    direction: 'ltr',
    isIndian: false,
    isPopular: false,
    speechCode: 'de-DE',
    tier: 'FULL'
  },
  {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    script: 'Arabic',
    direction: 'rtl',
    isIndian: false,
    isPopular: true,
    speechCode: 'ar-SA',
    tier: 'FULL'
  },
  {
    code: 'zh-CN',
    name: 'Chinese (Simplified)',
    nativeName: '简体中文',
    script: 'Simplified Han',
    direction: 'ltr',
    isIndian: false,
    isPopular: false,
    speechCode: 'zh-CN',
    tier: 'EXTENDED'
  },
  {
    code: 'zh-TW',
    name: 'Chinese (Traditional)',
    nativeName: '繁體中文',
    script: 'Traditional Han',
    direction: 'ltr',
    isIndian: false,
    isPopular: false,
    speechCode: 'zh-TW',
    tier: 'EXTENDED'
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    script: 'Japanese',
    direction: 'ltr',
    isIndian: false,
    isPopular: false,
    speechCode: 'ja-JP',
    tier: 'EXTENDED'
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    script: 'Hangul',
    direction: 'ltr',
    isIndian: false,
    isPopular: false,
    speechCode: 'ko-KR',
    tier: 'EXTENDED'
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    script: 'Latin',
    direction: 'ltr',
    isIndian: false,
    isPopular: false,
    speechCode: 'pt-BR',
    tier: 'EXTENDED'
  },
  {
    code: 'ru',
    name: 'Russian',
    nativeName: 'Русский',
    script: 'Cyrillic',
    direction: 'ltr',
    isIndian: false,
    isPopular: false,
    speechCode: 'ru-RU',
    tier: 'EXTENDED'
  },
  {
    code: 'id',
    name: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
    script: 'Latin',
    direction: 'ltr',
    isIndian: false,
    isPopular: false,
    speechCode: 'id-ID',
    tier: 'EXTENDED'
  },
  {
    code: 'sw',
    name: 'Swahili',
    nativeName: 'Kiswahili',
    script: 'Latin',
    direction: 'ltr',
    isIndian: false,
    isPopular: false,
    speechCode: 'sw-KE',
    tier: 'EXTENDED'
  }
];

export const DEFAULT_LANGUAGE = 'en';

export const RTL_LANGUAGES = ['ur', 'ar', 'ks', 'sd'];
