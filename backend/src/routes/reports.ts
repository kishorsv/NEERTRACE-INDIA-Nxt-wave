import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../storage';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import {
  evaluateReportConfidence,
  checkDuplicateReport,
  calculateReliabilityScore,
  CitizenReport,
  Incident,
  IncidentSeverity
} from '@neertrace/shared';
import { notificationService } from '../services/notification-service';

const router = Router();

// POST /api/v1/reports
router.post('/', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { waterPointId, category, description, latitude, longitude, photoUrl } = req.body;

    if (!waterPointId || !category || !latitude || !longitude) {
      res.status(400).json({
        success: false,
        error: 'waterPointId, category, latitude, and longitude are required.'
      });
      return;
    }

    const db = await getDatabase();
    const waterPoint = await db.getWaterPointById(waterPointId);
    if (!waterPoint) {
      res.status(404).json({ success: false, error: 'Target water point not found.' });
      return;
    }

    const reporter = req.user!;
    const reportLat = parseFloat(latitude);
    const reportLng = parseFloat(longitude);

    // 1. Geofence & Confidence Evaluation
    const confidenceResult = evaluateReportConfidence(
      reportLat,
      reportLng,
      waterPoint,
      Boolean(photoUrl),
      reporter.reputationScore
    );

    if (!confidenceResult.isValid) {
      res.status(400).json({
        success: false,
        error: confidenceResult.reason
      });
      return;
    }

    // 2. Duplicate Detection
    const existingReports = await db.getReports({ waterPointId });
    const duplicateCheck = checkDuplicateReport(
      {
        waterPointId,
        reporterId: reporter.id,
        category,
        createdAt: new Date().toISOString()
      },
      existingReports
    );

    if (duplicateCheck.isDuplicate) {
      res.status(429).json({
        success: false,
        error: duplicateCheck.reason || 'Duplicate report submitted too recently.'
      });
      return;
    }

    // 3. Create Report Entity
    const reportId = `rep-mys-${uuidv4().slice(0, 8)}`;
    const newReport: CitizenReport = {
      id: reportId,
      waterPointId,
      waterPointName: waterPoint.name,
      reporterId: reporter.id,
      reporterRole: reporter.role,
      reporterName: reporter.name,
      category,
      description: description || `Reported ${category} at ${waterPoint.name}`,
      location: {
        latitude: reportLat,
        longitude: reportLng
      },
      photoUrl,
      confidenceScore: confidenceResult.confidenceScore,
      status: 'SUBMITTED',
      isDuplicate: false,
      distanceFromWaterPointMeters: confidenceResult.distanceFromPointMeters,
      createdAt: new Date().toISOString()
    };

    await db.saveReport(newReport);

    // 4. Incident Lifecycle Management & Multi-Signal Corroboration
    let activeIncident: Incident | null = null;
    if (waterPoint.activeIncidentId) {
      activeIncident = await db.getIncidentById(waterPoint.activeIncidentId);
    }

    let incidentTransitionMessage = '';

    if (!activeIncident || activeIncident.status === 'RESOLVED') {
      // First unverified report: Create SUSPECTED incident
      // "A single unverified report must never automatically establish a confirmed infrastructure failure."
      const incidentId = `inc-mys-${uuidv4().slice(0, 8)}`;
      let severity: IncidentSeverity = 'LOW';
      if (category === 'CONTAMINATION') severity = 'CRITICAL';
      else if (category === 'NO_WATER') severity = 'MEDIUM';

      activeIncident = {
        id: incidentId,
        waterPointId: waterPoint.id,
        waterPointName: waterPoint.name,
        waterPointLocation: waterPoint.location,
        status: 'SUSPECTED',
        severity,
        category,
        title: `${category.replace(/_/g, ' ')} reported at ${waterPoint.name}`,
        summary: description || `Single citizen report filed. Status marked SUSPECTED awaiting secondary verification.`,
        reportCount: 1,
        reportIds: [newReport.id],
        contributingReporters: [reporter.id],
        initialReportedAt: newReport.createdAt,
        updatedAt: newReport.createdAt,
        aiExplanation: `Initial unverified citizen report received from ${reporter.name}. Geotagged within ${confidenceResult.distanceFromPointMeters}m.`
      };

      await db.saveIncident(activeIncident);
      await db.updateWaterPoint(waterPoint.id, {
        activeIncidentId: activeIncident.id,
        evidenceCount: (waterPoint.evidenceCount || 0) + 1
      });

      incidentTransitionMessage = 'Incident initialized as SUSPECTED. Awaiting secondary independent corroboration.';
    } else {
      // Active incident exists: Check for independent corroboration
      const alreadyContributed = activeIncident.contributingReporters.includes(reporter.id);
      const updatedReporters = alreadyContributed
        ? activeIncident.contributingReporters
        : [...activeIncident.contributingReporters, reporter.id];
      const updatedReports = [...activeIncident.reportIds, newReport.id];

      // Corroboration condition: at least 2 independent distinct reporters
      let newIncidentStatus = activeIncident.status;
      let newSeverity = activeIncident.severity;

      if (updatedReporters.length >= 2 && activeIncident.status === 'SUSPECTED') {
        newIncidentStatus = 'CORROBORATED';
        if (newSeverity === 'LOW') newSeverity = 'MEDIUM';
        if (category === 'NO_WATER') newSeverity = 'HIGH';

        incidentTransitionMessage = 'CORROBORATION ACHIEVED: Second independent citizen report verified anomaly.';
        
        // Notify Operations Managers
        await notificationService.sendNotification({
          userId: 'ops',
          role: 'OPERATIONS_MANAGER',
          title: `Corroborated Incident at ${waterPoint.name}`,
          message: `Two independent citizen reports confirmed ${category}. Ready for field verification.`,
          type: 'ALERT',
          linkUrl: `/incidents/${activeIncident.id}`
        });
      }

      activeIncident = await db.updateIncident(activeIncident.id, {
        status: newIncidentStatus,
        severity: newSeverity,
        reportCount: updatedReports.length,
        reportIds: updatedReports,
        contributingReporters: updatedReporters,
        corroboratedAt: newIncidentStatus === 'CORROBORATED' ? new Date().toISOString() : activeIncident.corroboratedAt,
        aiExplanation: `Multi-Signal Engine corroborated: ${updatedReporters.length} independent reporters confirmed incident with average confidence score ${confidenceResult.confidenceScore}%.`
      });

      // Update report status
      await db.updateReport(newReport.id, {
        status: newIncidentStatus === 'CORROBORATED' ? 'CORROBORATED' : 'SUBMITTED',
        corroboratedIncidentId: activeIncident?.id
      });
    }

    // 5. Recalculate Water Point Reliability Score
    const updatedPoint = await db.getWaterPointById(waterPointId);
    if (updatedPoint && activeIncident) {
      const verifications = await db.getVerifications(waterPointId);
      const newReliability = calculateReliabilityScore(updatedPoint, activeIncident, verifications);

      await db.updateWaterPoint(waterPointId, {
        reliabilityScore: newReliability.score,
        confidenceLevel: newReliability.confidenceLevel,
        status: activeIncident.status === 'CORROBORATED' ? 'DEGRADED' : updatedPoint.status
      });
    }

    // 6. Broadcast Real-Time Update
    notificationService.broadcast({
      type: 'NEW_REPORT',
      payload: {
        report: newReport,
        incident: activeIncident,
        waterPointId
      }
    });

    res.status(201).json({
      success: true,
      message: incidentTransitionMessage || 'Report submitted successfully.',
      data: {
        report: newReport,
        incident: activeIncident
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/reports
router.get('/', async (req: Request, res: Response) => {
  try {
    const { waterPointId, reporterId, status } = req.query;
    const db = await getDatabase();
    const reports = await db.getReports({
      waterPointId: waterPointId ? String(waterPointId) : undefined,
      reporterId: reporterId ? String(reporterId) : undefined,
      status: status ? String(status) : undefined
    });

    res.json({ success: true, count: reports.length, data: reports });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/v1/reports/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const report = await db.getReportById(req.params.id);
    if (!report) {
      res.status(404).json({ success: false, error: 'Report not found.' });
      return;
    }
    res.json({ success: true, data: report });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
