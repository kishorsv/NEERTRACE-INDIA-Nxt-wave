# NEERTRACE INDIA — Database Schema & Data Models

Engine: Amazon DynamoDB (with Local JSON Database abstraction for zero-dependency local runs).
Billing Mode: On-Demand (`PAY_PER_REQUEST`).

---

## 1. Tables & Primary Key Design

| Logical Entity | DynamoDB Table Name | Primary Key (Partition Key) | Attributes & Indexes |
| :--- | :--- | :--- | :--- |
| **WaterPoints** | `${STACK}-water-points` | `id` (String, e.g. `wp-mys-001`) | `uniqueCode`, `category`, `status`, `location`, `reliabilityScore`, `lastVerifiedTime` |
| **Reports** | `${STACK}-reports` | `id` (String, e.g. `rep-mys-001`) | `waterPointId`, `reporterId`, `category`, `confidenceScore`, `status`, `createdAt` |
| **Incidents** | `${STACK}-incidents` | `id` (String, e.g. `inc-mys-001`) | `waterPointId`, `status`, `severity`, `reportCount`, `contributingReporters`, `assignedWorkerId` |
| **Verifications** | `${STACK}-verifications` | `id` (String, e.g. `ver-mys-001`) | `waterPointId`, `verifierId`, `method`, `isWaterFlowing`, `flowRateRating`, `timestamp` |
| **MaintenanceJobs** | `${STACK}-maintenance-jobs` | `id` (String, e.g. `job-mys-001`) | `incidentId`, `waterPointId`, `assignedWorkerId`, `status`, `priority`, `partsReplaced` |
| **RestorationProofs** | `${STACK}-restoration-proofs` | `id` (String, e.g. `rst-mys-001`) | `incidentId`, `waterPointId`, `status`, `observationsRequired`, `observations`, `restoredAt` |
| **Users** | `${STACK}-users` | `id` (String, e.g. `usr-admin-01`) | `email`, `role`, `name`, `phoneNumber`, `wardAssigned`, `reputationScore` |
| **AuditLogs** | `${STACK}-audit-logs` | `id` (String, e.g. `aud-001`) | `actorId`, `actorRole`, `action`, `targetType`, `targetId`, `timestamp`, `details` |
| **DataSources** | `${STACK}-data-sources` | `id` (String, e.g. `src-osm`) | `provider`, `status`, `recordCount`, `freshnessMinutes`, `lastSyncedAt` |

---

## 2. Entity Schemas

### WaterPoint Entity
```json
{
  "id": "wp-mys-001",
  "uniqueCode": "MYS-W01-RO-001",
  "name": "Mysore Palace North Gate RO Kiosk",
  "category": "COMMUNITY_RO_KIOSK",
  "location": {
    "latitude": 12.3052,
    "longitude": 76.6552,
    "address": "North Gate, Palace Grounds, Chamundipuram",
    "wardNumber": 1,
    "wardName": "Chamundipuram"
  },
  "schedule": {
    "morningHours": "06:00 - 11:30",
    "eveningHours": "16:00 - 21:00",
    "is24x7": false
  },
  "status": "OPERATIONAL",
  "verificationStatus": "VERIFIED",
  "reliabilityScore": 94,
  "confidenceLevel": "HIGH",
  "lastVerifiedTime": "2026-11-15T18:00:00Z",
  "sensorInstalled": true,
  "activeIncidentId": null,
  "evidenceCount": 14
}
```

### Incident Lifecycle Entity
```json
{
  "id": "inc-mys-001",
  "waterPointId": "wp-mys-004",
  "waterPointName": "Devaraja Market Sayyaji Rao Road Public Tap",
  "status": "CORROBORATED",
  "severity": "MEDIUM",
  "category": "LOW_FLOW",
  "title": "Severely Reduced Flow at Devaraja Market West Tap",
  "summary": "Multiple vendors report trickle flow during afternoon peak.",
  "reportCount": 2,
  "reportIds": ["rep-mys-001", "rep-mys-002"],
  "contributingReporters": ["usr-cit-01", "usr-cit-02"],
  "initialReportedAt": "2026-11-16T12:00:00Z",
  "corroboratedAt": "2026-11-16T13:00:00Z",
  "aiExplanation": "NRIE Multi-Signal Corroborator confirmed 2 independent citizen submissions within 28m and 45m."
}
```
