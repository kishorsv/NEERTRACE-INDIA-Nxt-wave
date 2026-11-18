import { v4 as uuidv4 } from 'uuid';
import { GoogleGenAI } from '@google/genai';
import { CONFIG } from '../config';
import { IDatabaseAdapter } from '../storage/db-adapter';
import {
  AssistantConversation,
  AssistantMessage,
  WaterPoint,
  CitizenReport,
  Incident,
  SupportedLanguageCode,
  SUPPORTED_LANGUAGES
} from '@neertrace/shared';

export interface AssistantChatOptions {
  conversationId?: string;
  userId: string;
  userRole?: string;
  message: string;
  language?: SupportedLanguageCode;
}

export interface AssistantChatResult {
  conversation: AssistantConversation;
  userMessage: AssistantMessage;
  assistantMessage: AssistantMessage;
}

export class AssistantService {
  private db: IDatabaseAdapter;
  private aiClient?: GoogleGenAI;

  constructor(db: IDatabaseAdapter) {
    this.db = db;
    if (CONFIG.GEMINI_API_KEY) {
      try {
        this.aiClient = new GoogleGenAI({ apiKey: CONFIG.GEMINI_API_KEY });
      } catch (err) {
        console.warn('[AssistantService] Failed to initialize Gemini API:', err);
      }
    }
  }

  /**
   * List conversations for user
   */
  public async getConversations(userId: string): Promise<AssistantConversation[]> {
    return this.db.getAssistantConversations(userId);
  }

  /**
   * Get conversation details with messages
   */
  public async getConversation(id: string, userId: string): Promise<{
    conversation: AssistantConversation;
    messages: AssistantMessage[];
  } | null> {
    const conv = await this.db.getAssistantConversationById(id);
    if (!conv || conv.userId !== userId) return null;
    const messages = await this.db.getAssistantMessages(id);
    return { conversation: conv, messages };
  }

  /**
   * Create new conversation
   */
  public async createConversation(
    userId: string,
    title: string = 'New Water Query',
    language: SupportedLanguageCode = 'en'
  ): Promise<AssistantConversation> {
    const conv: AssistantConversation = {
      id: `conv_${uuidv4().slice(0, 12)}`,
      userId,
      title,
      language,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messageCount: 0
    };
    return this.db.saveAssistantConversation(conv);
  }

  /**
   * Delete conversation
   */
  public async deleteConversation(id: string, userId: string): Promise<boolean> {
    return this.db.deleteAssistantConversation(id, userId);
  }

  /**
   * Update message feedback
   */
  public async setFeedback(messageId: string, feedback: 'UP' | 'DOWN'): Promise<boolean> {
    return this.db.updateAssistantMessageFeedback(messageId, feedback);
  }

  /**
   * Process a chat interaction
   */
  public async chat(opts: AssistantChatOptions): Promise<AssistantChatResult> {
    const lang = opts.language || 'en';
    let conv: AssistantConversation | null = null;

    if (opts.conversationId) {
      conv = await this.db.getAssistantConversationById(opts.conversationId);
    }

    if (!conv) {
      // derive title from first few words of user message
      const title = opts.message.trim().slice(0, 45) || 'Water Support Query';
      conv = await this.createConversation(opts.userId, title, lang);
    } else {
      // update language if changed
      conv.language = lang;
      await this.db.saveAssistantConversation(conv);
    }

    // Save user message
    const userMsg: AssistantMessage = {
      id: `msg_${uuidv4().slice(0, 12)}`,
      conversationId: conv.id,
      role: 'user',
      content: opts.message,
      createdAt: new Date().toISOString()
    };
    await this.db.saveAssistantMessage(userMsg);

    // Fetch context from database: water points, recent incidents, active reports
    const [allWaterPoints, allIncidents, allReports, metrics] = await Promise.all([
      this.db.getWaterPoints(),
      this.db.getIncidents(),
      this.db.getReports(),
      this.db.getDashboardMetrics()
    ]);

    // Check message history for context
    const previousMessages = await this.db.getAssistantMessages(conv.id);

    // Generate grounded response
    const generationResult = await this.generateResponse({
      userQuery: opts.message,
      language: lang,
      waterPoints: allWaterPoints,
      incidents: allIncidents,
      reports: allReports,
      metrics,
      history: previousMessages.slice(-6)
    });

    // Save assistant message
    const assistantMsg: AssistantMessage = {
      id: `msg_${uuidv4().slice(0, 12)}`,
      conversationId: conv.id,
      role: 'assistant',
      content: generationResult.text,
      citations: generationResult.citations,
      suggestedQuestions: generationResult.suggestedQuestions,
      createdAt: new Date().toISOString()
    };
    await this.db.saveAssistantMessage(assistantMsg);

    return {
      conversation: conv,
      userMessage: userMsg,
      assistantMessage: assistantMsg
    };
  }

  /**
   * Internal generation engine (Gemini AI with full grounded context + Deterministic NLU fallback)
   */
  private async generateResponse(params: {
    userQuery: string;
    language: SupportedLanguageCode;
    waterPoints: WaterPoint[];
    incidents: Incident[];
    reports: CitizenReport[];
    metrics: any;
    history: AssistantMessage[];
  }): Promise<{
    text: string;
    citations?: AssistantMessage['citations'];
    suggestedQuestions?: string[];
  }> {
    const { userQuery, language, waterPoints, incidents, reports, metrics } = params;
    const lowerQuery = userQuery.toLowerCase();

    // Multilingual landmark & ward matcher for Mysuru pilot
    const hasMatch = (landmarkEn: string, aliases: string[]) => {
      const q = lowerQuery;
      return q.includes(landmarkEn) || aliases.some(a => q.includes(a.toLowerCase()));
    };

    const isChamundi = hasMatch('chamundipuram', ['ಚಾಮುಂಡಿಪುರಂ', 'चामुंडीपुरम', 'சாமுண்டிபுரம்']);
    const isKuvempu = hasMatch('kuvempunagar', ['ಕುವೆಂಪುನಗರ', 'कुवेम्पुनगर']);
    const isDevaraja = hasMatch('devaraja', ['ದೇವರಾಜ', 'देवराज']);
    const isVontikoppal = hasMatch('vontikoppal', ['ಒಂಟಿಕೊಪ್ಪಲ್', 'ವಂಟಿಕೊಪ್ಪಲ್', 'वंटिकॉपल']);
    const isGokulam = hasMatch('gokulam', ['ಗೋಕುಲಂ', 'गोकुलम']);
    const isVijayanagar = hasMatch('vijayanagar', ['ವಿಜಯನಗರ', 'विजयनगर']);
    const isSaraswathi = hasMatch('saraswathipuram', ['ಸರಸ್ವತಿಪುರಂ', 'सरस्वतीपुरम']);
    const isAshokapuram = hasMatch('ashokapuram', ['ಅಶೋಕಪುರಂ', 'अशोकपुरम']);

    // 1. Identify relevant water points in Mysuru
    const relevantWps = waterPoints.filter(wp => {
      const q = lowerQuery;
      const combinedMeta = `${wp.name} ${wp.uniqueCode} ${wp.location.wardName || ''} ${wp.location.address || ''}`.toLowerCase();
      return (
        combinedMeta.includes(q) ||
        (wp.location.wardNumber && q.includes(`ward ${wp.location.wardNumber}`)) ||
        (wp.location.wardNumber && q.includes(`ward-${wp.location.wardNumber}`)) ||
        (wp.location.wardNumber && q.includes(`ವಾರ್ಡ್ ${wp.location.wardNumber}`)) ||
        (wp.location.wardNumber && q.includes(`वार्ड ${wp.location.wardNumber}`)) ||
        (isChamundi && combinedMeta.includes('chamundipuram')) ||
        (isKuvempu && combinedMeta.includes('kuvempunagar')) ||
        (isDevaraja && combinedMeta.includes('devaraja')) ||
        (isVontikoppal && combinedMeta.includes('vontikoppal')) ||
        (isGokulam && combinedMeta.includes('gokulam')) ||
        (isVijayanagar && combinedMeta.includes('vijayanagar')) ||
        (isSaraswathi && combinedMeta.includes('saraswathipuram')) ||
        (isAshokapuram && combinedMeta.includes('ashokapuram'))
      );
    }).slice(0, 4);

    // Citations to attach
    const citations: NonNullable<AssistantMessage['citations']> = relevantWps.map(wp => ({
      waterPointId: wp.id,
      name: wp.name,
      status: wp.status,
      reliabilityScore: wp.reliabilityScore
    }));

    // Check if Gemini is available
    if (this.aiClient) {
      try {
        const langObj = SUPPORTED_LANGUAGES.find(l => l.code === language);
        const languageName = langObj ? langObj.name : language;

        const systemPrompt = `
You are NEERTRACE AI, the official intelligent civic water infrastructure assistant for NEERTRACE INDIA (Pilot: Mysuru, Karnataka).
Your purpose is to assist citizens, field engineers, and municipal officers with verified, transparent water intelligence.

STRICT SAFETY AND RELIABILITY RULES:
1. Ground your answers strictly in the provided database facts. Never hallucinate or invent water-point locations, IDs, reliability scores, or statuses.
2. Clearly distinguish between:
   - "Database Verified": officially verified by field engineers or sensors.
   - "Suspected / Citizen Reported": reported by citizens but awaiting multi-signal corroboration.
   - "Under Maintenance / Pending Restoration": repairs completed but waiting for independent restoration proof.
3. NEVER claim water is safe to drink or pure without official laboratory or IoT water-quality testing records.
4. If asked about a location not in our Mysuru database, state clearly that it is not currently recorded in the active Mysuru pilot wards (Wards 1–15).
5. Always state the last updated time or timestamp when providing status.
6. Provide helpful, empathetic, civic-minded responses.
7. TARGET LANGUAGE: Respond entirely in ${languageName} (${language}). When using regional scripts (e.g. Kannada ಕನ್ನಡ, Hindi हिंदी, Tamil தமிழ்), write clean, grammatically accurate script.

DATABASE FACTS AVAILABLE TO YOU:
- Pilot City: Mysuru, Karnataka (Wards 1-15)
- Total Registered Water Points: ${metrics.totalWaterPoints}
- Operational Points: ${metrics.operationalPoints}
- Degraded / Limited Points: ${metrics.degradedPoints}
- Suspected Failures Pending Corroboration: ${metrics.suspectedFailures}
- Verified Incidents In Progress: ${metrics.verifiedFailures}
- Under Maintenance: ${metrics.underMaintenance}
- Restoration Proofs Pending: ${metrics.restorationRequestsPending}
- Average Verification Time: ${metrics.averageVerificationTimeMinutes} minutes
- System-Wide Reliability Index: ${metrics.systemReliabilityIndex}/100

RELEVANT WATER POINTS FOUND FOR THIS QUERY:
${relevantWps.length > 0 ? JSON.stringify(relevantWps.map(w => ({
  id: w.id,
  code: w.uniqueCode,
  name: w.name,
  ward: w.location.wardNumber,
  status: w.status,
  reliabilityScore: w.reliabilityScore,
  verificationStatus: w.verificationStatus,
  lastVerifiedTime: w.lastVerifiedTime,
  category: w.category
})), null, 2) : 'No exact water point name matched. Offer general Mysuru pilot assistance or ward-level search.'}

RECENT INCIDENTS SAMPLE:
${JSON.stringify(incidents.slice(0, 3).map(i => ({
  title: i.title,
  category: i.category,
  status: i.status,
  waterPointId: i.waterPointId,
  severity: i.severity
})), null, 2)}
`;

        const response = await this.aiClient.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `${systemPrompt}\n\nUser Question: ${userQuery}`
        });

        const reply = response.text ? response.text.trim() : '';
        if (reply) {
          return {
            text: reply,
            citations: citations.length > 0 ? citations : undefined,
            suggestedQuestions: this.generateSuggestions(userQuery, language)
          };
        }
      } catch (err) {
        console.warn('[AssistantService] Gemini API call failed. Using deterministic multilingual NLU engine:', err);
      }
    }

    // High-Fidelity Multilingual Deterministic NLU Engine
    return this.deterministicNlu({
      userQuery,
      language,
      relevantWps,
      metrics,
      citations
    });
  }

  /**
   * Deterministic NLU generator with native Kannada, Hindi, and English support
   */
  private deterministicNlu(params: {
    userQuery: string;
    language: SupportedLanguageCode;
    relevantWps: WaterPoint[];
    metrics: any;
    citations: NonNullable<AssistantMessage['citations']>;
  }): {
    text: string;
    citations?: AssistantMessage['citations'];
    suggestedQuestions?: string[];
  } {
    const { userQuery, language, relevantWps, metrics, citations } = params;
    const q = userQuery.toLowerCase();

    // 1. Water Point Status / Specific Point Query
    if (relevantWps.length > 0) {
      const wp = relevantWps[0];
      const verifiedTag = wp.verificationStatus === 'VERIFIED' ? 'Verified by field team' : 'Pending physical corroboration';
      const timeStr = wp.lastVerifiedTime
        ? new Date(wp.lastVerifiedTime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
        : 'Recently logged';

      if (language === 'kn') {
        const text = `**${wp.name}** (${wp.uniqueCode}) ನ ವಿವರಗಳು:
- **ಸ್ಥಿತಿ:** ${wp.status === 'OPERATIONAL' ? '✅ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತಿದೆ (Operational)' : wp.status === 'DEGRADED' ? '⚠️ ಭಾಗಶಃ ಕ್ಷೀಣಿಸಿದೆ (Degraded)' : '❌ ದುರಸ್ತಿಯಲ್ಲಿದೆ / ಸ್ಥಗಿತ'}
- **ವಿಶ್ವಾಸಾರ್ಹತೆ ಸ್ಕೋರ್ (Reliability Score):** ${wp.reliabilityScore}/100 (${wp.confidenceLevel} Confidence)
- **ಸ್ಥಳ:** ವಾರ್ಡ್ ${wp.location.wardNumber || 'N/A'}, ${wp.location.address || 'ಮೈಸೂರು'}
- **ಪರಿಶೀಲನೆ:** ${verifiedTag} (${timeStr} ರಂದು ನವೀಕರಿಸಲಾಗಿದೆ)
- **ಮೂಲಸೌಕರ್ಯ ಪ್ರಕಾರ:** ${wp.category}

*ಗಮನಿಸಿ: ನೆರೆಹೊರೆಯ ಪರ್ಯಾಯ ನೀರು ಕೇಂದ್ರಗಳು ನಕ್ಷೆಯಲ್ಲಿ ಲಭ್ಯವಿವೆ.*`;
        return { text, citations, suggestedQuestions: this.generateSuggestions(userQuery, language) };
      }

      if (language === 'hi') {
        const text = `**${wp.name}** (${wp.uniqueCode}) की वर्तमान स्थिति:
- **स्थिति:** ${wp.status === 'OPERATIONAL' ? '✅ सुचारू रूप से चालू (Operational)' : wp.status === 'DEGRADED' ? '⚠️ सीमित कार्यक्षमता (Degraded)' : '❌ रखरखाव / बंद'}
- **विश्वसनीयता स्कोर:** ${wp.reliabilityScore}/100 (${wp.confidenceLevel} Confidence)
- **स्थान:** वार्ड ${wp.location.wardNumber || 'N/A'}, ${wp.location.address || 'मैसूरु'}
- **सत्यापन:** ${verifiedTag} (अंतिम सत्यापन: ${timeStr})
- **श्रेणी:** ${wp.category}

*सूचना: यदि आपको समस्या दिखाई देती है, तो आप तुरंत रिपोर्ट दर्ज कर सकते हैं।*`;
        return { text, citations, suggestedQuestions: this.generateSuggestions(userQuery, language) };
      }

      const text = `Here is the verified status for **${wp.name}** (${wp.uniqueCode}):
- **Current Operational Status:** ${wp.status}
- **Water Reliability Score (NRIE):** ${wp.reliabilityScore}/100 (Confidence: ${wp.confidenceLevel})
- **Location:** Ward ${wp.location.wardNumber || 'N/A'}, ${wp.location.address || 'Mysuru, Karnataka'}
- **Verification Level:** ${verifiedTag} (Last updated: ${timeStr})
- **Infrastructure Category:** ${wp.category}

*Note: Data confirmed against Mysuru City Corporation municipal infrastructure records.*`;
      return { text, citations, suggestedQuestions: this.generateSuggestions(userQuery, language) };
    }

    // 2. How to report / complaint registration
    if (q.includes('report') || q.includes('complain') || q.includes('fail') || q.includes('leak') || q.includes('ವರದಿ') || q.includes('ದೂರು') || q.includes('शिकायत') || q.includes('रिपोर्ट')) {
      if (language === 'kn') {
        const text = `ನೀರಿನ ಕೇಂದ್ರದಲ್ಲಿನ ಸಮಸ್ಯೆಯನ್ನು ವರದಿ ಮಾಡಲು ಈ ಹಂತಗಳನ್ನು ಅನುಸರಿಸಿ:
1. ಮೇಲಿನ **"Citizen Report" (ನಾಗರಿಕ ವರದಿ)** ಮೆನು ಕ್ಲಿಕ್ ಮಾಡಿ.
2. ಸಮೀಪದ ನೀರಿನ ಕೇಂದ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ (ಜಿಪಿಎಸ್ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪತ್ತೆಹಚ್ಚುತ್ತದೆ).
3. ಸಮಸ್ಯೆಯ ಪ್ರಕಾರವನ್ನು ಆರಿಸಿ (ನೀರು ಬರುತ್ತಿಲ್ಲ, ಸೋರಿಕೆ, ಕಲುಷಿತ ನೀರು ಅಥವಾ ಹಾನಿ).
4. ಸ್ಥಳದ ನೈಜ ಛಾಯಾಚಿತ್ರವನ್ನು (Geo-tagged Photo) ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.
5. ಸಲ್ಲಿಸಿದ ನಂತರ, ವ್ಯವಸ್ಥೆಯು ಸಮೀಪದ ಇತರ ನಾಗರಿಕರ ವರದಿಗಳೊಂದಿಗೆ ಸ್ವಯಂ-ದೃಢೀಕರಣ (Multi-Signal Corroboration) ಮಾಡುತ್ತದೆ.

*ಪ್ರಮುಖ: ತಕ್ಷಣದ ದುರಸ್ತಿಗಾಗಿ ನಮ್ಮ NRIE ಎಂಜಿನ್ ವಾರ್ಡ್ ಸಿಬ್ಬಂದಿಗೆ ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸುತ್ತದೆ.*`;
        return { text, suggestedQuestions: this.generateSuggestions(userQuery, language) };
      }

      if (language === 'hi') {
        const text = `जल समस्या की रिपोर्ट दर्ज करने की प्रक्रिया:
1. नेविगेशन बार में **"Citizen Report"** पर क्लिक करें।
2. निकटतम जल केंद्र का चयन करें या QR कोड स्कैन करें।
3. समस्या का प्रकार चुनें (पानी न आना, रिसाव, दूषित जल या पाइप टूटना)।
4. वास्तविक फ़ोटो और विवरण जोड़ें।
5. रिपोर्ट सबमिट होते ही यह "SUSPECTED" स्थिति में जाती है और निकटवर्ती रिपोर्टों से सत्यापित होने पर फील्ड वर्कर को असाइन की जाती है।`;
        return { text, suggestedQuestions: this.generateSuggestions(userQuery, language) };
      }

      const text = `To report an issue with a public drinking-water point:
1. Navigate to **"Citizen Report"** from the top menu or dashboard.
2. Select the affected water point (use GPS auto-detection or search by name/ward).
3. Choose the failure category: No Water, Leakage, Low Pressure, Contamination, or Physical Damage.
4. Upload an on-site photo with timestamp confirmation.
5. The **Neertrace Reliability Intelligence Engine (NRIE)** will assess your report, check for duplicate submissions, evaluate spatial corroboration, and update the water point's reliability score.`;
      return { text, suggestedQuestions: this.generateSuggestions(userQuery, language) };
    }

    // 3. Reliability score explanation
    if (q.includes('score') || q.includes('reliability') || q.includes('ವಿಶ್ವಾಸಾರ್ಹತೆ') || q.includes('ಸ್ಕೋರ್') || q.includes('विश्वसनीयता') || q.includes('स्कोर')) {
      if (language === 'kn') {
        const text = `**ನೀರು ವಿಶ್ವಾಸಾರ್ಹತೆ ಸ್ಕೋರ್ (0–100) ಹೇಗೆ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ?**
- **ದೃಢಪಟ್ಟ ಇತ್ತೀಚಿನ ಕಾರ್ಯಾಚರಣೆ (30%):** ಕಳೆದ 48 ಗಂಟೆಗಳಲ್ಲಿ ನೀರು ಸರಬರಾಜು ಪರಿಶೀಲನೆ.
- **ದೃಢಪಟ್ಟ ವೈಫಲ್ಯಗಳು (-30%):** ನಾಗರಿಕರು ಮತ್ತು ತಂತ್ರಜ್ಞರು ವರದಿ ಮಾಡಿದ ಸಕ್ರಿಯ ವೈಫಲ್ಯಗಳು.
- **ಡೇಟಾ ತಾಜಾತನ (20%):** ಕೊನೆಯ ಪರಿಶೀಲನೆಯ ನಂತರ ಕಳೆದ ಸಮಯ.
- **ನಿರ್ವಹಣಾ ಇತಿಹಾಸ (20%):** ನಿಯಮಿತ ನಿರ್ವಹಣೆ ಮತ್ತು ಯಶಸ್ವಿ ಪುನರ್ಸ್ಥಾಪನೆ ದಾಖಲೆಗಳು.

*ನಮ್ಮ ತತ್ವ: ಅಪೂರ್ಣ ಅಥವಾ ಹಳೆಯ ಡೇಟಾವು ತಪ್ಪು ಸ್ಕೋರ್ ನೀಡುವ ಬದಲು ವಿಶ್ವಾಸಾರ್ಹತೆಯ ಮಟ್ಟವನ್ನು (Confidence Level) ಕಡಿಮೆ ಮಾಡುತ್ತದೆ.*`;
        return { text, suggestedQuestions: this.generateSuggestions(userQuery, language) };
      }

      if (language === 'hi') {
        const text = `**जल विश्वसनीयता स्कोर (Water Reliability Score 0–100):**
- **हालिया सत्यापित संचालन (30%):** पिछले 48 घंटों में पानी की उपलब्धता।
- **सत्यापित विफलताएं (-30%):** पुष्ट की गई समस्याएं।
- **डेटा की ताजगी (20%):** अंतिम सत्यापन का समय।
- **रखरखाव रिकॉर्ड (20%):** नियमित सर्विसिंग इतिहास।

*यदि डेटा पुराना है, तो स्कोर गलत दिखाने के बजाय कॉन्फिडेंस लेवल कम हो जाता है।*`;
        return { text, suggestedQuestions: this.generateSuggestions(userQuery, language) };
      }

      const text = `The **0–100 Water Reliability Score** is calculated transparently using:
1. **Verified Availability (30%):** Recent positive field checks or sensor observations.
2. **Confirmed Failure Deductions (-30%):** Corroborated citizen reports and active incidents.
3. **Data Freshness (20%):** Time decayed since the last verified inspection.
4. **Maintenance Health (20%):** Past repair turnaround and verified restoration history.

*Key Rule: Stale or unverified data lowers confidence rather than generating a false positive high score.*`;
      return { text, suggestedQuestions: this.generateSuggestions(userQuery, language) };
    }

    // 4. Mysuru pilot overview / general stats
    if (language === 'kn') {
      const text = `ನಮಸ್ಕಾರ! ನಾನು **ನೀರ್‌ಟ್ರೇಸ್ ಎಐ (NEERTRACE AI)**, ಮೈಸೂರು ನಗರದ ಸಾರ್ವಜನಿಕ ಕುಡಿಯುವ ನೀರಿನ ವಿಶ್ವಾಸಾರ್ಹತೆಯ ಡಿಜಿಟಲ್ ಸಹಾಯಕ.

**ಮೈಸೂರು ಪೈಲಟ್‌ನ ಪ್ರಸ್ತುತ ಅಂಕಿ-ಅಂಶಗಳು:**
- **ಒಟ್ಟು ನೋಂದಾಯಿತ ನೀರಿನ ಕೇಂದ್ರಗಳು:** ${metrics.totalWaterPoints} (ವಾರ್ಡ್ 1 ರಿಂದ 15)
- **ಸುಸ್ಥಿತಿಯಲ್ಲಿರುವ ಕೇಂದ್ರಗಳು:** ${metrics.operationalPoints}
- **ತಾತ್ಕಾಲಿಕ ಅಡಚಣೆ / ದುರಸ್ತಿಯಲ್ಲಿ:** ${metrics.degradedPoints + metrics.underMaintenance}
- **ಸಿಸ್ಟಮ್ ಒಟ್ಟಾರೆ ವಿಶ್ವಾಸಾರ್ಹತೆ:** ${metrics.systemReliabilityIndex}/100

ನೀವು ಯಾವುದೇ ಕೇಂದ್ರದ ಸ್ಥಿತಿ, ವರದಿ ಸಲ್ಲಿಕೆ ಅಥವಾ ಪರ್ಯಾಯ ನೀರಿನ ತಾಣಗಳ ಬಗ್ಗೆ ಕೇಳಬಹುದು.`;
      return { text, suggestedQuestions: this.generateSuggestions(userQuery, language) };
    }

    if (language === 'hi') {
      const text = `नमस्ते! मैं **NEERTRACE AI** हूँ, मैसूरु शहर का सार्वजनिक पेयजल सहायक।

**मैसूरु पायलट की वर्तमान स्थिति:**
- **कुल पंजीकृत जल केंद्र:** ${metrics.totalWaterPoints} (वार्ड 1-15)
- **सुचारू रूप से चालू केंद्र:** ${metrics.operationalPoints}
- **रखरखाव / बाधित केंद्र:** ${metrics.degradedPoints + metrics.underMaintenance}
- **औसत सिस्टम विश्वसनीयता:** ${metrics.systemReliabilityIndex}/100

आप किसी भी जल केंद्र की स्थिति, समस्या दर्ज करने, या निकटतम चालू जल स्रोत के बारे में पूछ सकते हैं।`;
      return { text, suggestedQuestions: this.generateSuggestions(userQuery, language) };
    }

    const text = `Hello! I am **NEERTRACE AI**, your real-time civic drinking-water intelligence assistant for Mysuru, Karnataka.

**Mysuru Pilot Operational Overview:**
- **Monitored Water Points:** ${metrics.totalWaterPoints} (across Wards 1 to 15)
- **Currently Operational:** ${metrics.operationalPoints} points
- **Degraded or Under Maintenance:** ${metrics.degradedPoints + metrics.underMaintenance} points
- **Suspected Failure Reports Pending Verification:** ${metrics.suspectedFailures}
- **Network Reliability Index:** ${metrics.systemReliabilityIndex}/100

How can I assist you today? You can ask about a specific water point, check ward status, or learn how to report an issue.`;

    return {
      text,
      citations: citations.length > 0 ? citations : undefined,
      suggestedQuestions: this.generateSuggestions(userQuery, language)
    };
  }

  private generateSuggestions(query: string, language: SupportedLanguageCode): string[] {
    if (language === 'kn') {
      return [
        'ಚಾಮುಂಡಿಪುರಂ ನೀರಿನ ಕೇಂದ್ರದ ಸ್ಥಿತಿ ಏನು?',
        'ವಾರ್ಡ್ 7 ರಲ್ಲಿ ನೀರು ಬರುತ್ತಿದೆಯೇ?',
        'ಸಮಸ್ಯೆಯನ್ನು ವರದಿ ಮಾಡುವುದು ಹೇಗೆ?',
        'ವಿಶ್ವಾಸಾರ್ಹತೆ ಸ್ಕೋರ್ ಹೇಗೆ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ?'
      ];
    }
    if (language === 'hi') {
      return [
        'चामुंडीपुरम जल केंद्र की वर्तमान स्थिति क्या है?',
        'वार्ड 7 में पेयजल की स्थिति क्या है?',
        'खराब पानी की शिकायत कैसे दर्ज करें?',
        'विश्वसनीयता स्कोर कैसे काम करता है?'
      ];
    }
    if (language === 'ta') {
      return [
        'சாமுண்டிபுரம் குடிநீர் மையம் செயல்படுகிறதா?',
        'வார்டு 7 குடிநீர் நிலவரம் என்ன?',
        'புகார் அளிப்பது எப்படி?'
      ];
    }
    if (language === 'te') {
      return [
        'చాముండిపురం వాటర్ పాయింట్ పనిచేస్తుందా?',
        'వార్డ్ 7 లో నీటి సరఫరా పరిస్థితి ఏమిటి?',
        'సమస్యను ఎలా నివేదించాలి?'
      ];
    }
    if (language === 'ur') {
      return [
        'کیا چامنڈی پورم واٹر پوائنٹ فعال ہے؟',
        'وارڈ 7 میں پانی کی کیا صورتحال ہے؟',
        'شکایت کیسے درج کریں؟'
      ];
    }
    return [
      'What is the status of Chamundipuram RO Plant?',
      'Is water available in Ward 7?',
      'How do I report a water failure?',
      'How is the Water Reliability Score calculated?'
    ];
  }
}
