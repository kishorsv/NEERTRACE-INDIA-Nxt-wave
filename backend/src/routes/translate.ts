import { Router, Request, Response } from 'express';
import { getDatabase } from '../storage';
import { TranslationService } from '../services/translation-service';
import { SupportedLanguageCode, SUPPORTED_LANGUAGES } from '@neertrace/shared';

const router = Router();

// POST /api/v1/translate
router.post('/', async (req: Request, res: Response) => {
  try {
    const { text, targetLanguage, sourceLanguage = 'en', context } = req.body;

    if (!text || typeof text !== 'string') {
      res.status(400).json({ success: false, error: 'Text parameter is required.' });
      return;
    }

    if (!targetLanguage || typeof targetLanguage !== 'string') {
      res.status(400).json({ success: false, error: 'Target language code is required.' });
      return;
    }

    // Validate language
    const isValidLang = SUPPORTED_LANGUAGES.some(l => l.code === targetLanguage);
    if (!isValidLang) {
      res.status(400).json({
        success: false,
        error: `Unsupported language code: ${targetLanguage}. Supported codes include: ${SUPPORTED_LANGUAGES.map(l => l.code).slice(0, 10).join(', ')}...`
      });
      return;
    }

    const db = await getDatabase();
    const translationService = new TranslationService(db);

    const result = await translationService.translateText(
      text,
      targetLanguage as SupportedLanguageCode,
      sourceLanguage,
      context
    );

    res.json({
      success: true,
      data: result
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Translation failed' });
  }
});

// GET /api/v1/translate/languages
router.get('/languages', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: SUPPORTED_LANGUAGES
  });
});

export default router;
