import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { app } from '../backend/src/server';
import { getDatabase } from '../backend/src/storage';
import { TranslationService } from '../backend/src/services/translation-service';
import { SUPPORTED_LANGUAGES, RTL_LANGUAGES } from '@neertrace/shared';

describe('NEERTRACE Multilingual & AI Assistant Test Suite', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    const db = await getDatabase();
    await db.init();

    await new Promise<void>((resolve, reject) => {
      server = app.listen(5077, '127.0.0.1', () => resolve());
      server.on('error', reject);
    });
    baseUrl = 'http://127.0.0.1:5077';
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  describe('1. Supported Languages & RTL Architecture', () => {
    it('should include 23 Indian languages and 12 international languages', () => {
      expect(SUPPORTED_LANGUAGES.length).toBeGreaterThanOrEqual(35);

      const kannada = SUPPORTED_LANGUAGES.find(l => l.code === 'kn');
      expect(kannada).toBeDefined();
      expect(kannada?.name).toBe('Kannada');
      expect(kannada?.nativeName).toBe('ಕನ್ನಡ');
      expect(kannada?.speechCode).toBe('kn-IN');

      const hindi = SUPPORTED_LANGUAGES.find(l => l.code === 'hi');
      expect(hindi).toBeDefined();
      expect(hindi?.nativeName).toBe('हिन्दी');

      const urdu = SUPPORTED_LANGUAGES.find(l => l.code === 'ur');
      expect(urdu).toBeDefined();
      expect(urdu?.direction).toBe('rtl');
      expect(RTL_LANGUAGES).toContain('ur');
      expect(RTL_LANGUAGES).toContain('ar');
    });

    it('should return the full language catalog via REST API', async () => {
      const res = await fetch(`${baseUrl}/api/v1/translate/languages`);
      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(Array.isArray(body.data)).toBe(true);
      expect(body.data.length).toBeGreaterThanOrEqual(35);
    });
  });

  describe('2. Translation Engine & Offline Caching', () => {
    it('should translate core civic status offline into Kannada and Hindi', async () => {
      const resKn = await fetch(`${baseUrl}/api/v1/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'OPERATIONAL',
          targetLanguage: 'kn'
        })
      });
      const dataKn = await resKn.json();
      expect(resKn.status).toBe(200);
      expect(dataKn.success).toBe(true);
      expect(dataKn.data.translatedText).toBe('ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತಿದೆ');
      expect(dataKn.data.provider).toBe('LOCAL_DICTIONARY');

      const resHi = await fetch(`${baseUrl}/api/v1/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'OPERATIONAL',
          targetLanguage: 'hi'
        })
      });
      const dataHi = await resHi.json();
      expect(resHi.status).toBe(200);
      expect(dataHi.data.translatedText).toContain('चालू');
    });

    it('should cache repeated translation requests in the database', async () => {
      const db = await getDatabase();
      const translationService = new TranslationService(db);

      const first = await translationService.translateText('Water is not flowing', 'kn', 'en');
      expect(first.translatedText).toBe('ನೀರು ಬರುತ್ತಿಲ್ಲ');

      // Second call should return from database cache
      const second = await translationService.translateText('Water is not flowing', 'kn', 'en');
      expect(second.translatedText).toBe('ನೀರು ಬರುತ್ತಿಲ್ಲ');
      expect(second.provider).toBe('CACHE');
    });
  });

  describe('3. NEERTRACE AI Assistant Engine', () => {
    it('should generate grounded answers and citations for Mysuru water points in English', async () => {
      const res = await fetch(`${baseUrl}/api/v1/assistant/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': 'test-session-1'
        },
        body: JSON.stringify({
          message: 'What is the status of Chamundipuram water point?',
          language: 'en'
        })
      });

      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.conversation).toBeDefined();
      expect(body.data.assistantMessage).toBeDefined();
      expect(body.data.assistantMessage.content).toContain('Chamundipuram');
      expect(body.data.assistantMessage.citations).toBeDefined();
      expect(body.data.assistantMessage.citations.length).toBeGreaterThan(0);
    });

    it('should generate grounded answers in native Kannada for Mysuru citizens', async () => {
      const res = await fetch(`${baseUrl}/api/v1/assistant/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': 'test-session-2'
        },
        body: JSON.stringify({
          message: 'ಚಾಮುಂಡಿಪುರಂ ನೀರಿನ ಕೇಂದ್ರದ ಸ್ಥಿತಿ ಏನು?',
          language: 'kn'
        })
      });

      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.assistantMessage.content).toContain('ವಿವರಗಳು');
      expect(body.data.assistantMessage.suggestedQuestions.length).toBeGreaterThan(0);
    });

    it('should provide language-specific suggested questions', async () => {
      const resKn = await fetch(`${baseUrl}/api/v1/assistant/suggestions?lang=kn`);
      const bodyKn = await resKn.json();
      expect(resKn.status).toBe(200);
      expect(bodyKn.success).toBe(true);
      expect(bodyKn.data.length).toBeGreaterThan(0);
      expect(bodyKn.data[0]).toContain('ಚಾಮುಂಡಿಪುರಂ');

      const resHi = await fetch(`${baseUrl}/api/v1/assistant/suggestions?lang=hi`);
      const bodyHi = await resHi.json();
      expect(resHi.status).toBe(200);
      expect(bodyHi.data[0]).toContain('चामुंडीपुरम');
    });

    it('should accept and store thumbs up/down feedback for assistant messages', async () => {
      // Create message via chat
      const chatRes = await fetch(`${baseUrl}/api/v1/assistant/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': 'test-feedback-session'
        },
        body: JSON.stringify({
          message: 'How is reliability score calculated?',
          language: 'en'
        })
      });
      const chatBody = await chatRes.json();
      const msgId = chatBody.data.assistantMessage.id;

      // Submit feedback
      const fbRes = await fetch(`${baseUrl}/api/v1/assistant/messages/${msgId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback: 'UP' })
      });
      const fbBody = await fbRes.json();
      expect(fbRes.status).toBe(200);
      expect(fbBody.data.updated).toBe(true);
    });
  });
});
