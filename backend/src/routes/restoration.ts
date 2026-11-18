import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../storage';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import {
  evaluateRestorationProof,
  calculateDistanceMeters,
  calculateReliabilityScore,
  RestorationObservation
} from '@neertrace/shared';
import { notificationService } from '../services/notification-service';

const router = Router();

// GET /api/v1/restoration/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const proof = await db.getRestorationProofById(req.params.id);
    if (!proof) {
      res.status(404).json({ success: false, error: 'Restoration proof request not found.' });
      return;
    }

    const waterPoint = await db.getWaterPointById(proof.waterPointId);
    const incident = await db.getIncidentById(proof.incidentId);

    res.json({
      success: true,
      data: {
        ...proof,
        waterPoint,
        incident
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/restoration/incident/:incidentId
router.get('/incident/:incidentId', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const proof = await db.getRestorationProofByIncident(req.params.incidentId);
    if (!proof) {
      res.status(404).json({ success: false, error: 'No restoration proof record found for this incident.' });
      return;
    }
    res.json({ success: true, data: proof });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/restoration/:id/observe
// "Collect new independent observations; mark the water point restored only when configured verification requirements are met"
router.post(
  '/:id/observe',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { isWaterFlowing, pressureSufficient = true, photoUrl, latitude, longitude, notes } = req.body;

      if (typeof isWaterFlowing !== 'boolean' || !latitude || !longitude) {
        res.status(400).json({
          success: false,
          error: 'isWaterFlowing, latitude, and longitude are required.'
        });
        return;
      }

      const db = await getDatabase();
      const proof = await db.getRestorationProofById(req.params.id);
      if (!proof) {
        res.status(404).json({ success: false, error: 'Restoration proof request not found.' });
        return;
      }

      if (proof.status === 'RESTORED_VERIFIED') {
        res.status(400).json({ success: false, error: 'This water point has already been fully verified and restored.' });
        return;
      }

      const waterPoint = await db.getWaterPointById(proof.waterPointId);
      if (!waterPoint) {
        res.status(404).json({ success: false, error: 'Target water point not found.' });
        return;
      }

      // Calculate distance from water point
      const dist = calculateDistanceMeters(
        parseFloat(latitude),
        parseFloat(longitude),
        waterPoint.location.latitude,
        waterPoint.location.longitude
      );

      const observer = req.user!;
      const newObs: RestorationObservation = {
        observerId: observer.id,
        observerName: observer.name,
        observerRole: observer.role,
        isWaterFlowing: Boolean(isWaterFlowing),
        pressureSufficient: Boolean(pressureSufficient),
        photoUrl,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        distanceMeters: dist,
        timestamp: new Date().toISOString(),
        notes
      };

      // Run NRIE Restoration Proof Evaluation Engine
      const evaluation = evaluateRestorationProof(proof, newObs);

      // Append observation
      const updatedObservations = [...proof.observations, newObs];
      let restoredAt = proof.restoredAt;

      if (evaluation.isResolved) {
        restoredAt = new Date().toISOString();
      }

      const updatedProof = await db.updateRestorationProof(proof.id, {
        status: evaluation.newStatus,
        observations: updatedObservations,
        verificationConfidence: evaluation.confidenceScore,
        restoredAt
      });

      // If requirements are met (Restoration Verified!):
      if (evaluation.isResolved) {
        // 1. Resolve Incident
        await db.updateIncident(proof.incidentId, {
          status: 'RESOLVED',
          resolvedAt: new Date().toISOString(),
          aiExplanation: `Restoration confirmed via ${updatedObservations.length} independent verified observations.`
        });

        // 2. Transition Water Point to OPERATIONAL
        const verifications = await db.getVerifications(waterPoint.id);
        const restoredScore = calculateReliabilityScore(
          {
            ...waterPoint,
            status: 'OPERATIONAL',
            lastVerifiedTime: new Date().toISOString(),
            evidenceCount: (waterPoint.evidenceCount || 0) + 1
          },
          null,
          verifications
        );

        await db.updateWaterPoint(waterPoint.id, {
          status: 'OPERATIONAL',
          activeIncidentId: null,
          lastVerifiedTime: new Date().toISOString(),
          reliabilityScore: restoredScore.score,
          confidenceLevel: restoredScore.confidenceLevel
        });

        // 3. Create Verification Record
        await db.saveVerification({
          id: `ver-${uuidv4().slice(0, 8)}`,
          incidentId: proof.incidentId,
          waterPointId: waterPoint.id,
          verifierId: observer.id,
          verifierName: observer.name,
          verifierRole: observer.role,
          method: 'PHYSICAL_INSPECTION',
          isWaterFlowing: true,
          flowRateRating: 'NORMAL',
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          photoUrl,
          notes: `Restoration proof verified by ${updatedObservations.length} independent inspections. Water service confirmed operational.`,
          timestamp: new Date().toISOString()
        });

        // 4. Audit Log
        await db.saveAuditLog({
          id: `aud-${uuidv4().slice(0, 8)}`,
          actorId: observer.id,
          actorName: observer.name,
          actorRole: observer.role,
          action: 'CONFIRM_RESTORATION',
          targetType: 'RESTORATION',
          targetId: proof.id,
          details: { observationsCount: updatedObservations.length, confidence: evaluation.confidenceScore },
          timestamp: new Date().toISOString()
        });

        // 5. Notify Operations & Dashboard
        notificationService.broadcast({
          type: 'RESTORATION_CONFIRMED',
          payload: {
            waterPointId: waterPoint.id,
            waterPointName: waterPoint.name,
            incidentId: proof.incidentId,
            proof: updatedProof
          }
        });
      }

      res.json({
        success: true,
        isResolved: evaluation.isResolved,
        message: evaluation.explanation,
        data: updatedProof
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// POST /api/v1/restoration/:id/override (Restricted: OPERATIONS_MANAGER, SUPER_ADMIN)
// "An administrator must be able to override a status with a documented reason and audit record"
router.post(
  '/:id/override',
  authenticate,
  requireRole(['OPERATIONS_MANAGER', 'SUPER_ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { overrideReason, forceStatus } = req.body;
      if (!overrideReason) {
        res.status(400).json({ success: false, error: 'Documented overrideReason is required for governance audit.' });
        return;
      }

      const db = await getDatabase();
      const proof = await db.getRestorationProofById(req.params.id);
      if (!proof) {
        res.status(404).json({ success: false, error: 'Restoration proof request not found.' });
        return;
      }

      const waterPoint = await db.getWaterPointById(proof.waterPointId);
      if (!waterPoint) {
        res.status(404).json({ success: false, error: 'Target water point not found.' });
        return;
      }

      const targetStatus = forceStatus === 'RESTORED' ? 'RESTORED_VERIFIED' : 'REJECTED_STILL_BROKEN';
      const updatedProof = await db.updateRestorationProof(proof.id, {
        status: targetStatus,
        adminOverrideReason: overrideReason,
        verificationConfidence: targetStatus === 'RESTORED_VERIFIED' ? 100 : 20,
        restoredAt: targetStatus === 'RESTORED_VERIFIED' ? new Date().toISOString() : undefined
      });

      if (targetStatus === 'RESTORED_VERIFIED') {
        await db.updateIncident(proof.incidentId, {
          status: 'RESOLVED',
          resolvedAt: new Date().toISOString(),
          aiExplanation: `Administrator override applied: ${overrideReason}`
        });

        await db.updateWaterPoint(waterPoint.id, {
          status: 'OPERATIONAL',
          activeIncidentId: null,
          lastVerifiedTime: new Date().toISOString(),
          reliabilityScore: 92,
          confidenceLevel: 'HIGH'
        });
      }

      // Record detailed governance audit log
      await db.saveAuditLog({
        id: `aud-${uuidv4().slice(0, 8)}`,
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'ADMIN_OVERRIDE_RESTORATION',
        targetType: 'RESTORATION',
        targetId: proof.id,
        details: { overrideReason, targetStatus },
        timestamp: new Date().toISOString()
      });

      notificationService.broadcast({
        type: 'RESTORATION_OVERRIDE',
        payload: updatedProof
      });

      res.json({
        success: true,
        message: 'Status overridden successfully with documented audit log.',
        data: updatedProof
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

export default router;
