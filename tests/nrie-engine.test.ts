import { describe, it, expect } from 'vitest';
import {
  calculateDistanceMeters,
  evaluateReportConfidence,
  checkDuplicateReport,
  calculateReliabilityScore,
  evaluateRestorationProof,
  findNearbyAlternatives,
  WaterPoint,
  CitizenReport,
  RestorationProof
} from '@neertrace/shared';

describe('NRIE Core Intelligence Engine', () => {
  const dummyWaterPoint: WaterPoint = {
    id: 'wp-test-01',
    uniqueCode: 'MYS-W01-RO-001',
    name: 'Mysore Palace North Gate Kiosk',
    category: 'COMMUNITY_RO_KIOSK',
    location: {
      latitude: 12.3052,
      longitude: 76.6552,
      wardNumber: 1
    },
    schedule: { is24x7: true },
    status: 'OPERATIONAL',
    verificationStatus: 'VERIFIED',
    reliabilityScore: 94,
    confidenceLevel: 'HIGH',
    lastVerifiedTime: new Date().toISOString(),
    sensorInstalled: true,
    activeIncidentId: null,
    evidenceCount: 10,
    createdBy: 'usr-admin',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  it('calculates accurate Haversine distance in meters', () => {
    // Distance between 12.3052, 76.6552 and 12.3055, 76.6555 is approx 46-50 meters
    const dist = calculateDistanceMeters(12.3052, 76.6552, 12.3055, 76.6555);
    expect(dist).toBeGreaterThan(40);
    expect(dist).toBeLessThan(60);
  });

  it('rejects reports submitted beyond maximum allowed geotag distance', () => {
    // 5 km away from Mysore Palace
    const evalResult = evaluateReportConfidence(
      12.3500,
      76.6552,
      dummyWaterPoint,
      false,
      80
    );
    expect(evalResult.isValid).toBe(false);
    expect(evalResult.confidenceScore).toBe(10);
  });

  it('accepts on-site report and grants photographic evidence boost', () => {
    // 25 meters from Mysore Palace
    const evalResult = evaluateReportConfidence(
      12.3053,
      76.6553,
      dummyWaterPoint,
      true, // with photo
      85    // good reputation
    );
    expect(evalResult.isValid).toBe(true);
    expect(evalResult.confidenceScore).toBeGreaterThanOrEqual(80);
    expect(evalResult.distanceFromPointMeters).toBeLessThan(50);
  });

  it('detects duplicate report from same reporter within cool-down window', () => {
    const existing: CitizenReport[] = [
      {
        id: 'rep-01',
        waterPointId: 'wp-test-01',
        waterPointName: 'Mysore Palace North Gate Kiosk',
        reporterId: 'usr-cit-01',
        reporterRole: 'CITIZEN',
        category: 'NO_WATER',
        description: 'Dry tap',
        location: { latitude: 12.3052, longitude: 76.6552 },
        confidenceScore: 90,
        status: 'SUBMITTED',
        isDuplicate: false,
        distanceFromWaterPointMeters: 5,
        createdAt: new Date().toISOString()
      }
    ];

    const duplicateCheck = checkDuplicateReport(
      {
        waterPointId: 'wp-test-01',
        reporterId: 'usr-cit-01',
        category: 'NO_WATER',
        createdAt: new Date().toISOString()
      },
      existing
    );

    expect(duplicateCheck.isDuplicate).toBe(true);
  });

  it('calculates transparent Water Reliability Score with reasons', () => {
    const breakdown = calculateReliabilityScore(dummyWaterPoint, null, []);
    expect(breakdown.score).toBeGreaterThanOrEqual(85);
    expect(breakdown.confidenceLevel).toBe('HIGH');
    expect(breakdown.reasons.length).toBeGreaterThan(0);
  });

  it('reduces score and confidence for unverified or stale data', () => {
    const staleWaterPoint: WaterPoint = {
      ...dummyWaterPoint,
      lastVerifiedTime: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString() // 10 days ago
    };
    const breakdown = calculateReliabilityScore(staleWaterPoint, null, []);
    expect(breakdown.score).toBeLessThan(dummyWaterPoint.reliabilityScore);
    expect(breakdown.timeDecayPenalty).toBeGreaterThan(0);
  });

  it('enforces Restoration Proof criteria (requires 2 independent confirmations)', () => {
    const proof: RestorationProof = {
      id: 'rst-01',
      incidentId: 'inc-01',
      maintenanceJobId: 'job-01',
      waterPointId: 'wp-test-01',
      status: 'PENDING_EVIDENCE',
      observationsRequired: 2,
      observations: [],
      verificationConfidence: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // First observation: water flowing
    const obs1 = {
      observerId: 'usr-field-01',
      observerName: 'Ramesh',
      observerRole: 'FIELD_WORKER' as const,
      isWaterFlowing: true,
      pressureSufficient: true,
      latitude: 12.3052,
      longitude: 76.6552,
      distanceMeters: 5,
      timestamp: new Date().toISOString()
    };

    const eval1 = evaluateRestorationProof(proof, obs1);
    expect(eval1.isResolved).toBe(false);
    expect(eval1.newStatus).toBe('PARTIALLY_CORROBORATED');

    // Second observation: independent observer
    const proofAfter1: RestorationProof = {
      ...proof,
      status: 'PARTIALLY_CORROBORATED',
      observations: [obs1]
    };

    const obs2 = {
      observerId: 'usr-cit-02',
      observerName: 'Praveen',
      observerRole: 'CITIZEN' as const,
      isWaterFlowing: true,
      pressureSufficient: true,
      latitude: 12.3052,
      longitude: 76.6552,
      distanceMeters: 10,
      timestamp: new Date().toISOString()
    };

    const eval2 = evaluateRestorationProof(proofAfter1, obs2);
    expect(eval2.isResolved).toBe(true);
    expect(eval2.newStatus).toBe('RESTORED_VERIFIED');
    expect(eval2.confidenceScore).toBeGreaterThanOrEqual(90);
  });

  it('recommends nearby operational alternatives sorted by proximity', () => {
    const points: WaterPoint[] = [
      dummyWaterPoint,
      {
        ...dummyWaterPoint,
        id: 'wp-test-02',
        name: 'Nearby Tap',
        location: { latitude: 12.3060, longitude: 76.6560, wardNumber: 1 },
        status: 'OPERATIONAL',
        reliabilityScore: 85
      },
      {
        ...dummyWaterPoint,
        id: 'wp-test-03',
        name: 'Broken Tap',
        location: { latitude: 12.3053, longitude: 76.6553, wardNumber: 1 },
        status: 'UNAVAILABLE',
        reliabilityScore: 20
      }
    ];

    const alts = findNearbyAlternatives(12.3052, 76.6552, points, dummyWaterPoint.id, 2);
    expect(alts.length).toBe(1);
    expect(alts[0].waterPoint.id).toBe('wp-test-02');
    expect(alts[0].distanceMeters).toBeGreaterThan(0);
  });
});
