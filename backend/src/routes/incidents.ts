import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../storage';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { calculateReliabilityScore, Incident, MaintenanceJob } from '@neertrace/shared';
import { notificationService } from '../services/notification-service';

const router = Router();

// GET /api/v1/incidents
router.get('/', async (req: Request, res: Response) => {
  try {
    const { waterPointId, status, assignedWorkerId } = req.query;
    const db = await getDatabase();
    const incidents = await db.getIncidents({
      waterPointId: waterPointId ? String(waterPointId) : undefined,
      status: status ? String(status) : undefined,
      assignedWorkerId: assignedWorkerId ? String(assignedWorkerId) : undefined
    });

    res.json({ success: true, count: incidents.length, data: incidents });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/incidents/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const incident = await db.getIncidentById(req.params.id);
    if (!incident) {
      res.status(404).json({ success: false, error: 'Incident not found.' });
      return;
    }

    // Include associated reports
    const reports = await db.getReports({ waterPointId: incident.waterPointId });
    const relatedReports = reports.filter(r => incident.reportIds.includes(r.id));

    res.json({
      success: true,
      data: {
        ...incident,
        reports: relatedReports
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/v1/incidents/:id/verify (Restricted: OPERATIONS_MANAGER, SUPER_ADMIN)
// "An authorized administrator verifies the incident"
router.post(
  '/:id/verify',
  authenticate,
  requireRole(['OPERATIONS_MANAGER', 'SUPER_ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const db = await getDatabase();
      const incident = await db.getIncidentById(req.params.id);
      if (!incident) {
        res.status(404).json({ success: false, error: 'Incident not found.' });
        return;
      }

      const { severity } = req.body;
      const updatedIncident = await db.updateIncident(incident.id, {
        status: 'VERIFIED',
        severity: severity || incident.severity,
        verifiedAt: new Date().toISOString(),
        verifiedBy: req.user!.id,
        verifiedByRole: req.user!.role,
        aiExplanation: `Formally verified by ${req.user!.role.replace(/_/g, ' ')} (${req.user!.name}). Escalated to confirmed failure.`
      });

      // Update water point status to UNAVAILABLE
      const wp = await db.getWaterPointById(incident.waterPointId);
      if (wp) {
        const verifications = await db.getVerifications(wp.id);
        const newScore = calculateReliabilityScore(
          { ...wp, status: 'UNAVAILABLE' },
          updatedIncident,
          verifications
        );

        await db.updateWaterPoint(wp.id, {
          status: 'UNAVAILABLE',
          reliabilityScore: newScore.score,
          confidenceLevel: newScore.confidenceLevel
        });
      }

      // Record audit log
      await db.saveAuditLog({
        id: `aud-${uuidv4().slice(0, 8)}`,
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'VERIFY_INCIDENT',
        targetType: 'INCIDENT',
        targetId: incident.id,
        details: { newStatus: 'VERIFIED', severity: updatedIncident?.severity },
        timestamp: new Date().toISOString()
      });

      // Broadcast update
      notificationService.broadcast({
        type: 'INCIDENT_VERIFIED',
        payload: updatedIncident
      });

      res.json({
        success: true,
        message: 'Incident verified successfully. Water point status transitioned to UNAVAILABLE.',
        data: updatedIncident
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// POST /api/v1/incidents/:id/assign (Restricted: OPERATIONS_MANAGER, SUPER_ADMIN)
// "A field worker receives the maintenance assignment"
router.post(
  '/:id/assign',
  authenticate,
  requireRole(['OPERATIONS_MANAGER', 'SUPER_ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { workerId, notes, priority } = req.body;
      if (!workerId) {
        res.status(400).json({ success: false, error: 'workerId is required.' });
        return;
      }

      const db = await getDatabase();
      const incident = await db.getIncidentById(req.params.id);
      if (!incident) {
        res.status(404).json({ success: false, error: 'Incident not found.' });
        return;
      }

      const worker = await db.getUserById(workerId);
      if (!worker || worker.role !== 'FIELD_WORKER') {
        res.status(400).json({ success: false, error: 'Designated user is not a valid Field Worker.' });
        return;
      }

      // Create Maintenance Job
      const jobId = `job-mys-${uuidv4().slice(0, 8)}`;
      const job: MaintenanceJob = {
        id: jobId,
        incidentId: incident.id,
        waterPointId: incident.waterPointId,
        waterPointName: incident.waterPointName,
        assignedWorkerId: worker.id,
        assignedWorkerName: worker.name,
        status: 'SCHEDULED',
        priority: priority || incident.severity,
        notes: notes || `Dispatched to resolve ${incident.category} at ${incident.waterPointName}`,
        scheduledDate: new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await db.saveMaintenanceJob(job);

      // Transition Incident to ASSIGNED
      const updatedIncident = await db.updateIncident(incident.id, {
        status: 'ASSIGNED',
        assignedAt: new Date().toISOString(),
        assignedWorkerId: worker.id,
        assignedWorkerName: worker.name
      });

      // Update Water Point to MAINTENANCE
      await db.updateWaterPoint(incident.waterPointId, {
        status: 'MAINTENANCE'
      });

      // Notify the field worker
      await notificationService.sendNotification({
        userId: worker.id,
        role: 'FIELD_WORKER',
        title: 'New Dispatch Assignment',
        message: `You have been assigned to repair ${incident.waterPointName}. Job ID: ${job.id}`,
        type: 'ASSIGNMENT',
        linkUrl: `/field/jobs/${job.id}`
      });

      // Audit log
      await db.saveAuditLog({
        id: `aud-${uuidv4().slice(0, 8)}`,
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'ASSIGN_MAINTENANCE_JOB',
        targetType: 'MAINTENANCE',
        targetId: job.id,
        details: { incidentId: incident.id, assignedWorker: worker.name },
        timestamp: new Date().toISOString()
      });

      res.status(201).json({
        success: true,
        message: `Maintenance job created and assigned to ${worker.name}.`,
        data: {
          incident: updatedIncident,
          maintenanceJob: job
        }
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

export default router;
