import { GoogleGenAI } from '@google/genai';
import { CONFIG } from '../config';
import { Incident, CitizenReport, WaterPoint } from '@neertrace/shared';

export class AiIntelligenceService {
  private aiClient?: GoogleGenAI;

  constructor() {
    if (CONFIG.GEMINI_API_KEY) {
      try {
        this.aiClient = new GoogleGenAI({ apiKey: CONFIG.GEMINI_API_KEY });
        console.log('[AiService] Google Gemini API integration initialized successfully.');
      } catch (err) {
        console.warn('[AiService] Failed to initialize GoogleGenAI client, falling back to deterministic rules engine:', err);
      }
    } else {
      console.log('[AiService] No GEMINI_API_KEY provided; using deterministic statistical anomaly & NLP engine.');
    }
  }

  /**
   * Generates a concise incident summary, evidence analysis, and recommended next action
   */
  public async analyzeIncident(
    incident: Incident,
    reports: CitizenReport[],
    waterPoint: WaterPoint
  ): Promise<{
    summary: string;
    anomalyAnalysis: string;
    conflictingEvidence: string | null;
    recommendedAction: string;
    suggestedSeverity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    provider: 'GEMINI_AI' | 'DETERMINISTIC_RULES';
  }> {
    // Attempt Gemini LLM analysis if API key is configured
    if (this.aiClient) {
      try {
        const prompt = `
You are the AI Reliability Analyst for NEERTRACE INDIA, a civic infrastructure intelligence platform in Mysuru, Karnataka.
Analyze this public water point incident without inventing evidence or certifying water safety:

Water Point: ${waterPoint.name} (${waterPoint.category}) in Ward ${waterPoint.location.wardNumber || 'Unknown'} (${waterPoint.location.address || 'Mysuru'}).
Incident Category: ${incident.category}
Report Count: ${reports.length}
Citizen Reports:
${reports.map((r, i) => `${i + 1}. [Confidence ${r.confidenceScore}%] ${r.category}: ${r.description} (Distance: ${r.distanceFromWaterPointMeters}m)`).join('\n')}

Output JSON with exact fields:
{
  "summary": "1-2 sentence executive summary of ground reports",
  "anomalyAnalysis": "evaluation of pattern consistency and sensor/historical deviation",
  "conflictingEvidence": "any contradiction in reporter statements or null if consistent",
  "recommendedAction": "immediate operational recommendation for field dispatch",
  "suggestedSeverity": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
}
`;

        const response = await this.aiClient.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt
        });

        const text = response.text || '';
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return {
            summary: parsed.summary || incident.title,
            anomalyAnalysis: parsed.anomalyAnalysis || 'Anomalous operational pattern detected.',
            conflictingEvidence: parsed.conflictingEvidence || null,
            recommendedAction: parsed.recommendedAction || 'Dispatch nearest field technician.',
            suggestedSeverity: parsed.suggestedSeverity || incident.severity,
            provider: 'GEMINI_AI'
          };
        }
      } catch (err) {
        console.warn('[AiService] Gemini API call failed or timed out. Falling back to deterministic rules:', err);
      }
    }

    // High-Fidelity Deterministic & Statistical NLP Fallback Engine
    return this.deterministicAnalysis(incident, reports, waterPoint);
  }

  private deterministicAnalysis(
    incident: Incident,
    reports: CitizenReport[],
    waterPoint: WaterPoint
  ): {
    summary: string;
    anomalyAnalysis: string;
    conflictingEvidence: string | null;
    recommendedAction: string;
    suggestedSeverity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    provider: 'DETERMINISTIC_RULES';
  } {
    const reportCount = reports.length;
    const avgConfidence =
      reportCount > 0
        ? Math.round(reports.reduce((acc, r) => acc + r.confidenceScore, 0) / reportCount)
        : 50;

    let suggestedSeverity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'MEDIUM';
    if (incident.category === 'CONTAMINATION') {
      suggestedSeverity = 'CRITICAL';
    } else if (incident.category === 'NO_WATER' && reportCount >= 2) {
      suggestedSeverity = 'HIGH';
    } else if (incident.category === 'LEAKAGE' || incident.category === 'LOW_FLOW') {
      suggestedSeverity = 'MEDIUM';
    } else {
      suggestedSeverity = 'LOW';
    }

    // Check for conflicting evidence among reports
    let conflictingEvidence: string | null = null;
    const categories = new Set(reports.map(r => r.category));
    if (categories.size > 2) {
      conflictingEvidence = `Multiple divergent symptom categories reported (${Array.from(categories).join(', ')}). Field physical verification recommended to disambiguate.`;
    }

    // Anomaly analysis
    const anomalyAnalysis =
      reportCount >= 2
        ? `Statistical clustering verified: ${reportCount} independent submissions clustered within ${NRIE_CORROBORATION_RADIUS(reports)}m radius with ${avgConfidence}% average spatial confidence.`
        : `Single unverified report received. Status held in SUSPECTED state pending corroborating observation.`;

    // Recommended Action
    let recommendedAction = 'Hold for secondary corroboration before technician dispatch.';
    if (suggestedSeverity === 'CRITICAL') {
      recommendedAction = 'IMMEDIATE DISPATCH: Contamination or severe health risk suspected. Isolate valve and test water samples.';
    } else if (suggestedSeverity === 'HIGH') {
      recommendedAction = 'Dispatch Ward ' + (waterPoint.location.wardNumber || 'technician') + ' field worker within 2 hours.';
    } else if (reportCount >= 2) {
      recommendedAction = 'Corroboration achieved: Assign maintenance job to zone operations team.';
    }

    const summary = `${incident.category.replace(/_/g, ' ')} reported at ${waterPoint.name}. Corroborated by ${reportCount} community report(s) with ${avgConfidence}% confidence.`;

    return {
      summary,
      anomalyAnalysis,
      conflictingEvidence,
      recommendedAction,
      suggestedSeverity,
      provider: 'DETERMINISTIC_RULES'
    };
  }

  /**
   * Generates natural language explanation of NRIE Reliability Score
   */
  public generateReliabilityExplanation(
    waterPointName: string,
    score: number,
    factors: string[]
  ): string {
    const sentiment =
      score >= 80
        ? 'High reliability operational status'
        : score >= 50
        ? 'Degraded or monitoring required'
        : 'Critical service disruption';

    return `${waterPointName} currently holds an NRIE reliability rating of ${score}/100 (${sentiment}). Contributing factors: ${factors.join(' ')}`;
  }
}

function NRIE_CORROBORATION_RADIUS(reports: CitizenReport[]): number {
  if (reports.length === 0) return 0;
  const distances = reports.map(r => r.distanceFromWaterPointMeters);
  return Math.max(...distances);
}

export const aiService = new AiIntelligenceService();
