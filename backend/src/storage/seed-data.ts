import bcrypt from 'bcryptjs';
import {
  WaterPoint,
  User,
  Incident,
  CitizenReport,
  VerificationRecord,
  MaintenanceJob,
  RestorationProof,
  DataSource,
  AuditLog,
  Notification
} from '@neertrace/shared';

export function getInitialSeedData(): {
  users: Array<User & { passwordHash: string }>;
  waterPoints: WaterPoint[];
  incidents: Incident[];
  reports: CitizenReport[];
  verifications: VerificationRecord[];
  maintenanceJobs: MaintenanceJob[];
  restorationProofs: RestorationProof[];
  dataSources: DataSource[];
  auditLogs: AuditLog[];
  notifications: Notification[];
} {
  const salt = bcrypt.genSaltSync(10);
  const adminHash = bcrypt.hashSync('Admin@123', salt);
  const opsHash = bcrypt.hashSync('Ops@123', salt);
  const workerHash = bcrypt.hashSync('Worker@123', salt);
  const citizenHash = bcrypt.hashSync('Citizen@123', salt);

  const now = new Date();
  const twoHoursAgo = new Date(now.getTime() - 2 * 3600000).toISOString();
  const yesterday = new Date(now.getTime() - 24 * 3600000).toISOString();
  const twoDaysAgo = new Date(now.getTime() - 48 * 3600000).toISOString();

  const users: Array<User & { passwordHash: string }> = [
    {
      id: 'usr-admin-01',
      email: 'admin@neertrace.gov.in',
      name: 'Dr. Rajesh Rao (Super Administrator)',
      role: 'SUPER_ADMIN',
      phoneNumber: '+91 98801 23456',
      emailVerified: true,
      reputationScore: 100,
      totalReportsSubmitted: 0,
      totalValidReports: 0,
      createdAt: twoDaysAgo,
      passwordHash: adminHash
    },
    {
      id: 'usr-ops-01',
      email: 'ops@neertrace.gov.in',
      name: 'Kavitha Patil (Operations Manager)',
      role: 'OPERATIONS_MANAGER',
      phoneNumber: '+91 98802 34567',
      emailVerified: true,
      reputationScore: 98,
      totalReportsSubmitted: 0,
      totalValidReports: 0,
      createdAt: twoDaysAgo,
      passwordHash: opsHash
    },
    {
      id: 'usr-field-01',
      email: 'ramesh.field@neertrace.gov.in',
      name: 'Ramesh Gowda (Zone 1 Field Tech)',
      role: 'FIELD_WORKER',
      phoneNumber: '+91 98803 45678',
      wardAssigned: 2,
      emailVerified: true,
      reputationScore: 95,
      totalReportsSubmitted: 12,
      totalValidReports: 12,
      createdAt: twoDaysAgo,
      passwordHash: workerHash
    },
    {
      id: 'usr-field-02',
      email: 'suresh.field@neertrace.gov.in',
      name: 'Suresh Kumar (Zone 2 Field Tech)',
      role: 'FIELD_WORKER',
      phoneNumber: '+91 98804 56789',
      wardAssigned: 6,
      emailVerified: true,
      reputationScore: 92,
      totalReportsSubmitted: 8,
      totalValidReports: 8,
      createdAt: twoDaysAgo,
      passwordHash: workerHash
    },
    {
      id: 'usr-cit-01',
      email: 'ananya.citizen@gmail.com',
      name: 'Ananya Sharma',
      role: 'CITIZEN',
      phoneNumber: '+91 98450 11223',
      emailVerified: true,
      reputationScore: 85,
      totalReportsSubmitted: 4,
      totalValidReports: 4,
      createdAt: twoDaysAgo,
      passwordHash: citizenHash
    },
    {
      id: 'usr-cit-02',
      email: 'praveen.citizen@gmail.com',
      name: 'Praveen Hegde',
      role: 'CITIZEN',
      phoneNumber: '+91 98451 22334',
      emailVerified: true,
      reputationScore: 80,
      totalReportsSubmitted: 3,
      totalValidReports: 3,
      createdAt: twoDaysAgo,
      passwordHash: citizenHash
    }
  ];

  const waterPoints: WaterPoint[] = [
    {
      id: 'wp-mys-001',
      uniqueCode: 'MYS-W01-RO-001',
      name: 'Mysore Palace North Gate RO Kiosk',
      category: 'COMMUNITY_RO_KIOSK',
      location: {
        latitude: 12.3052,
        longitude: 76.6552,
        address: 'North Gate, Palace Grounds, Chamundipuram',
        wardNumber: 1,
        wardName: 'Chamundipuram'
      },
      schedule: {
        morningHours: '06:00 - 11:30',
        eveningHours: '16:00 - 21:00',
        is24x7: false,
        notes: 'Solar powered RO automated dispensing unit'
      },
      status: 'OPERATIONAL',
      verificationStatus: 'VERIFIED',
      reliabilityScore: 94,
      confidenceLevel: 'HIGH',
      lastVerifiedTime: yesterday,
      sensorInstalled: true,
      activeIncidentId: null,
      evidenceCount: 14,
      createdBy: 'usr-admin-01',
      createdAt: twoDaysAgo,
      updatedAt: yesterday
    },
    {
      id: 'wp-mys-002',
      uniqueCode: 'MYS-W02-TAP-002',
      name: 'Saraswathipuram 1st Main Standpost',
      category: 'STANDPOST_TAP',
      location: {
        latitude: 12.3021,
        longitude: 76.6341,
        address: '1st Main, Near Fire Station, Saraswathipuram',
        wardNumber: 2,
        wardName: 'Saraswathipuram'
      },
      schedule: {
        morningHours: '06:00 - 09:30',
        eveningHours: '17:00 - 20:00',
        is24x7: false,
        notes: 'Municipal supply lines, valve timed'
      },
      status: 'OPERATIONAL',
      verificationStatus: 'VERIFIED',
      reliabilityScore: 88,
      confidenceLevel: 'HIGH',
      lastVerifiedTime: yesterday,
      sensorInstalled: false,
      activeIncidentId: null,
      evidenceCount: 9,
      createdBy: 'usr-admin-01',
      createdAt: twoDaysAgo,
      updatedAt: yesterday
    },
    {
      id: 'wp-mys-003',
      uniqueCode: 'MYS-W03-RO-003',
      name: 'Gokulam 3rd Stage Community RO Kiosk',
      category: 'COMMUNITY_RO_KIOSK',
      location: {
        latitude: 12.3275,
        longitude: 76.6298,
        address: '8th Cross, Temple Road, Gokulam 3rd Stage',
        wardNumber: 3,
        wardName: 'Gokulam'
      },
      schedule: {
        is24x7: true,
        notes: 'Smart Card operated 20L can dispenser'
      },
      status: 'OPERATIONAL',
      verificationStatus: 'VERIFIED',
      reliabilityScore: 96,
      confidenceLevel: 'HIGH',
      lastVerifiedTime: yesterday,
      sensorInstalled: true,
      activeIncidentId: null,
      evidenceCount: 18,
      createdBy: 'usr-admin-01',
      createdAt: twoDaysAgo,
      updatedAt: yesterday
    },
    {
      id: 'wp-mys-004',
      uniqueCode: 'MYS-W06-TAP-004',
      name: 'Devaraja Market Sayyaji Rao Road Public Tap',
      category: 'STANDPOST_TAP',
      location: {
        latitude: 12.3115,
        longitude: 76.6510,
        address: 'West Entry, Sayyaji Rao Road, Devaraja Mohalla',
        wardNumber: 6,
        wardName: 'Devaraja Mohalla'
      },
      schedule: {
        morningHours: '05:30 - 10:30',
        eveningHours: '16:30 - 21:30',
        is24x7: false,
        notes: 'High footfall public market standpost'
      },
      status: 'DEGRADED',
      verificationStatus: 'CORROBORATED',
      reliabilityScore: 58,
      confidenceLevel: 'MEDIUM',
      lastVerifiedTime: twoDaysAgo,
      sensorInstalled: false,
      activeIncidentId: 'inc-mys-001',
      evidenceCount: 6,
      createdBy: 'usr-admin-01',
      createdAt: twoDaysAgo,
      updatedAt: twoHoursAgo
    },
    {
      id: 'wp-mys-005',
      uniqueCode: 'MYS-W05-ATM-005',
      name: 'Kuvempunagar Bus Complex Water ATM',
      category: 'WATER_ATM',
      location: {
        latitude: 12.2880,
        longitude: 76.6265,
        address: 'Opposite Bus Stand, Kuvempunagar',
        wardNumber: 5,
        wardName: 'Kuvempunagar'
      },
      schedule: {
        is24x7: true,
        notes: 'Coin and UPI enabled pure cold drinking water'
      },
      status: 'OPERATIONAL',
      verificationStatus: 'VERIFIED',
      reliabilityScore: 92,
      confidenceLevel: 'HIGH',
      lastVerifiedTime: yesterday,
      sensorInstalled: true,
      activeIncidentId: null,
      evidenceCount: 12,
      createdBy: 'usr-admin-01',
      createdAt: twoDaysAgo,
      updatedAt: yesterday
    },
    {
      id: 'wp-mys-006',
      uniqueCode: 'MYS-W04-BW-006',
      name: 'Jayalakshmipuram Community Borewell Point',
      category: 'PUBLIC_BOREWELL',
      location: {
        latitude: 12.3190,
        longitude: 76.6320,
        address: '5th Main, Jayalakshmipuram Park Road',
        wardNumber: 4,
        wardName: 'Jayalakshmipuram'
      },
      schedule: {
        morningHours: '06:00 - 10:00',
        eveningHours: '17:00 - 20:00',
        is24x7: false
      },
      status: 'OPERATIONAL',
      verificationStatus: 'VERIFIED',
      reliabilityScore: 82,
      confidenceLevel: 'MEDIUM',
      lastVerifiedTime: twoDaysAgo,
      sensorInstalled: false,
      activeIncidentId: null,
      evidenceCount: 5,
      createdBy: 'usr-admin-01',
      createdAt: twoDaysAgo,
      updatedAt: twoDaysAgo
    },
    {
      id: 'wp-mys-007',
      uniqueCode: 'MYS-W09-RO-007',
      name: 'Nazarbad Police Station Junction Kiosk',
      category: 'COMMUNITY_RO_KIOSK',
      location: {
        latitude: 12.3098,
        longitude: 76.6685,
        address: 'Junction near SP Office, Nazarbad',
        wardNumber: 9,
        wardName: 'Nazarbad'
      },
      schedule: {
        is24x7: true
      },
      status: 'OPERATIONAL',
      verificationStatus: 'VERIFIED',
      reliabilityScore: 90,
      confidenceLevel: 'HIGH',
      lastVerifiedTime: yesterday,
      sensorInstalled: true,
      activeIncidentId: null,
      evidenceCount: 11,
      createdBy: 'usr-admin-01',
      createdAt: twoDaysAgo,
      updatedAt: yesterday
    },
    {
      id: 'wp-mys-008',
      uniqueCode: 'MYS-W10-TAP-008',
      name: 'Bannimantap Torch Light Ground Public Tap',
      category: 'STANDPOST_TAP',
      location: {
        latitude: 12.3360,
        longitude: 76.6530,
        address: 'Ring Road Entrance, Bannimantap',
        wardNumber: 10,
        wardName: 'Bannimantap'
      },
      schedule: {
        morningHours: '06:00 - 09:00',
        eveningHours: '17:00 - 19:30',
        is24x7: false
      },
      status: 'MAINTENANCE',
      verificationStatus: 'VERIFIED',
      reliabilityScore: 35,
      confidenceLevel: 'HIGH',
      lastVerifiedTime: yesterday,
      sensorInstalled: false,
      activeIncidentId: 'inc-mys-002',
      evidenceCount: 8,
      createdBy: 'usr-admin-01',
      createdAt: twoDaysAgo,
      updatedAt: yesterday
    },
    {
      id: 'wp-mys-009',
      uniqueCode: 'MYS-W11-RO-009',
      name: 'Hebbal Industrial Area Worker RO Hub',
      category: 'COMMUNITY_RO_KIOSK',
      location: {
        latitude: 12.3550,
        longitude: 76.6120,
        address: 'Main Gate, Hebbal Electronic City Layout',
        wardNumber: 11,
        wardName: 'Hebbal Industrial Area'
      },
      schedule: {
        is24x7: true,
        notes: 'Industrial corridor high capacity RO'
      },
      status: 'OPERATIONAL',
      verificationStatus: 'VERIFIED',
      reliabilityScore: 95,
      confidenceLevel: 'HIGH',
      lastVerifiedTime: yesterday,
      sensorInstalled: true,
      activeIncidentId: null,
      evidenceCount: 22,
      createdBy: 'usr-admin-01',
      createdAt: twoDaysAgo,
      updatedAt: yesterday
    },
    {
      id: 'wp-mys-010',
      uniqueCode: 'MYS-W12-TK-010',
      name: 'Vijayanagar 2nd Stage Water Tank Outlet',
      category: 'OVERHEAD_TANK_OUTLET',
      location: {
        latitude: 12.3320,
        longitude: 76.6050,
        address: 'High Overhead Tank Road, Vijayanagar 2nd Stage',
        wardNumber: 12,
        wardName: 'Vijayanagar 2nd Stage'
      },
      schedule: {
        morningHours: '06:00 - 10:00',
        eveningHours: '16:00 - 20:00',
        is24x7: false
      },
      status: 'OPERATIONAL',
      verificationStatus: 'VERIFIED',
      reliabilityScore: 89,
      confidenceLevel: 'HIGH',
      lastVerifiedTime: yesterday,
      sensorInstalled: true,
      activeIncidentId: null,
      evidenceCount: 15,
      createdBy: 'usr-admin-01',
      createdAt: twoDaysAgo,
      updatedAt: yesterday
    }
  ];

  const incidents: Incident[] = [
    {
      id: 'inc-mys-001',
      waterPointId: 'wp-mys-004',
      waterPointName: 'Devaraja Market Sayyaji Rao Road Public Tap',
      waterPointLocation: {
        latitude: 12.3115,
        longitude: 76.6510,
        address: 'West Entry, Sayyaji Rao Road, Devaraja Mohalla',
        wardNumber: 6,
        wardName: 'Devaraja Mohalla'
      },
      status: 'CORROBORATED',
      severity: 'MEDIUM',
      category: 'LOW_FLOW',
      title: 'Severely Reduced Flow at Devaraja Market West Tap',
      summary: 'Multiple vendors and visitors report trickle flow during afternoon peak operating hours.',
      reportCount: 2,
      reportIds: ['rep-mys-001', 'rep-mys-002'],
      contributingReporters: ['usr-cit-01', 'usr-cit-02'],
      initialReportedAt: twoHoursAgo,
      corroboratedAt: new Date(now.getTime() - 1 * 3600000).toISOString(),
      updatedAt: new Date(now.getTime() - 1 * 3600000).toISOString(),
      aiExplanation: 'NRIE Multi-Signal Corroborator confirmed 2 independent citizen submissions within 28 meters and 45 minutes of each other. Corroboration threshold achieved; status escalated to CORROBORATED.'
    },
    {
      id: 'inc-mys-002',
      waterPointId: 'wp-mys-008',
      waterPointName: 'Bannimantap Torch Light Ground Public Tap',
      waterPointLocation: {
        latitude: 12.3360,
        longitude: 76.6530,
        address: 'Ring Road Entrance, Bannimantap',
        wardNumber: 10,
        wardName: 'Bannimantap'
      },
      status: 'REPAIR_IN_PROGRESS',
      severity: 'HIGH',
      category: 'DAMAGED_TAP',
      title: 'Main Brass Valve Sheared at Bannimantap Standpost',
      summary: 'Tap handle snapped causing continuous drainage wastage; valve assembly replacement scheduled.',
      reportCount: 3,
      reportIds: ['rep-mys-003'],
      contributingReporters: ['usr-cit-01'],
      initialReportedAt: yesterday,
      corroboratedAt: yesterday,
      verifiedAt: yesterday,
      assignedAt: yesterday,
      repairStartedAt: twoHoursAgo,
      assignedWorkerId: 'usr-field-02',
      assignedWorkerName: 'Suresh Kumar (Zone 2 Field Tech)',
      verifiedBy: 'usr-ops-01',
      verifiedByRole: 'OPERATIONS_MANAGER',
      updatedAt: twoHoursAgo,
      aiExplanation: 'Field technician Suresh Kumar dispatched with replacement 3/4 inch brass lever valve kit. Repair actively underway.'
    }
  ];

  const reports: CitizenReport[] = [
    {
      id: 'rep-mys-001',
      waterPointId: 'wp-mys-004',
      waterPointName: 'Devaraja Market Sayyaji Rao Road Public Tap',
      reporterId: 'usr-cit-01',
      reporterRole: 'CITIZEN',
      reporterName: 'Ananya Sharma',
      category: 'LOW_FLOW',
      description: 'Barely a trickle coming out since morning. People waiting in long line.',
      location: {
        latitude: 12.3116,
        longitude: 76.6512
      },
      confidenceScore: 88,
      status: 'CORROBORATED',
      isDuplicate: false,
      corroboratedIncidentId: 'inc-mys-001',
      distanceFromWaterPointMeters: 24,
      createdAt: twoHoursAgo
    },
    {
      id: 'rep-mys-002',
      waterPointId: 'wp-mys-004',
      waterPointName: 'Devaraja Market Sayyaji Rao Road Public Tap',
      reporterId: 'usr-cit-02',
      reporterRole: 'CITIZEN',
      reporterName: 'Praveen Hegde',
      category: 'LOW_FLOW',
      description: 'Confirmed low water pressure at Sayyaji Rao road entry tap.',
      location: {
        latitude: 12.3114,
        longitude: 76.6509
      },
      confidenceScore: 92,
      status: 'CORROBORATED',
      isDuplicate: false,
      corroboratedIncidentId: 'inc-mys-001',
      distanceFromWaterPointMeters: 18,
      createdAt: new Date(now.getTime() - 1 * 3600000).toISOString()
    }
  ];

  const verifications: VerificationRecord[] = [
    {
      id: 'ver-mys-001',
      waterPointId: 'wp-mys-001',
      verifierId: 'usr-field-01',
      verifierName: 'Ramesh Gowda (Zone 1 Field Tech)',
      verifierRole: 'FIELD_WORKER',
      method: 'PHYSICAL_INSPECTION',
      isWaterFlowing: true,
      flowRateRating: 'NORMAL',
      latitude: 12.3052,
      longitude: 76.6552,
      notes: 'RO filtration system inspected. TDS measured at 120 ppm (well within BIS 10500 drinking standards). Flow rate 8.5 L/min.',
      timestamp: yesterday
    }
  ];

  const maintenanceJobs: MaintenanceJob[] = [
    {
      id: 'job-mys-001',
      incidentId: 'inc-mys-002',
      waterPointId: 'wp-mys-008',
      waterPointName: 'Bannimantap Torch Light Ground Public Tap',
      assignedWorkerId: 'usr-field-02',
      assignedWorkerName: 'Suresh Kumar (Zone 2 Field Tech)',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      notes: 'Replacing broken tap head and Teflon seal ring to halt pipe leakage.',
      scheduledDate: new Date().toISOString().split('T')[0],
      startedAt: twoHoursAgo,
      createdAt: yesterday,
      updatedAt: twoHoursAgo
    }
  ];

  const restorationProofs: RestorationProof[] = [
    {
      id: 'rst-mys-001',
      incidentId: 'inc-mys-002',
      maintenanceJobId: 'job-mys-001',
      waterPointId: 'wp-mys-008',
      status: 'PENDING_EVIDENCE',
      observationsRequired: 2,
      observations: [],
      verificationConfidence: 0,
      createdAt: yesterday,
      updatedAt: yesterday
    }
  ];

  const dataSources: DataSource[] = [
    {
      id: 'src-osm',
      name: 'OpenStreetMap Overpass Geospatial Discovery',
      type: 'OPENSTREETMAP',
      provider: 'OpenStreetMap Foundation (Overpass API)',
      status: 'HEALTHY',
      lastSyncedAt: yesterday,
      recordCount: 42,
      freshnessMinutes: 180,
      accuracyEstimate: 'Candidate discovery level; requires civic verification'
    },
    {
      id: 'src-citizen',
      name: 'Citizen Real-Time Ground Submissions',
      type: 'CITIZEN_REPORTS',
      provider: 'NEERTRACE Citizen Mobile Web App',
      status: 'HEALTHY',
      lastSyncedAt: new Date().toISOString(),
      recordCount: 154,
      freshnessMinutes: 2,
      accuracyEstimate: 'Multi-signal corroborated via NRIE engine'
    },
    {
      id: 'src-field',
      name: 'Mysuru City Corporation Field Inspection Audits',
      type: 'FIELD_INSPECTION',
      provider: 'Authorized Field Technician Inspections',
      status: 'HEALTHY',
      lastSyncedAt: yesterday,
      recordCount: 88,
      freshnessMinutes: 60,
      accuracyEstimate: '100% verified ground truth with photo & GPS proof'
    },
    {
      id: 'src-iot',
      name: 'Smart Kiosk Ultrasonic Flow & Pressure Telemetry',
      type: 'IOT_TELEMETRY',
      provider: 'Kiosk Embedded Sensor Array',
      status: 'HEALTHY',
      lastSyncedAt: new Date().toISOString(),
      recordCount: 1240,
      freshnessMinutes: 5,
      accuracyEstimate: 'Direct calibrated continuous telemetry'
    }
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'aud-mys-001',
      actorId: 'usr-admin-01',
      actorName: 'Dr. Rajesh Rao',
      actorRole: 'SUPER_ADMIN',
      action: 'SYSTEM_INITIALIZATION',
      targetType: 'SYSTEM',
      targetId: 'neertrace-core',
      details: { message: 'Mysuru Pilot platform initialized with 10 verified points across 15 wards.' },
      timestamp: twoDaysAgo
    },
    {
      id: 'aud-mys-002',
      actorId: 'usr-ops-01',
      actorName: 'Kavitha Patil',
      actorRole: 'OPERATIONS_MANAGER',
      action: 'INCIDENT_DISPATCH',
      targetType: 'INCIDENT',
      targetId: 'inc-mys-002',
      details: { assignedWorker: 'Suresh Kumar', priority: 'HIGH' },
      timestamp: yesterday
    }
  ];

  const notifications: Notification[] = [
    {
      id: 'notif-001',
      userId: 'usr-field-02',
      role: 'FIELD_WORKER',
      title: 'New Maintenance Assignment',
      message: 'You have been dispatched to Bannimantap Standpost (inc-mys-002) for valve replacement.',
      type: 'ASSIGNMENT',
      linkUrl: '/field/inc-mys-002',
      isRead: false,
      createdAt: yesterday
    },
    {
      id: 'notif-002',
      userId: 'usr-ops-01',
      role: 'OPERATIONS_MANAGER',
      title: 'Corroborated Low-Flow Anomaly',
      message: 'Devaraja Market Tap corroborated by 2 citizen reports. Review required.',
      type: 'ALERT',
      linkUrl: '/dashboard',
      isRead: false,
      createdAt: new Date(now.getTime() - 1 * 3600000).toISOString()
    }
  ];

  return {
    users,
    waterPoints,
    incidents,
    reports,
    verifications,
    maintenanceJobs,
    restorationProofs,
    dataSources,
    auditLogs,
    notifications
  };
}
