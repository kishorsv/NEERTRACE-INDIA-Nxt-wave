import { Router, Request, Response } from 'express';
import { getDatabase } from '../storage';
import { aiService } from '../services/ai-service';

const router = Router();

// POST /api/v1/ai/analyze-incident
router.post('/analyze-incident', async (req: Request, res: Response) => {
  try {
    const { incidentId } = req.body;
    if (!incidentId) {
      res.status(400).json({ success: false, error: 'incidentId is required.' });
      return;
    }

    const db = await getDatabase();
    const incident = await db.getIncidentById(incidentId);
    if (!incident) {
      res.status(404).json({ success: false, error: 'Incident not found.' });
      return;
    }

    const waterPoint = await db.getWaterPointById(incident.waterPointId);
    if (!waterPoint) {
      res.status(404).json({ success: false, error: 'Water point not found.' });
      return;
    }

    const allReports = await db.getReports({ waterPointId: waterPoint.id });
    const incidentReports = allReports.filter(r => incident.reportIds.includes(r.id));

    const analysis = await aiService.analyzeIncident(incident, incidentReports, waterPoint);

    res.json({
      success: true,
      data: analysis
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/ai/explain-score
router.post('/explain-score', async (req: Request, res: Response) => {
  try {
    const { waterPointId } = req.body;
    if (!waterPointId) {
      res.status(400).json({ success: false, error: 'waterPointId is required.' });
      return;
    }

    const db = await getDatabase();
    const waterPoint = await db.getWaterPointById(waterPointId);
    if (!waterPoint) {
      res.status(404).json({ success: false, error: 'Water point not found.' });
      return;
    }

    let activeIncident = null;
    if (waterPoint.activeIncidentId) {
      activeIncident = await db.getIncidentById(waterPoint.activeIncidentId);
    }
    const verifications = await db.getVerifications(waterPoint.id);

    const breakdown = (await import('@neertrace/shared')).calculateReliabilityScore(
      waterPoint,
      activeIncident,
      verifications
    );

    const explanation = aiService.generateReliabilityExplanation(
      waterPoint.name,
      breakdown.score,
      breakdown.reasons
    );

    res.json({
      success: true,
      data: {
        score: breakdown.score,
        confidenceLevel: breakdown.confidenceLevel,
        explanation,
        breakdown
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
