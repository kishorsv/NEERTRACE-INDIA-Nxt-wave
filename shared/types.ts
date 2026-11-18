// ============================================================================
// NEERTRACE INDIA — Shared Types & Enums
// Pilot: Mysuru, Karnataka, India
// ============================================================================

export type UserRole = 
  | 'CITIZEN' 
  | 'FIELD_WORKER' 
  | 'OPERATIONS_MANAGER' 
  | 'SUPER_ADMIN';

export type WaterPointStatus = 
  | 'OPERATIONAL' 
  | 'DEGRADED' 
  | 'UNAVAILABLE' 
  | 'MAINTENANCE' 
  | 'UNKNOWN';

export type WaterPointCategory = 
  | 'STANDPOST_TAP' 
  | 'COMMUNITY_RO_KIOSK' 
  | 'PUBLIC_BOREWELL' 
  | 'WATER_ATM' 
  | 'OVERHEAD_TANK_OUTLET' 
  | 'SCHOOL_ANGNWADI_POINT';

export type IncidentStatus = 
  | 'SUBMITTED' 
  | 'SUSPECTED' 
  | 'CORROBORATED' 
  | 'VERIFIED' 
  | 'ASSIGNED' 
  | 'REPAIR_IN_PROGRESS' 
  | 'RESTORATION_CHECK' 
  | 'RESOLVED';

export type IncidentSeverity = 
  | 'LOW' 
  | 'MEDIUM' 
  | 'HIGH' 
  | 'CRITICAL';

export type ReportCategory = 
  | 'NO_WATER' 
  | 'LOW_FLOW' 
  | 'DAMAGED_TAP' 
  | 'CONTAMINATION' 
  | 'LEAKAGE' 
  | 'SCHEDULE_VIOLATION' 
  | 'MAINTENANCE_REQUIRED';

export type VerificationStatus = 
  | 'PENDING' 
  | 'CORROBORATED' 
  | 'VERIFIED' 
  | 'REJECTED' 
  | 'OVERRIDDEN';

export type ConfidenceLevel = 
  | 'HIGH' 
  | 'MEDIUM' 
  | 'LOW' 
  | 'INSUFFICIENT_DATA';

export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  address?: string;
  wardNumber?: number;
  wardName?: string;
}

export interface OperatingSchedule {
  morningHours?: string; // e.g. "06:00 - 09:30"
  eveningHours?: string; // e.g. "17:00 - 20:30"
  is24x7: boolean;
  notes?: string;
}

export interface ReliabilityBreakdown {
  score: number; // 0-100
  confidenceLevel: ConfidenceLevel;
  confidenceScore: number; // 0-100
  recentObservationsScore: number;
  incidentPenalty: number;
  timeDecayPenalty: number;
  maintenanceBonus: number;
  uptimeFactor: number;
  reasons: string[];
  lastVerifiedTime: string | null;
  evidenceCount: number;
  calculationTimestamp: string;
}

export interface WaterPoint {
  id: string;
  uniqueCode: string; // e.g. "MYS-W14-RO-003"
  name: string;
  category: WaterPointCategory;
  location: GeoLocation;
  schedule: OperatingSchedule;
  status: WaterPointStatus;
  verificationStatus: VerificationStatus;
  reliabilityScore: number; // 0 - 100
  confidenceLevel: ConfidenceLevel;
  lastVerifiedTime: string | null;
  sensorInstalled: boolean;
  activeIncidentId: string | null;
  evidenceCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CitizenReport {
  id: string;
  waterPointId: string;
  waterPointName: string;
  reporterId: string;
  reporterRole: UserRole;
  reporterName?: string;
  category: ReportCategory;
  description: string;
  location: GeoLocation;
  photoUrl?: string;
  confidenceScore: number; // 0-100 calculated by NRIE
  status: 'SUBMITTED' | 'CORROBORATED' | 'REJECTED' | 'PROCESSED';
  isDuplicate: boolean;
  corroboratedIncidentId?: string;
  distanceFromWaterPointMeters: number;
  createdAt: string;
}

export interface Incident {
  id: string;
  waterPointId: string;
  waterPointName: string;
  waterPointLocation: GeoLocation;
  status: IncidentStatus;
  severity: IncidentSeverity;
  category: ReportCategory;
  title: string;
  summary: string;
  reportCount: number;
  reportIds: string[];
  contributingReporters: string[];
  initialReportedAt: string;
  corroboratedAt?: string;
  verifiedAt?: string;
  assignedAt?: string;
  repairStartedAt?: string;
  restorationRequestedAt?: string;
  resolvedAt?: string;
  assignedWorkerId?: string;
  assignedWorkerName?: string;
  verifiedBy?: string;
  verifiedByRole?: UserRole;
  aiExplanation?: string;
  restorationEvidenceId?: string;
  updatedAt: string;
}

export interface VerificationRecord {
  id: string;
  incidentId?: string;
  waterPointId: string;
  verifierId: string;
  verifierName: string;
  verifierRole: UserRole;
  method: 'PHYSICAL_INSPECTION' | 'CITIZEN_CONFIRMATION' | 'COMMUNITY_LEADER' | 'IOT_FLOW_SENSOR' | 'ADMIN_OVERRIDE';
  isWaterFlowing: boolean;
  waterQualityObservations?: string;
  flowRateRating?: 'NONE' | 'TRICKLE' | 'MODERATE' | 'NORMAL' | 'HIGH';
  photoUrl?: string;
  latitude: number;
  longitude: number;
  notes: string;
  overrideReason?: string;
  timestamp: string;
}

export interface MaintenanceJob {
  id: string;
  incidentId: string;
  waterPointId: string;
  waterPointName: string;
  assignedWorkerId: string;
  assignedWorkerName: string;
  status: 'SCHEDULED' | 'DISPATCHED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  priority: IncidentSeverity;
  notes: string;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  partsReplaced?: string[];
  scheduledDate: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RestorationObservation {
  observerId: string;
  observerName: string;
  observerRole: UserRole;
  isWaterFlowing: boolean;
  pressureSufficient: boolean;
  photoUrl?: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  timestamp: string;
  notes?: string;
}

export interface RestorationProof {
  id: string;
  incidentId: string;
  maintenanceJobId: string;
  waterPointId: string;
  status: 'PENDING_EVIDENCE' | 'PARTIALLY_CORROBORATED' | 'RESTORED_VERIFIED' | 'REJECTED_STILL_BROKEN';
  observationsRequired: number;
  observations: RestorationObservation[];
  verificationConfidence: number; // 0-100
  adminOverrideReason?: string;
  restoredAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phoneNumber?: string;
  wardAssigned?: number;
  emailVerified: boolean;
  reputationScore: number; // 0-100
  totalReportsSubmitted: number;
  totalValidReports: number;
  preferredLanguage?: string;
  voiceEnabled?: boolean;
  voiceRate?: number;
  createdAt: string;
  lastLoginAt?: string;
}

export type SupportedLanguageCode =
  // 23 Official Indian Languages
  | 'en' // English
  | 'kn' // Kannada (Mysuru State Language)
  | 'hi' // Hindi
  | 'ta' // Tamil
  | 'te' // Telugu
  | 'ml' // Malayalam
  | 'mr' // Marathi
  | 'bn' // Bengali
  | 'gu' // Gujarati
  | 'pa' // Punjabi
  | 'or' // Odia
  | 'as' // Assamese
  | 'ur' // Urdu (RTL)
  | 'sa' // Sanskrit
  | 'ks' // Kashmiri
  | 'kok' // Konkani
  | 'mni' // Manipuri
  | 'ne' // Nepali
  | 'sd' // Sindhi
  | 'doi' // Dogri
  | 'mai' // Maithili
  | 'brx' // Bodo
  | 'sat' // Santali
  // International Languages
  | 'es' // Spanish
  | 'fr' // French
  | 'de' // German
  | 'ar' // Arabic (RTL)
  | 'zh-CN' // Simplified Chinese
  | 'zh-TW' // Traditional Chinese
  | 'ja' // Japanese
  | 'ko' // Korean
  | 'pt' // Portuguese
  | 'ru' // Russian
  | 'id' // Indonesian
  | 'sw'; // Swahili

export interface SupportedLanguage {
  code: SupportedLanguageCode;
  name: string;
  nativeName: string;
  script: string;
  direction: 'ltr' | 'rtl';
  isIndian: boolean;
  isPopular?: boolean;
  speechCode: string;
  tier: 'FULL' | 'EXTENDED' | 'BETA';
}

export interface AssistantConversation {
  id: string;
  userId: string;
  title: string;
  language: string;
  messageCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AssistantMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  language?: string;
  feedback?: 'UP' | 'DOWN' | null;
  citations?: Array<{
    waterPointId?: string;
    name?: string;
    status?: string;
    reliabilityScore?: number;
  }> | string[];
  suggestedQuestions?: string[];
  toolCalls?: Array<{
    name: string;
    params?: any;
    resultSummary?: string;
  }>;
  createdAt: string;
}

export interface TranslationCacheItem {
  id?: string;
  key?: string;
  hashKey?: string;
  sourceLang?: string;
  sourceLanguage?: string;
  targetLang?: string;
  targetLanguage?: string;
  sourceText?: string;
  originalText?: string;
  translatedText: string;
  provider: 'GEMINI_AI' | 'GOOGLE_CLOUD_TRANSLATE' | 'DICTIONARY_CACHE' | 'LOCAL_DICTIONARY' | 'CACHE' | 'FALLBACK';
  createdAt: string;
}

export interface TranslateRequest {
  text: string;
  sourceLang?: string;
  targetLang: string;
  context?: string;
}

export interface TranslateResponse {
  originalText: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
  provider: string;
  isMachineTranslated: boolean;
  timestamp: string;
}

export interface Notification {
  id: string;
  userId: string;
  role?: UserRole;
  title: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'ALERT' | 'ASSIGNMENT' | 'RESTORATION';
  linkUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: 'WATER_POINT' | 'INCIDENT' | 'MAINTENANCE' | 'USER' | 'SYSTEM' | 'RESTORATION';
  targetId: string;
  details: Record<string, any>;
  ipAddress?: string;
  timestamp: string;
}

export interface DataSource {
  id: string;
  name: string;
  type: 'OPENSTREETMAP' | 'MUNICIPAL_DATASET' | 'CITIZEN_REPORTS' | 'FIELD_INSPECTION' | 'IOT_TELEMETRY';
  provider: string;
  status: 'HEALTHY' | 'DEGRADED' | 'UNREACHABLE' | 'STANDBY';
  lastSyncedAt: string;
  recordCount: number;
  freshnessMinutes: number;
  accuracyEstimate: string;
}

export interface DashboardMetrics {
  totalWaterPoints: number;
  operationalPoints: number;
  degradedPoints: number;
  suspectedFailures: number;
  verifiedFailures: number;
  underMaintenance: number;
  restorationRequestsPending: number;
  recentlyVerifiedCount: number;
  averageVerificationTimeMinutes: number;
  averageRestorationTimeHours: number;
  dataFreshnessSeconds: number;
  systemReliabilityIndex: number;
  lastCalculatedAt: string;
}
