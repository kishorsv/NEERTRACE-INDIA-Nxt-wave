import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../storage';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { calculateReliabilityScore, VerificationRecord } from '@neertrace/shared';

const router = Router();

// GET /api/v1/verifications
router.get('/', async (req: Request, res: Response) => {
  try {
    const { waterPointId } = req.query;
    const db = await getDatabase();
    const records = await db.getVerifications(waterPointId ? String(waterPointId) : undefined);
    res.json({ success: true, count: records.length, data: records });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/verifications (Restricted: FIELD_WORKER, OPERATIONS_MANAGER, SUPER_ADMIN)
router.post(
  '/',
  authenticate,
  requireRole(['FIELD_WORKER', 'OPERATIONS_MANAGER', 'SUPER_ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        waterPointId,
        incidentId,
        isWaterFlowing,
        flowRateRating = 'NORMAL',
        waterQualityObservations,
        photoUrl,
        latitude,
        longitude,
        notes
      } = req.body;

      if (!waterPointId || typeof isWaterFlowing !== 'boolean' || !latitude || !longitude) {
        res.status(400).json({
          success: false,
          error: 'waterPointId, isWaterFlowing, latitude, and longitude are required.'
        });
        return;
      }

      const db = await getDatabase();
      const waterPoint = await db.getWaterPointById(waterPointId);
      if (!waterPoint) {
        res.status(404).json({ success: false, error: 'Target water point not found.' });
        return;
      }

      const verifier = req.user!;
      const record: VerificationRecord = {
        id: `ver-${uuidv4().slice(0, 8)}`,
        incidentId,
        waterPointId,
        verifierId: verifier.id,
        verifierName: verifier.name,
        verifierRole: verifier.role,
        method: 'PHYSICAL_INSPECTION',
        isWaterFlowing,
        flowRateRating,
        waterQualityObservations,
        photoUrl,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        notes: notes || 'Physical inspection logged by authorized field staff.',
        timestamp: new Date().toISOString()
      };

      await db.saveVerification(record);

      // Update water point lastVerifiedTime and recalculate reliability score
      let activeIncident = null;
      if (waterPoint.activeIncidentId) {
        activeIncident = await db.getIncidentById(waterPoint.activeIncidentId);
      }

      const allVerifications = await db.getVerifications(waterPoint.id);
      const newScore = calculateReliabilityScore(
        {
          ...waterPoint,
          lastVerifiedTime: record.timestamp,
          evidenceCount: (waterPoint.evidenceCount || 0) + 1
        },
        activeIncident,
        allVerifications
      );

      await db.updateWaterPoint(waterPoint.id, {
        lastVerifiedTime: record.timestamp,
        verificationStatus: 'VERIFIED',
        reliabilityScore: newScore.score,
        confidenceLevel: newScore.confidenceLevel,
        evidenceCount: (waterPoint.evidenceCount || 0) + 1
      });

      // Audit log
      await db.saveAuditLog({
        id: `aud-${uuidv4().slice(0, 8)}`,
        actorId: verifier.id,
        actorName: verifier.name,
        actorRole: verifier.role,
        action: 'SUBMIT_VERIFICATION',
        targetType: 'WATER_POINT',
        targetId: waterPoint.id,
        details: { isWaterFlowing, flowRateRating, newScore: newScore.score },
        timestamp: new Date().toISOString()
      });

      res.status(201).json({
        success: true,
        message: 'Physical verification recorded successfully.',
        data: record
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

export default router;
