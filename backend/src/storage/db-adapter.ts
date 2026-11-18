import {
  WaterPoint,
  CitizenReport,
  Incident,
  VerificationRecord,
  MaintenanceJob,
  RestorationProof,
  User,
  Notification,
  AuditLog,
  DataSource,
  DashboardMetrics,
  AssistantConversation,
  AssistantMessage,
  TranslationCacheItem
} from '@neertrace/shared';

export interface IDatabaseAdapter {
  init(): Promise<void>;
  flushSync?(): void;
  
  // Water Points
  getWaterPoints(filter?: { status?: string; ward?: number; search?: string; page?: number; limit?: number }): Promise<WaterPoint[]>;
  getWaterPointById(id: string): Promise<WaterPoint | null>;
  saveWaterPoint(waterPoint: WaterPoint): Promise<WaterPoint>;
  updateWaterPoint(id: string, updates: Partial<WaterPoint>): Promise<WaterPoint | null>;
  deleteWaterPoint(id: string): Promise<boolean>;

  // Reports
  getReports(filter?: { waterPointId?: string; reporterId?: string; status?: string; page?: number; limit?: number }): Promise<CitizenReport[]>;
  getReportById(id: string): Promise<CitizenReport | null>;
  saveReport(report: CitizenReport): Promise<CitizenReport>;
  updateReport(id: string, updates: Partial<CitizenReport>): Promise<CitizenReport | null>;

  // Incidents
  getIncidents(filter?: { waterPointId?: string; status?: string; assignedWorkerId?: string; page?: number; limit?: number }): Promise<Incident[]>;
  getIncidentById(id: string): Promise<Incident | null>;
  saveIncident(incident: Incident): Promise<Incident>;
  updateIncident(id: string, updates: Partial<Incident>): Promise<Incident | null>;

  // Verifications
  getVerifications(waterPointId?: string): Promise<VerificationRecord[]>;
  saveVerification(verification: VerificationRecord): Promise<VerificationRecord>;

  // Maintenance Jobs
  getMaintenanceJobs(filter?: { workerId?: string; status?: string; waterPointId?: string; page?: number; limit?: number }): Promise<MaintenanceJob[]>;
  getMaintenanceJobById(id: string): Promise<MaintenanceJob | null>;
  saveMaintenanceJob(job: MaintenanceJob): Promise<MaintenanceJob>;
  updateMaintenanceJob(id: string, updates: Partial<MaintenanceJob>): Promise<MaintenanceJob | null>;

  // Restoration Proofs
  getRestorationProofByIncident(incidentId: string): Promise<RestorationProof | null>;
  getRestorationProofById(id: string): Promise<RestorationProof | null>;
  saveRestorationProof(proof: RestorationProof): Promise<RestorationProof>;
  updateRestorationProof(id: string, updates: Partial<RestorationProof>): Promise<RestorationProof | null>;

  // Users
  getUserById(id: string): Promise<User | null>;
  getUserByEmail(email: string): Promise<(User & { passwordHash?: string }) | null>;
  saveUser(user: User & { passwordHash?: string }): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | null>;
  getUsers(): Promise<User[]>;

  // Notifications
  getNotifications(userId: string, role?: string): Promise<Notification[]>;
  saveNotification(notification: Notification): Promise<Notification>;
  markNotificationRead(id: string): Promise<boolean>;

  // Audit Logs
  getAuditLogs(limit?: number): Promise<AuditLog[]>;
  saveAuditLog(log: AuditLog): Promise<AuditLog>;

  // Data Sources
  getDataSources(): Promise<DataSource[]>;
  updateDataSource(id: string, updates: Partial<DataSource>): Promise<DataSource | null>;

  // Metrics
  getDashboardMetrics(): Promise<DashboardMetrics>;

  // AI Assistant Conversations & Messages
  getAssistantConversations(userId: string): Promise<AssistantConversation[]>;
  getAssistantConversationById(id: string): Promise<AssistantConversation | null>;
  saveAssistantConversation(conv: AssistantConversation): Promise<AssistantConversation>;
  deleteAssistantConversation(id: string, userId: string): Promise<boolean>;
  getAssistantMessages(conversationId: string): Promise<AssistantMessage[]>;
  saveAssistantMessage(msg: AssistantMessage): Promise<AssistantMessage>;
  updateAssistantMessageFeedback(id: string, feedback: 'UP' | 'DOWN'): Promise<boolean>;

  // Translation Cache
  getTranslationCache(hashKey: string): Promise<TranslationCacheItem | null>;
  saveTranslationCache(item: TranslationCacheItem): Promise<TranslationCacheItem>;
}
