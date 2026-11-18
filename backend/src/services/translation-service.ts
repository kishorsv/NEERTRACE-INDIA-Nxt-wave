import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { CONFIG } from '../config';
import { IDatabaseAdapter } from '../storage/db-adapter';
import { SupportedLanguageCode, SUPPORTED_LANGUAGES, TranslationCacheItem } from '@neertrace/shared';

// High-frequency civic, water infrastructure, and status dictionary for instant zero-latency offline translations
const CORE_CIVIC_DICTIONARY: Record<string, Record<string, string>> = {
  // Water point statuses
  'OPERATIONAL': {
    kn: 'ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತಿದೆ',
    hi: 'चालू है (कार್ಯಾತ್ಮಕ)',
    ta: 'செயல்பாட்டில் உள்ளது',
    te: 'పనిచేస్తోంది',
    mr: 'कार्यरत आहे',
    bn: 'কার্যকরী',
    ur: 'فعال ہے',
    es: 'Operativo',
    fr: 'Opérationnel',
    de: 'Betriebsbereit',
    ar: 'يعمل بكفاءة'
  },
  'DEGRADED': {
    kn: 'ಭಾಗಶಃ ಕ್ಷೀಣಿಸಿದೆ',
    hi: 'सीमित कार्यक्षमता',
    ta: 'குறைந்த திறன்',
    te: 'పరిమిత పనితీరు',
    mr: 'मर्यादित कार्यक्षमता',
    bn: 'সীমিত কর্মক্ষমতা',
    ur: 'محدود صلاحیت',
    es: 'Degradado',
    fr: 'Dégradé',
    de: 'Eingeschränkt',
    ar: 'أداء منخفض'
  },
  'FAILED': {
    kn: 'ವಿಫಲವಾಗಿದೆ / ನಿಂತಿದೆ',
    hi: 'खराब / बंद',
    ta: 'செயலிழந்தது',
    te: 'పనిచేయడం లేదు',
    mr: 'बंद आहे',
    bn: 'বিকল',
    ur: 'خراب ہے',
    es: 'Fuera de servicio',
    fr: 'En panne',
    de: 'Ausgefallen',
    ar: 'معطل'
  },
  'MAINTENANCE': {
    kn: 'ದುರಸ್ತಿಯಲ್ಲಿದೆ',
    hi: 'रखरखाव जारी',
    ta: 'பராமரிப்பில் உள்ளது',
    te: 'మరమ్మత్తులో ఉంది',
    mr: 'दुरुस्ती सुरू आहे',
    bn: 'রক্ষণাবেক্ষণ চলছে',
    ur: 'مرمت جاری ہے',
    es: 'En mantenimiento',
    fr: 'En maintenance',
    de: 'In Wartung',
    ar: 'قيد الصيانة'
  },
  'Water is not flowing': {
    kn: 'ನೀರು ಬರುತ್ತಿಲ್ಲ',
    hi: 'पानी नहीं आ रहा है',
    ta: 'தண்ணீர் வரவில்லை',
    te: 'నీరు రావడం లేదు',
    mr: 'पाणी येत नाही',
    bn: 'জল আসছে না',
    ur: 'پانی نہیں آ رہا ہے',
    es: 'No sale agua',
    fr: "L'eau ne coule pas",
    de: 'Es fließt kein Wasser',
    ar: 'المياه لا تتدفق'
  },
  'Water point': {
    kn: 'ಕುಡಿಯುವ ನೀರಿನ ಕೇಂದ್ರ',
    hi: 'पेयजल केंद्र',
    ta: 'குடிநீர் மையம்',
    te: 'తాగునీటి కేంద్రం',
    mr: 'पिण्याच्या पाण्याचे केंद्र',
    bn: 'পানীয় জলের কেন্দ্র',
    ur: 'پینے کے پانی کا مقام',
    es: 'Punto de agua',
    fr: "Point d'eau",
    de: 'Wasserstelle',
    ar: 'نقطة مياه'
  },
  'Reliability Score': {
    kn: 'ವಿಶ್ವಾಸಾರ್ಹತೆ ಸ್ಕೋರ್',
    hi: 'विश्वसनीयता स्कोर',
    ta: 'நம்பகத்தன்மை மதிப்பீடு',
    te: 'విశ్వసనీయత స్కోరు',
    mr: 'विश्वसनीयता गुण',
    bn: 'নির্ভরযোগ্যতা স্কোর',
    ur: 'قابل اعتمادی اسکور',
    es: 'Puntaje de confiabilidad',
    fr: 'Score de fiabilité',
    de: 'Zuverlässigkeitsbewertung',
    ar: 'درجة الموثوقية'
  },
  'Verified by field team': {
    kn: 'ಕ್ಷೇತ್ರ ಸಿಬ್ಬಂದಿಯಿಂದ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
    hi: 'फील्ड टीम द्वारा सत्यापित',
    ta: 'களக் குழுவால் சரிபார்க்கப்பட்டது',
    te: 'ఫీల్డ్ బృందం ద్వారా ధృవీకరించబడింది',
    mr: 'फील्ड टीमद्वारे सत्यापित',
    bn: 'ফিল্ড টিম দ্বারা যাচাইকৃত',
    ur: 'فیلڈ ٹیم سے تصدیق شدہ',
    es: 'Verificado por el equipo de campo',
    fr: 'Vérifié par équipe de terrain',
    de: 'Vom Außendienst verifiziert',
    ar: 'تم التحقق من قبل الفريق الميداني'
  },
  'Restoration verified': {
    kn: 'ನೀರು ಮರುಸ್ಥಾಪನೆ ದೃಢಪಟ್ಟಿದೆ',
    hi: 'पुनर्स्थापना सत्यापित',
    ta: 'சீரமைப்பு உறுதி செய்யப்பட்டது',
    te: 'పునరుద్ధరణ నిర్ధారించబడింది',
    mr: 'पुनर्संचयित करणे सत्यापित',
    bn: 'পুনরুদ্ধার যাচাইকৃত',
    ur: 'بحالی کی تصدیق ہو گئی',
    es: 'Restauración verificada',
    fr: 'Restauration vérifiée',
    de: 'Wiederherstellung verifiziert',
    ar: 'تم تأكيد الاستعادة'
  }
};

export class TranslationService {
  private db: IDatabaseAdapter;
  private aiClient?: GoogleGenAI;

  constructor(db: IDatabaseAdapter) {
    this.db = db;
    if (CONFIG.GEMINI_API_KEY) {
      try {
        this.aiClient = new GoogleGenAI({ apiKey: CONFIG.GEMINI_API_KEY });
      } catch (err) {
        console.warn('[TranslationService] Failed to initialize Gemini API client:', err);
      }
    }
  }

  private generateHash(text: string, targetLanguage: string): string {
    return crypto.createHash('sha256').update(`${targetLanguage}:::${text.trim().toLowerCase()}`).digest('hex');
  }

  /**
   * Translate text into target language
   */
  public async translateText(
    text: string,
    targetLanguage: SupportedLanguageCode,
    sourceLanguage: string = 'en',
    context?: string
  ): Promise<{
    originalText: string;
    translatedText: string;
    sourceLanguage: string;
    targetLanguage: SupportedLanguageCode;
    provider: 'CACHE' | 'GEMINI_AI' | 'LOCAL_DICTIONARY' | 'FALLBACK';
  }> {
    const trimmed = text.trim();
    if (!trimmed) {
      return {
        originalText: text,
        translatedText: text,
        sourceLanguage,
        targetLanguage,
        provider: 'LOCAL_DICTIONARY'
      };
    }

    if (sourceLanguage === targetLanguage) {
      return {
        originalText: text,
        translatedText: text,
        sourceLanguage,
        targetLanguage,
        provider: 'LOCAL_DICTIONARY'
      };
    }

    // 1. Check Database Translation Cache
    const hashKey = this.generateHash(trimmed, targetLanguage);
    const cached = await this.db.getTranslationCache(hashKey);
    if (cached) {
      return {
        originalText: text,
        translatedText: cached.translatedText,
        sourceLanguage: cached.sourceLanguage || cached.sourceLang || sourceLanguage,
        targetLanguage,
        provider: 'CACHE'
      };
    }

    // 2. Check Core Civic Dictionary for exact match
    if (CORE_CIVIC_DICTIONARY[trimmed]?.[targetLanguage]) {
      const translated = CORE_CIVIC_DICTIONARY[trimmed][targetLanguage];
      await this.saveCache(hashKey, trimmed, translated, sourceLanguage, targetLanguage, 'LOCAL_DICTIONARY');
      return {
        originalText: text,
        translatedText: translated,
        sourceLanguage,
        targetLanguage,
        provider: 'LOCAL_DICTIONARY'
      };
    }

    // 3. Try Gemini Cloud Translation if AI client is available
    if (this.aiClient) {
      try {
        const targetMeta = SUPPORTED_LANGUAGES.find(l => l.code === targetLanguage);
        const targetName = targetMeta ? targetMeta.name : targetLanguage;

        const prompt = `Translate the following civic public infrastructure text into ${targetName} (${targetLanguage}).
Context: Indian municipal drinking water reliability and citizen grievance system (pilot city: Mysuru, Karnataka).
Rules:
- Preserve technical terms, ward numbers, water point codes, and numbers accurately.
- Use natural, respectful Indian civic phrasing appropriate for local citizens.
- Return ONLY the direct translation, nothing else. No conversational preface, no quotes.

Source text: "${trimmed}"`;

        const response = await this.aiClient.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt
        });

        const translated = response.text ? response.text.trim() : '';
        if (translated) {
          await this.saveCache(hashKey, trimmed, translated, sourceLanguage, targetLanguage, 'GEMINI_AI');
          return {
            originalText: text,
            translatedText: translated,
            sourceLanguage,
            targetLanguage,
            provider: 'GEMINI_AI'
          };
        }
      } catch (err) {
        console.warn(`[TranslationService] Gemini translation failed for ${targetLanguage}:`, err);
      }
    }

    // 4. Fallback: Return original text with FALLBACK provider indicator
    return {
      originalText: text,
      translatedText: text,
      sourceLanguage,
      targetLanguage,
      provider: 'FALLBACK'
    };
  }

  private async saveCache(
    hashKey: string,
    sourceText: string,
    translatedText: string,
    sourceLanguage: string,
    targetLanguage: SupportedLanguageCode,
    provider: 'GEMINI_AI' | 'LOCAL_DICTIONARY'
  ): Promise<void> {
    try {
      await this.db.saveTranslationCache({
        hashKey,
        sourceText,
        translatedText,
        sourceLanguage,
        targetLanguage,
        provider,
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.warn('[TranslationService] Failed to cache translation:', e);
    }
  }
}
