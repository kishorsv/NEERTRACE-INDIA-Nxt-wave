// ============================================================================
// NEERTRACE RELIABILITY INTELLIGENCE ENGINE (NRIE)
// Core Innovation Engine — Mathematical & Algorithmic Implementation
// ============================================================================

import {
  WaterPoint,
  CitizenReport,
  Incident,
  VerificationRecord,
  RestorationProof,
  RestorationObservation,
  ReliabilityBreakdown,
  ConfidenceLevel,
  GeoLocation,
  WaterPointStatus
} from './types';
import { NRIE_CONFIG } from './constants';

/**
 * Calculates Great-Circle distance in meters using Haversine formula
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Evaluates individual citizen report confidence score (0-100)
 */
export function evaluateReportConfidence(
  reportLat: number,
  reportLng: number,
  targetPoint: WaterPoint,
  hasPhoto: boolean,
  reporterReputation: number = 70
): { confidenceScore: number; distanceFromPointMeters: number; isValid: boolean; reason: string } {
  const distance = calculateDistanceMeters(
    reportLat,
    reportLng,
    targetPoint.location.latitude,
    targetPoint.location.longitude
  );

  let score = 50; // base

  // Distance penalty/bonus
  if (distance <= 50) {
    score += 25; // on-site
  } else if (distance <= 150) {
    score += 15; // in immediate vicinity
  } else if (distance <= NRIE_CONFIG.MAX_VALID_REPORT_DISTANCE_METERS) {
    score -= 10; // peripheral
  } else {
    // Too far to be credible
    return {
      confidenceScore: 10,
      distanceFromPointMeters: distance,
      isValid: false,
      reason: `Report location is ${distance}m away (exceeds allowed limit of ${NRIE_CONFIG.MAX_VALID_REPORT_DISTANCE_METERS}m).`
    };
  }

  // Photo evidence boost
  if (hasPhoto) {
    score += 15;
  }

  // Reporter reputation weighting
  const reputationFactor = (reporterReputation - 50) * 0.2;
  score += reputationFactor;

  // Sensor correlation check
  if (targetPoint.sensorInstalled) {
    score += 5;
  }

  const finalScore = Math.max(10, Math.min(100, Math.round(score)));
  return {
    confidenceScore: finalScore,
    distanceFromPointMeters: distance,
    isValid: true,
    reason: `Geotagged within ${distance}m with ${hasPhoto ? 'photographic evidence' : 'standard submission'}.`
  };
}

/**
 * Detects whether a new report is a duplicate of an existing active incident
 */
export function checkDuplicateReport(
  newReport: {
    waterPointId: string;
    reporterId: string;
    category: string;
    createdAt: string;
  },
  existingReports: CitizenReport[]
): { isDuplicate: boolean; duplicateOfReportId?: string; reason?: string } {
  const windowMs = NRIE_CONFIG.CORROBORATION_TIME_WINDOW_HOURS * 3600 * 1000;
  const newReportTime = new Date(newReport.createdAt).getTime();

  for (const existing of existingReports) {
    if (existing.waterPointId === newReport.waterPointId) {
      const existingTime = new Date(existing.createdAt).getTime();
      const timeDiffMs = Math.abs(newReportTime - existingTime);

      // Same reporter within 6 hours: duplicate submission
      if (existing.reporterId === newReport.reporterId && timeDiffMs < 6 * 3600 * 1000) {
        return {
          isDuplicate: true,
          duplicateOfReportId: existing.id,
          reason: 'Identical report submitted by the same user within the cool-down window.'
        };
      }
    }
  }

  return { isDuplicate: false };
}

/**
 * Calculates transparent 0-100 Water Reliability Score
 */
export function calculateReliabilityScore(
  waterPoint: {
    status: WaterPointStatus;
    lastVerifiedTime: string | null;
    evidenceCount: number;
    sensorInstalled: boolean;
  },
  activeIncident: Incident | null,
  recentVerifications: VerificationRecord[] = []
): ReliabilityBreakdown {
  const reasons: string[] = [];
  let score = NRIE_CONFIG.SCORING_WEIGHTS.BASELINE_OPERATIONAL; // 85 base
  let confidenceScore = 60; // base confidence

  // Factor 1: Operational Status
  if (waterPoint.status === 'OPERATIONAL') {
    reasons.push('Water point is currently designated operational.');
  } else if (waterPoint.status === 'DEGRADED') {
    score -= NRIE_CONFIG.SCORING_WEIGHTS.DEGRADED_PENALTY;
    reasons.push(`Service degradation reported (-${NRIE_CONFIG.SCORING_WEIGHTS.DEGRADED_PENALTY} pts).`);
  } else if (waterPoint.status === 'UNAVAILABLE') {
    score -= NRIE_CONFIG.SCORING_WEIGHTS.CONFIRMED_FAILURE_PENALTY;
    reasons.push(`Water point confirmed unavailable (-${NRIE_CONFIG.SCORING_WEIGHTS.CONFIRMED_FAILURE_PENALTY} pts).`);
  } else if (waterPoint.status === 'MAINTENANCE') {
    score -= NRIE_CONFIG.SCORING_WEIGHTS.UNDER_MAINTENANCE_PENALTY;
    reasons.push(`Water point undergoing scheduled or emergency maintenance (-${NRIE_CONFIG.SCORING_WEIGHTS.UNDER_MAINTENANCE_PENALTY} pts).`);
  }

  // Factor 2: Active Incident Lifecycle Impact
  let incidentPenalty = 0;
  if (activeIncident && activeIncident.status !== 'RESOLVED') {
    if (activeIncident.status === 'SUSPECTED') {
      incidentPenalty = 20;
      reasons.push('Unverified community report received; status marked suspected (-20 pts).');
    } else if (activeIncident.status === 'CORROBORATED') {
      incidentPenalty = 35;
      reasons.push('Multiple independent citizen reports corroborated the failure (-35 pts).');
    } else if (activeIncident.status === 'VERIFIED') {
      incidentPenalty = 50;
      reasons.push('Failure formally verified by field operations team (-50 pts).');
    } else if (activeIncident.status === 'REPAIR_IN_PROGRESS') {
      incidentPenalty = 40;
      reasons.push('Repair work actively in progress by assigned technician.');
    } else if (activeIncident.status === 'RESTORATION_CHECK') {
      incidentPenalty = 20;
      reasons.push('Repair marked done; awaiting independent restoration proof.');
    }
    score -= incidentPenalty;
  }

  // Factor 3: Time since last verified operational observation
  let timeDecayPenalty = 0;
  const now = Date.now();
  if (waterPoint.lastVerifiedTime) {
    const verifiedDate = new Date(waterPoint.lastVerifiedTime).getTime();
    const hoursSinceVerification = Math.max(0, (now - verifiedDate) / (1000 * 3600));

    if (hoursSinceVerification <= 24) {
      score += NRIE_CONFIG.SCORING_WEIGHTS.RECENT_VERIFIED_OPERATIONAL_BONUS;
      confidenceScore += 25;
      reasons.push(`Recent field inspection within 24 hours (+${NRIE_CONFIG.SCORING_WEIGHTS.RECENT_VERIFIED_OPERATIONAL_BONUS} pts).`);
    } else {
      const days = Math.floor(hoursSinceVerification / 24);
      timeDecayPenalty = Math.min(
        NRIE_CONFIG.SCORING_WEIGHTS.MAX_TIME_DECAY_PENALTY,
        Math.round(days * NRIE_CONFIG.SCORING_WEIGHTS.TIME_DECAY_DAILY_PENALTY)
      );
      score -= timeDecayPenalty;
      confidenceScore -= Math.min(40, days * 5);
      reasons.push(`No fresh verification for ${days} day(s); confidence decayed (-${timeDecayPenalty} pts).`);
    }
  } else {
    // Never verified
    timeDecayPenalty = 25;
    score -= timeDecayPenalty;
    confidenceScore -= 30;
    reasons.push('No recorded physical verification on record; reliability discounted (-25 pts).');
  }

  // Factor 4: Evidence & Sensor Factor
  let evidenceBonus = Math.min(10, (waterPoint.evidenceCount || 0) * 2);
  confidenceScore += evidenceBonus;
  if (waterPoint.sensorInstalled) {
    confidenceScore += 15;
    reasons.push('Connected IoT telemetry available.');
  }

  // Clamp values
  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const finalConfidence = Math.max(10, Math.min(100, Math.round(confidenceScore)));

  // Confidence category
  let confidenceLevel: ConfidenceLevel = 'LOW';
  if (finalConfidence >= NRIE_CONFIG.CONFIDENCE_THRESHOLDS.HIGH_MIN_SCORE) {
    confidenceLevel = 'HIGH';
  } else if (finalConfidence >= NRIE_CONFIG.CONFIDENCE_THRESHOLDS.MEDIUM_MIN_SCORE) {
    confidenceLevel = 'MEDIUM';
  } else if (finalConfidence <= 25) {
    confidenceLevel = 'INSUFFICIENT_DATA';
  }

  return {
    score: finalScore,
    confidenceLevel,
    confidenceScore: finalConfidence,
    recentObservationsScore: waterPoint.lastVerifiedTime ? 15 : 0,
    incidentPenalty,
    timeDecayPenalty,
    maintenanceBonus: 0,
    uptimeFactor: 90,
    reasons,
    lastVerifiedTime: waterPoint.lastVerifiedTime,
    evidenceCount: waterPoint.evidenceCount || 0,
    calculationTimestamp: new Date().toISOString()
  };
}

/**
 * Restoration Proof Engine
 * Evaluates whether repair satisfies independent multi-source verification criteria
 */
export function evaluateRestorationProof(
  proof: RestorationProof,
  newObservation: RestorationObservation
): {
  isResolved: boolean;
  newStatus: 'PENDING_EVIDENCE' | 'PARTIALLY_CORROBORATED' | 'RESTORED_VERIFIED' | 'REJECTED_STILL_BROKEN';
  confidenceScore: number;
  explanation: string;
} {
  // Check if water is flowing in observation
  if (!newObservation.isWaterFlowing) {
    return {
      isResolved: false,
      newStatus: 'REJECTED_STILL_BROKEN',
      confidenceScore: 30,
      explanation: 'Field observation reported water is STILL NOT FLOWING after repair.'
    };
  }

  // Check distance limit
  if (newObservation.distanceMeters > NRIE_CONFIG.RESTORATION_MAX_DISTANCE_METERS) {
    return {
      isResolved: false,
      newStatus: proof.status,
      confidenceScore: proof.verificationConfidence,
      explanation: `Observation discarded: Geolocation was ${newObservation.distanceMeters}m from point (max allowed: ${NRIE_CONFIG.RESTORATION_MAX_DISTANCE_METERS}m).`
    };
  }

  // Check for unique independent observers
  const allObservations = [...proof.observations, newObservation];
  const uniqueObservers = new Set(allObservations.map(o => o.observerId));
  const validFlowingCount = allObservations.filter(o => o.isWaterFlowing).length;

  if (uniqueObservers.size >= proof.observationsRequired && validFlowingCount >= proof.observationsRequired) {
    return {
      isResolved: true,
      newStatus: 'RESTORED_VERIFIED',
      confidenceScore: 95,
      explanation: `Verified restored: ${uniqueObservers.size} independent observations confirmed operational water flow.`
    };
  }

  return {
    isResolved: false,
    newStatus: 'PARTIALLY_CORROBORATED',
    confidenceScore: 65,
    explanation: `Observation accepted (${validFlowingCount}/${proof.observationsRequired} needed). Waiting for second independent confirmation.`
  };
}

/**
 * Finds nearby verified operational water points when a point is unavailable
 */
export function findNearbyAlternatives(
  originLat: number,
  originLng: number,
  allPoints: WaterPoint[],
  currentWaterPointId: string,
  maxResults: number = 3
): Array<{
  waterPoint: WaterPoint;
  distanceMeters: number;
  estimatedWalkingMinutes: number;
}> {
  return allPoints
    .filter(
      p =>
        p.id !== currentWaterPointId &&
        p.status === 'OPERATIONAL' &&
        p.reliabilityScore >= 50
    )
    .map(p => {
      const distance = calculateDistanceMeters(
        originLat,
        originLng,
        p.location.latitude,
        p.location.longitude
      );
      // Average walking speed ~ 4.5 km/h = 75 meters / min
      const estimatedWalkingMinutes = Math.max(1, Math.round(distance / 75));
      return {
        waterPoint: p,
        distanceMeters: distance,
        estimatedWalkingMinutes
      };
    })
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, maxResults);
}
