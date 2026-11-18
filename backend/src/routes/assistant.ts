import { Router, Response } from 'express';
import { getDatabase } from '../storage';
import { AssistantService } from '../services/assistant-service';
import { optionalAuthenticate, AuthenticatedRequest } from '../middleware/auth';
import { SupportedLanguageCode, SUPPORTED_LANGUAGES } from '@neertrace/shared';

const router = Router();

// Helper to get active user ID (logged-in user or client-provided guest session)
function resolveUserId(req: AuthenticatedRequest): string {
  if (req.user?.id) return req.user.id;
  const guestHeader = req.headers['x-session-id'] as string;
  if (guestHeader && typeof guestHeader === 'string' && guestHeader.length > 3) {
    return `guest_${guestHeader.slice(0, 32)}`;
  }
  return 'guest_public_session';
}

// GET /api/v1/assistant/conversations
router.get('/conversations', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = resolveUserId(req);
    const db = await getDatabase();
    const assistantService = new AssistantService(db);
    const conversations = await assistantService.getConversations(userId);

    res.json({
      success: true,
      data: conversations
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/assistant/conversations
router.post('/conversations', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = resolveUserId(req);
    const { title = 'New Water Query', language = 'en' } = req.body;
    const db = await getDatabase();
    const assistantService = new AssistantService(db);
    const conversation = await assistantService.createConversation(userId, title, language as SupportedLanguageCode);

    res.status(201).json({
      success: true,
      data: conversation
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/assistant/conversations/:id
router.get('/conversations/:id', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = resolveUserId(req);
    const db = await getDatabase();
    const assistantService = new AssistantService(db);
    const result = await assistantService.getConversation(req.params.id, userId);

    if (!result) {
      res.status(404).json({ success: false, error: 'Conversation not found or unauthorized' });
      return;
    }

    res.json({
      success: true,
      data: result
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/v1/assistant/conversations/:id
router.delete('/conversations/:id', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = resolveUserId(req);
    const db = await getDatabase();
    const assistantService = new AssistantService(db);
    const deleted = await assistantService.deleteConversation(req.params.id, userId);

    res.json({
      success: true,
      data: { deleted }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/assistant/chat
router.post('/chat', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message, conversationId, language = 'en' } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ success: false, error: 'Message content is required.' });
      return;
    }

    const userId = resolveUserId(req);
    const db = await getDatabase();
    const assistantService = new AssistantService(db);

    const result = await assistantService.chat({
      conversationId,
      userId,
      userRole: req.user?.role,
      message: message.trim(),
      language: language as SupportedLanguageCode
    });

    res.json({
      success: true,
      data: result
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/assistant/messages/:id/feedback
router.post('/messages/:id/feedback', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { feedback } = req.body;
    if (feedback !== 'UP' && feedback !== 'DOWN') {
      res.status(400).json({ success: false, error: 'Feedback must be either "UP" or "DOWN".' });
      return;
    }

    const db = await getDatabase();
    const assistantService = new AssistantService(db);
    const updated = await assistantService.setFeedback(req.params.id, feedback);

    res.json({
      success: true,
      data: { updated }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/assistant/suggestions
router.get('/suggestions', (req: AuthenticatedRequest, res: Response) => {
  const lang = (req.query.lang as SupportedLanguageCode) || 'en';
  
  const suggestionsMap: Record<string, string[]> = {
    kn: [
      'ಚಾಮುಂಡಿಪುರಂ ಆರ್.ಒ. ಪ್ಲಾಂಟ್‌ನ ಸ್ಥಿತಿ ಏನು?',
      'ವಾರ್ಡ್ 7 ರಲ್ಲಿ ಸಾರ್ವಜನಿಕ ನೀರಿನ ಸೌಲಭ್ಯ ಹೇಗಿದೆ?',
      'ನೀರಿನ ಸೋರಿಕೆಯನ್ನು ವರದಿ ಮಾಡುವುದು ಹೇಗೆ?',
      'ನೀರು ವಿಶ್ವಾಸಾರ್ಹತೆ ಸ್ಕೋರ್ (NRIE) ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ?'
    ],
    hi: [
      'चामुंडीपुरम जल केंद्र की वर्तमान स्थिति क्या है?',
      'वार्ड 7 में पेयजल की उपलब्धता कैसी है?',
      'जल समस्या या पाइप लीकेज की रिपोर्ट कैसे करें?',
      'वाटर रिलायबिलिटी स्कोर (NRIE) कैसे काम करता है?'
    ],
    ta: [
      'சாமுண்டிபுரம் குடிநீர் மையம் செயல்படுகிறதா?',
      'வார்டு 7 குடிநீர் வசதி நிலவரம் என்ன?',
      'குடிநீர் புகாரை எவ்வாறு பதிவு செய்வது?'
    ],
    te: [
      'చాముండిపురం వాటర్ పాయింట్ పనిచేస్తుందా?',
      'వార్డ్ 7 లో నీటి సరఫరా పరిస్థితి ఏమిటి?',
      'నీటి సమస్యను ఎలా నివేదించాలి?'
    ],
    ur: [
      'کیا چامنڈی پورم واٹر پوائنٹ فعال ہے؟',
      'وارڈ 7 میں پانی کی کیا صورتحال ہے؟',
      'شکایت کیسے درج کریں؟'
    ],
    en: [
      'What is the status of Chamundipuram RO Plant?',
      'Are water points in Ward 7 operational?',
      'How do I report a water leak or contamination?',
      'How is the Water Reliability Score calculated?'
    ]
  };

  res.json({
    success: true,
    data: suggestionsMap[lang] || suggestionsMap['en']
  });
});

export default router;
