import { describe, it, expect, beforeAll } from 'vitest';
import { getDatabase } from '../backend/src/storage';
import {
  evaluateReportConfidence,
  calculateReliabilityScore,
  evaluateRestorationProof,
  CitizenReport,
  Incident,
  MaintenanceJob,
  RestorationProof
} from '@neertrace/shared';

describe('NEERTRACE Mysuru Pilot 13-Step End-to-End Workflow', () => {
  let db: any;
  const testWpId = 'wp-mys-002'; // Saraswathipuram 1st Main Standpost

  beforeAll(async () => {
    db = await getDatabase();
  });

  it('executes full 13-step civic infrastructure reliability lifecycle', async () => {
    // 1 & 2: Citizen selects mapped water point
    const waterPoint = await db.getWaterPointById(testWpId);
    expect(waterPoint).not.toBeNull();
    expect(waterPoint.name).toBe('Saraswathipuram 1st Main Standpost');
    const initialScore = waterPoint.reliabilityScore;

    // 3 & 4: Citizen 1 submits geotagged no-water report; backend validates
    const reporter1 = (await db.getUserByEmail('ananya.citizen@gmail.com'))!;
    const confidence1 = evaluateReportConfidence(
      12.3022,
      76.6342,
      waterPoint,
      true,
      reporter1.reputationScore
    );
    expect(confidence1.isValid).toBe(true);
    expect(confidence1.distanceFromPointMeters).toBeLessThan(50);

    const report1: CitizenReport = {
      id: `rep-demo-001`,
      waterPointId: waterPoint.id,
      waterPointName: waterPoint.name,
      reporterId: reporter1.id,
      reporterRole: reporter1.role,
      reporterName: reporter1.name,
      category: 'NO_WATER',
      description: 'Zero water flow from municipal tap this morning.',
      location: { latitude: 12.3022, longitude: 76.6342 },
      confidenceScore: confidence1.confidenceScore,
      status: 'SUBMITTED',
      isDuplicate: false,
      distanceFromWaterPointMeters: confidence1.distanceFromPointMeters,
      createdAt: new Date().toISOString()
    };
    await db.saveReport(report1);

    // Initial incident created as SUSPECTED (Single report cannot confirm failure)
    const incident: Incident = {
      id: `inc-demo-001`,
      waterPointId: waterPoint.id,
      waterPointName: waterPoint.name,
      waterPointLocation: waterPoint.location,
      status: 'SUSPECTED',
      severity: 'LOW',
      category: 'NO_WATER',
      title: 'No water reported at Saraswathipuram Standpost',
      summary: report1.description,
      reportCount: 1,
      reportIds: [report1.id],
      contributingReporters: [reporter1.id],
      initialReportedAt: report1.createdAt,
      updatedAt: report1.createdAt
    };
    await db.saveIncident(incident);
    await db.updateWaterPoint(waterPoint.id, { activeIncidentId: incident.id });

    // Verify incident is in SUSPECTED state
    let curIncident = await db.getIncidentById(incident.id);
    expect(curIncident.status).toBe('SUSPECTED');

    // 5 & 6: Second independent user submits supporting evidence -> Corroborated!
    const reporter2 = (await db.getUserByEmail('praveen.citizen@gmail.com'))!;
    const report2: CitizenReport = {
      id: `rep-demo-002`,
      waterPointId: waterPoint.id,
      waterPointName: waterPoint.name,
      reporterId: reporter2.id,
      reporterRole: reporter2.role,
      reporterName: reporter2.name,
      category: 'NO_WATER',
      description: 'Confirmed, dry line across all taps.',
      location: { latitude: 12.3020, longitude: 76.6340 },
      confidenceScore: 92,
      status: 'CORROBORATED',
      isDuplicate: false,
      distanceFromWaterPointMeters: 20,
      createdAt: new Date().toISOString()
    };
    await db.saveReport(report2);

    // Corroboration threshold achieved
    curIncident = await db.updateIncident(incident.id, {
      status: 'CORROBORATED',
      severity: 'HIGH',
      reportCount: 2,
      reportIds: [report1.id, report2.id],
      contributingReporters: [reporter1.id, reporter2.id],
      corroboratedAt: new Date().toISOString()
    });
    expect(curIncident.status).toBe('CORROBORATED');

    // 7: Authorized administrator verifies incident
    const admin = (await db.getUserByEmail('admin@neertrace.gov.in'))!;
    curIncident = await db.updateIncident(curIncident.id, {
      status: 'VERIFIED',
      verifiedAt: new Date().toISOString(),
      verifiedBy: admin.id,
      verifiedByRole: admin.role
    });
    expect(curIncident.status).toBe('VERIFIED');

    // Water point marked UNAVAILABLE & score drops
    let updatedWp = await db.updateWaterPoint(waterPoint.id, { status: 'UNAVAILABLE' });
    let scoreAfterFailure = calculateReliabilityScore(updatedWp!, curIncident, []);
    await db.updateWaterPoint(waterPoint.id, {
      reliabilityScore: scoreAfterFailure.score,
      confidenceLevel: scoreAfterFailure.confidenceLevel
    });
    expect(scoreAfterFailure.score).toBeLessThan(initialScore);

    // 8: Field worker receives maintenance assignment
    const worker = (await db.getUserByEmail('ramesh.field@neertrace.gov.in'))!;
    const job: MaintenanceJob = {
      id: `job-demo-001`,
      incidentId: curIncident.id,
      waterPointId: waterPoint.id,
      waterPointName: waterPoint.name,
      assignedWorkerId: worker.id,
      assignedWorkerName: worker.name,
      status: 'DISPATCHED',
      priority: 'HIGH',
      notes: 'Main distribution valve seized; requires replacement kit.',
      scheduledDate: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await db.saveMaintenanceJob(job);
    curIncident = await db.updateIncident(curIncident.id, {
      status: 'ASSIGNED',
      assignedWorkerId: worker.id
    });
    expect(curIncident.status).toBe('ASSIGNED');

    // 9 & 10: Field worker updates repair status -> Restoration verification request generated
    await db.updateMaintenanceJob(job.id, {
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      notes: 'Valve core replaced and pressurized.'
    });
    curIncident = await db.updateIncident(curIncident.id, { status: 'RESTORATION_CHECK' });

    const restorationProof: RestorationProof = {
      id: `rst-demo-001`,
      incidentId: curIncident.id,
      maintenanceJobId: job.id,
      waterPointId: waterPoint.id,
      status: 'PENDING_EVIDENCE',
      observationsRequired: 2,
      observations: [],
      verificationConfidence: 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await db.saveRestorationProof(restorationProof);
    expect(restorationProof.status).toBe('PENDING_EVIDENCE');

    // 11: New independent field evidence confirms restoration (2 observations)
    const obs1 = {
      observerId: worker.id,
      observerName: worker.name,
      observerRole: worker.role,
      isWaterFlowing: true,
      pressureSufficient: true,
      latitude: 12.3021,
      longitude: 76.6341,
      distanceMeters: 5,
      timestamp: new Date().toISOString()
    };
    const step1Eval = evaluateRestorationProof(restorationProof, obs1);
    expect(step1Eval.isResolved).toBe(false); // only 1 observation so far

    const obs2 = {
      observerId: reporter1.id,
      observerName: reporter1.name,
      observerRole: reporter1.role,
      isWaterFlowing: true,
      pressureSufficient: true,
      latitude: 12.3021,
      longitude: 76.6341,
      distanceMeters: 8,
      timestamp: new Date().toISOString()
    };
    const proofWithObs1 = { ...restorationProof, observations: [obs1] };
    const step2Eval = evaluateRestorationProof(proofWithObs1, obs2);
    expect(step2Eval.isResolved).toBe(true);
    expect(step2Eval.newStatus).toBe('RESTORED_VERIFIED');

    // 12 & 13: Dashboard receives update; Water point reliability history restored
    await db.updateRestorationProof(restorationProof.id, {
      status: 'RESTORED_VERIFIED',
      observations: [obs1, obs2],
      restoredAt: new Date().toISOString()
    });
    await db.updateIncident(curIncident.id, {
      status: 'RESOLVED',
      resolvedAt: new Date().toISOString()
    });

    const restoredScore = calculateReliabilityScore(
      { ...waterPoint, status: 'OPERATIONAL', lastVerifiedTime: new Date().toISOString() },
      null,
      []
    );

    const finalWp = await db.updateWaterPoint(waterPoint.id, {
      status: 'OPERATIONAL',
      activeIncidentId: null,
      lastVerifiedTime: new Date().toISOString(),
      reliabilityScore: restoredScore.score,
      confidenceLevel: restoredScore.confidenceLevel
    });

    expect(finalWp!.status).toBe('OPERATIONAL');
    expect(finalWp!.activeIncidentId).toBeNull();
    expect(finalWp!.reliabilityScore).toBeGreaterThanOrEqual(85);
  });
});
