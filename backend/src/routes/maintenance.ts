import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../storage';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { RestorationProof } from '@neertrace/shared';
import { notificationService } from '../services/notification-service';

const router = Router();

// GET /api/v1/maintenance
router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { workerId, status, waterPointId } = req.query;
    const db = await getDatabase();
    
    // If field worker, default to their own assignments unless specified
    let targetWorkerId = workerId ? String(workerId) : undefined;
    if (req.user!.role === 'FIELD_WORKER' && !targetWorkerId) {
      targetWorkerId = req.user!.id;
    }

    const jobs = await db.getMaintenanceJobs({
      workerId: targetWorkerId,
      status: status ? String(status) : undefined,
      waterPointId: waterPointId ? String(waterPointId) : undefined
    });

    res.json({ success: true, count: jobs.length, data: jobs });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/maintenance/:id
router.get('/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDatabase();
    const job = await db.getMaintenanceJobById(req.params.id);
    if (!job) {
      res.status(404).json({ success: false, error: 'Maintenance job not found.' });
      return;
    }

    res.json({ success: true, data: job });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/v1/maintenance/:id/progress
// "The field worker updates the repair status"
router.patch(
  '/:id/progress',
  authenticate,
  requireRole(['FIELD_WORKER', 'OPERATIONS_MANAGER', 'SUPER_ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const db = await getDatabase();
      const job = await db.getMaintenanceJobById(req.params.id);
      if (!job) {
        res.status(404).json({ success: false, error: 'Maintenance job not found.' });
        return;
      }

      // Check worker ownership if FIELD_WORKER
      if (req.user!.role === 'FIELD_WORKER' && job.assignedWorkerId !== req.user!.id) {
        res.status(403).json({
          success: false,
          error: 'You are only authorized to update jobs specifically assigned to you.'
        });
        return;
      }

      const { status, notes, beforePhotoUrl, afterPhotoUrl, partsReplaced } = req.body;
      const updates: any = {};
      if (status) updates.status = status;
      if (notes) updates.notes = notes;
      if (beforePhotoUrl) updates.beforePhotoUrl = beforePhotoUrl;
      if (afterPhotoUrl) updates.afterPhotoUrl = afterPhotoUrl;
      if (partsReplaced) updates.partsReplaced = partsReplaced;

      if (status === 'IN_PROGRESS' && !job.startedAt) {
        updates.startedAt = new Date().toISOString();
        await db.updateIncident(job.incidentId, { status: 'REPAIR_IN_PROGRESS' });
      }

      let restorationProofCreated: RestorationProof | null = null;

      // When repair is marked COMPLETED:
      // "When a repair is marked complete: Create a restoration verification request"
      if (status === 'COMPLETED') {
        updates.completedAt = new Date().toISOString();

        // 1. Transition incident to RESTORATION_CHECK
        await db.updateIncident(job.incidentId, {
          status: 'RESTORATION_CHECK',
          restorationRequestedAt: new Date().toISOString()
        });

        // 2. Create RestorationProof verification request
        const proofId = `rst-mys-${uuidv4().slice(0, 8)}`;
        restorationProofCreated = {
          id: proofId,
          incidentId: job.incidentId,
          maintenanceJobId: job.id,
          waterPointId: job.waterPointId,
          status: 'PENDING_EVIDENCE',
          observationsRequired: 2,
          observations: [],
          verificationConfidence: 10,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        await db.saveRestorationProof(restorationProofCreated);

        // 3. Notify authorized field workers & ops
        await notificationService.sendNotification({
          userId: 'ops',
          role: 'OPERATIONS_MANAGER',
          title: `Restoration Verification Requested`,
          message: `Physical repair completed at ${job.waterPointName}. 2 independent observations required to certify restoration.`,
          type: 'RESTORATION',
          linkUrl: `/restoration/${proofId}`
        });
      }

      const updatedJob = await db.updateMaintenanceJob(job.id, updates);

      // Audit log
      await db.saveAuditLog({
        id: `aud-${uuidv4().slice(0, 8)}`,
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'UPDATE_MAINTENANCE_PROGRESS',
        targetType: 'MAINTENANCE',
        targetId: job.id,
        details: { newStatus: status, restorationProofCreated: Boolean(restorationProofCreated) },
        timestamp: new Date().toISOString()
      });

      // Broadcast update
      notificationService.broadcast({
        type: 'MAINTENANCE_UPDATED',
        payload: {
          job: updatedJob,
          restorationProof: restorationProofCreated
        }
      });

      res.json({
        success: true,
        message:
          status === 'COMPLETED'
            ? 'Repair marked complete. Restoration verification request generated.'
            : 'Maintenance progress updated.',
        data: {
          job: updatedJob,
          restorationProof: restorationProofCreated
        }
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

export default router;
