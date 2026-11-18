import fs from 'fs';
import path from 'path';
import { IDatabaseAdapter } from './db-adapter';
import { getInitialSeedData } from './seed-data';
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
import { CONFIG } from '../config';

interface LocalDatabaseState {
  users: Array<User & { passwordHash?: string }>;
  waterPoints: WaterPoint[];
  incidents: Incident[];
  reports: CitizenReport[];
  verifications: VerificationRecord[];
  maintenanceJobs: MaintenanceJob[];
  restorationProofs: RestorationProof[];
  dataSources: DataSource[];
  auditLogs: AuditLog[];
  notifications: Notification[];
  assistantConversations: AssistantConversation[];
  assistantMessages: AssistantMessage[];
  translationCache: TranslationCacheItem[];
}

export class LocalJsonDatabase implements IDatabaseAdapter {
  private filePath: string;
  private state!: LocalDatabaseState;
  private isLoaded = false;
  private isFlushing = false;
  private hasPendingFlush = false;
  private cachedMetrics: DashboardMetrics | null = null;
  private metricsCacheExpiry: number = 0;

  constructor() {
    this.filePath = path.join(CONFIG.LOCAL_DATA_DIR, 'neertrace-db.json');
  }

  public async init(): Promise<void> {
    if (this.isLoaded) return;

    if (!fs.existsSync(CONFIG.LOCAL_DATA_DIR)) {
      fs.mkdirSync(CONFIG.LOCAL_DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(CONFIG.LOCAL_UPLOADS_DIR)) {
      fs.mkdirSync(CONFIG.LOCAL_UPLOADS_DIR, { recursive: true });
    }

    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        this.state = JSON.parse(raw);
        if (!this.state.assistantConversations) this.state.assistantConversations = [];
        if (!this.state.assistantMessages) this.state.assistantMessages = [];
        if (!this.state.translationCache) this.state.translationCache = [];
        this.isLoaded = true;
        console.log(`[LocalJsonDatabase] Loaded existing database from ${this.filePath}`);
        return;
      } catch (err) {
        console.warn('[LocalJsonDatabase] Corrupted DB file found. Re-initializing with seed data.');
      }
    }

    // Initialize with Seed Data
    const seed = getInitialSeedData();
    this.state = {
      users: seed.users,
      waterPoints: seed.waterPoints,
      incidents: seed.incidents,
      reports: seed.reports,
      verifications: seed.verifications,
      maintenanceJobs: seed.maintenanceJobs,
      restorationProofs: seed.restorationProofs,
      dataSources: seed.dataSources,
      auditLogs: seed.auditLogs,
      notifications: seed.notifications,
      assistantConversations: [],
      assistantMessages: [],
      translationCache: []
    };
    this.flush();
    this.isLoaded = true;
    console.log(`[LocalJsonDatabase] Seeded new Mysuru pilot database at ${this.filePath}`);
  }

  private invalidateCache(): void {
    this.cachedMetrics = null;
    this.metricsCacheExpiry = 0;
  }

  // Non-blocking asynchronous batched flush with atomic write
  private flush(): void {
    this.invalidateCache();
    if (this.isFlushing) {
      this.hasPendingFlush = true;
      return;
    }

    this.isFlushing = true;
    setImmediate(async () => {
      try {
        const data = JSON.stringify(this.state, null, 2);
        const tmpPath = `${this.filePath}.tmp.${Date.now()}`;
        await fs.promises.writeFile(tmpPath, data, 'utf-8');
        await fs.promises.rename(tmpPath, this.filePath);
      } catch (err) {
        console.error('[LocalJsonDatabase] Failed async atomic flush:', err);
      } finally {
        this.isFlushing = false;
        if (this.hasPendingFlush) {
          this.hasPendingFlush = false;
          this.flush();
        }
      }
    });
  }

  // Synchronous flush for graceful termination (SIGTERM / SIGINT)
  public flushSync(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (err) {
      console.error('[LocalJsonDatabase] Failed sync flush:', err);
    }
  }

  // --- Water Points ---
  public async getWaterPoints(filter?: { status?: string; ward?: number; search?: string; page?: number; limit?: number }): Promise<WaterPoint[]> {
    let result = [...this.state.waterPoints];
    if (filter?.status) {
      result = result.filter(wp => wp.status === filter.status);
    }
    if (filter?.ward) {
      result = result.filter(wp => wp.location.wardNumber === filter.ward);
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(wp =>
        wp.name.toLowerCase().includes(q) ||
        wp.uniqueCode.toLowerCase().includes(q) ||
        (wp.location.address && wp.location.address.toLowerCase().includes(q))
      );
    }

    if (filter?.page && filter?.limit) {
      const start = (filter.page - 1) * filter.limit;
      result = result.slice(start, start + filter.limit);
    } else if (filter?.limit) {
      result = result.slice(0, filter.limit);
    }

    return result;
  }

  public async getWaterPointById(id: string): Promise<WaterPoint | null> {
    return this.state.waterPoints.find(wp => wp.id === id) || null;
  }

  public async saveWaterPoint(waterPoint: WaterPoint): Promise<WaterPoint> {
    const idx = this.state.waterPoints.findIndex(wp => wp.id === waterPoint.id);
    if (idx >= 0) {
      this.state.waterPoints[idx] = waterPoint;
    } else {
      this.state.waterPoints.push(waterPoint);
    }
    this.flush();
    return waterPoint;
  }

  public async updateWaterPoint(id: string, updates: Partial<WaterPoint>): Promise<WaterPoint | null> {
    const idx = this.state.waterPoints.findIndex(wp => wp.id === id);
    if (idx < 0) return null;
    this.state.waterPoints[idx] = {
      ...this.state.waterPoints[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.flush();
    return this.state.waterPoints[idx];
  }

  public async deleteWaterPoint(id: string): Promise<boolean> {
    const initialLen = this.state.waterPoints.length;
    this.state.waterPoints = this.state.waterPoints.filter(wp => wp.id !== id);
    if (this.state.waterPoints.length !== initialLen) {
      this.flush();
      return true;
    }
    return false;
  }

  // --- Reports ---
  public async getReports(filter?: { waterPointId?: string; reporterId?: string; status?: string }): Promise<CitizenReport[]> {
    let result = [...this.state.reports];
    if (filter?.waterPointId) {
      result = result.filter(r => r.waterPointId === filter.waterPointId);
    }
    if (filter?.reporterId) {
      result = result.filter(r => r.reporterId === filter.reporterId);
    }
    if (filter?.status) {
      result = result.filter(r => r.status === filter.status);
    }
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public async getReportById(id: string): Promise<CitizenReport | null> {
    return this.state.reports.find(r => r.id === id) || null;
  }

  public async saveReport(report: CitizenReport): Promise<CitizenReport> {
    this.state.reports.push(report);
    this.flush();
    return report;
  }

  public async updateReport(id: string, updates: Partial<CitizenReport>): Promise<CitizenReport | null> {
    const idx = this.state.reports.findIndex(r => r.id === id);
    if (idx < 0) return null;
    this.state.reports[idx] = { ...this.state.reports[idx], ...updates };
    this.flush();
    return this.state.reports[idx];
  }

  // --- Incidents ---
  public async getIncidents(filter?: { waterPointId?: string; status?: string; assignedWorkerId?: string }): Promise<Incident[]> {
    let result = [...this.state.incidents];
    if (filter?.waterPointId) {
      result = result.filter(inc => inc.waterPointId === filter.waterPointId);
    }
    if (filter?.status) {
      result = result.filter(inc => inc.status === filter.status);
    }
    if (filter?.assignedWorkerId) {
      result = result.filter(inc => inc.assignedWorkerId === filter.assignedWorkerId);
    }
    return result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public async getIncidentById(id: string): Promise<Incident | null> {
    return this.state.incidents.find(inc => inc.id === id) || null;
  }

  public async saveIncident(incident: Incident): Promise<Incident> {
    const idx = this.state.incidents.findIndex(inc => inc.id === incident.id);
    if (idx >= 0) {
      this.state.incidents[idx] = incident;
    } else {
      this.state.incidents.push(incident);
    }
    this.flush();
    return incident;
  }

  public async updateIncident(id: string, updates: Partial<Incident>): Promise<Incident | null> {
    const idx = this.state.incidents.findIndex(inc => inc.id === id);
    if (idx < 0) return null;
    this.state.incidents[idx] = {
      ...this.state.incidents[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.flush();
    return this.state.incidents[idx];
  }

  // --- Verifications ---
  public async getVerifications(waterPointId?: string): Promise<VerificationRecord[]> {
    let result = [...this.state.verifications];
    if (waterPointId) {
      result = result.filter(v => v.waterPointId === waterPointId);
    }
    return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public async saveVerification(verification: VerificationRecord): Promise<VerificationRecord> {
    this.state.verifications.push(verification);
    this.flush();
    return verification;
  }

  // --- Maintenance Jobs ---
  public async getMaintenanceJobs(filter?: { workerId?: string; status?: string; waterPointId?: string }): Promise<MaintenanceJob[]> {
    let result = [...this.state.maintenanceJobs];
    if (filter?.workerId) {
      result = result.filter(j => j.assignedWorkerId === filter.workerId);
    }
    if (filter?.status) {
      result = result.filter(j => j.status === filter.status);
    }
    if (filter?.waterPointId) {
      result = result.filter(j => j.waterPointId === filter.waterPointId);
    }
    return result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public async getMaintenanceJobById(id: string): Promise<MaintenanceJob | null> {
    return this.state.maintenanceJobs.find(j => j.id === id) || null;
  }

  public async saveMaintenanceJob(job: MaintenanceJob): Promise<MaintenanceJob> {
    const idx = this.state.maintenanceJobs.findIndex(j => j.id === job.id);
    if (idx >= 0) {
      this.state.maintenanceJobs[idx] = job;
    } else {
      this.state.maintenanceJobs.push(job);
    }
    this.flush();
    return job;
  }

  public async updateMaintenanceJob(id: string, updates: Partial<MaintenanceJob>): Promise<MaintenanceJob | null> {
    const idx = this.state.maintenanceJobs.findIndex(j => j.id === id);
    if (idx < 0) return null;
    this.state.maintenanceJobs[idx] = {
      ...this.state.maintenanceJobs[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.flush();
    return this.state.maintenanceJobs[idx];
  }

  // --- Restoration Proofs ---
  public async getRestorationProofByIncident(incidentId: string): Promise<RestorationProof | null> {
    return this.state.restorationProofs.find(p => p.incidentId === incidentId) || null;
  }

  public async getRestorationProofById(id: string): Promise<RestorationProof | null> {
    return this.state.restorationProofs.find(p => p.id === id) || null;
  }

  public async saveRestorationProof(proof: RestorationProof): Promise<RestorationProof> {
    const idx = this.state.restorationProofs.findIndex(p => p.id === proof.id);
    if (idx >= 0) {
      this.state.restorationProofs[idx] = proof;
    } else {
      this.state.restorationProofs.push(proof);
    }
    this.flush();
    return proof;
  }

  public async updateRestorationProof(id: string, updates: Partial<RestorationProof>): Promise<RestorationProof | null> {
    const idx = this.state.restorationProofs.findIndex(p => p.id === id);
    if (idx < 0) return null;
    this.state.restorationProofs[idx] = {
      ...this.state.restorationProofs[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.flush();
    return this.state.restorationProofs[idx];
  }

  // --- Users ---
  public async getUserById(id: string): Promise<User | null> {
    const user = this.state.users.find(u => u.id === id);
    if (!user) return null;
    const { passwordHash, ...clean } = user;
    return clean;
  }

  public async getUserByEmail(email: string): Promise<(User & { passwordHash?: string }) | null> {
    const normalized = email.toLowerCase().trim();
    return this.state.users.find(u => u.email.toLowerCase() === normalized) || null;
  }

  public async saveUser(user: User & { passwordHash?: string }): Promise<User> {
    const idx = this.state.users.findIndex(u => u.id === user.id);
    if (idx >= 0) {
      this.state.users[idx] = user;
    } else {
      this.state.users.push(user);
    }
    this.flush();
    const { passwordHash, ...clean } = user;
    return clean;
  }

  public async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    const idx = this.state.users.findIndex(u => u.id === id);
    if (idx < 0) return null;
    this.state.users[idx] = { ...this.state.users[idx], ...updates };
    this.flush();
    const { passwordHash, ...clean } = this.state.users[idx];
    return clean;
  }

  public async getUsers(): Promise<User[]> {
    return this.state.users.map(({ passwordHash, ...clean }) => clean);
  }

  // --- Notifications ---
  public async getNotifications(userId: string, role?: string): Promise<Notification[]> {
    return this.state.notifications
      .filter(n => n.userId === userId || (role && n.role === role))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public async saveNotification(notification: Notification): Promise<Notification> {
    this.state.notifications.unshift(notification);
    this.flush();
    return notification;
  }

  public async markNotificationRead(id: string): Promise<boolean> {
    const notif = this.state.notifications.find(n => n.id === id);
    if (notif) {
      notif.isRead = true;
      this.flush();
      return true;
    }
    return false;
  }

  // --- Audit Logs ---
  public async getAuditLogs(limit: number = 50): Promise<AuditLog[]> {
    return [...this.state.auditLogs]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  public async saveAuditLog(log: AuditLog): Promise<AuditLog> {
    this.state.auditLogs.unshift(log);
    this.flush();
    return log;
  }

  // --- Data Sources ---
  public async getDataSources(): Promise<DataSource[]> {
    return [...this.state.dataSources];
  }

  public async updateDataSource(id: string, updates: Partial<DataSource>): Promise<DataSource | null> {
    const idx = this.state.dataSources.findIndex(s => s.id === id);
    if (idx < 0) return null;
    this.state.dataSources[idx] = { ...this.state.dataSources[idx], ...updates };
    this.flush();
    return this.state.dataSources[idx];
  }

  // --- Metrics ---
  public async getDashboardMetrics(): Promise<DashboardMetrics> {
    const wps = this.state.waterPoints;
    const incs = this.state.incidents;
    const rsts = this.state.restorationProofs;

    const operational = wps.filter(w => w.status === 'OPERATIONAL').length;
    const degraded = wps.filter(w => w.status === 'DEGRADED').length;
    const underMaint = wps.filter(w => w.status === 'MAINTENANCE').length;
    const suspected = incs.filter(i => i.status === 'SUSPECTED').length;
    const verified = incs.filter(i => i.status === 'VERIFIED' || i.status === 'ASSIGNED' || i.status === 'REPAIR_IN_PROGRESS').length;
    const pendingRestorations = rsts.filter(r => r.status === 'PENDING_EVIDENCE' || r.status === 'PARTIALLY_CORROBORATED').length;

    const totalReliability = wps.reduce((acc, wp) => acc + (wp.reliabilityScore || 0), 0);
    const avgReliability = wps.length > 0 ? Math.round(totalReliability / wps.length) : 0;

    return {
      totalWaterPoints: wps.length,
      operationalPoints: operational,
      degradedPoints: degraded,
      suspectedFailures: suspected,
      verifiedFailures: verified,
      underMaintenance: underMaint,
      restorationRequestsPending: pendingRestorations,
      recentlyVerifiedCount: wps.filter(w => w.verificationStatus === 'VERIFIED').length,
      averageVerificationTimeMinutes: 38,
      averageRestorationTimeHours: 4.2,
      dataFreshnessSeconds: 12,
      systemReliabilityIndex: avgReliability,
      lastCalculatedAt: new Date().toISOString()
    };
  }

  // --- AI Assistant Conversations & Messages ---
  public async getAssistantConversations(userId: string): Promise<AssistantConversation[]> {
    return (this.state.assistantConversations || [])
      .filter(c => c.userId === userId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public async getAssistantConversationById(id: string): Promise<AssistantConversation | null> {
    return (this.state.assistantConversations || []).find(c => c.id === id) || null;
  }

  public async saveAssistantConversation(conv: AssistantConversation): Promise<AssistantConversation> {
    if (!this.state.assistantConversations) this.state.assistantConversations = [];
    const idx = this.state.assistantConversations.findIndex(c => c.id === conv.id);
    if (idx >= 0) {
      this.state.assistantConversations[idx] = { ...this.state.assistantConversations[idx], ...conv };
    } else {
      this.state.assistantConversations.unshift(conv);
    }
    this.flush();
    return conv;
  }

  public async deleteAssistantConversation(id: string, userId: string): Promise<boolean> {
    if (!this.state.assistantConversations) return false;
    const initialLen = this.state.assistantConversations.length;
    this.state.assistantConversations = this.state.assistantConversations.filter(
      c => !(c.id === id && c.userId === userId)
    );
    if (this.state.assistantConversations.length !== initialLen) {
      // Also delete associated messages
      if (this.state.assistantMessages) {
        this.state.assistantMessages = this.state.assistantMessages.filter(m => m.conversationId !== id);
      }
      this.flush();
      return true;
    }
    return false;
  }

  public async getAssistantMessages(conversationId: string): Promise<AssistantMessage[]> {
    return (this.state.assistantMessages || [])
      .filter(m => m.conversationId === conversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  public async saveAssistantMessage(msg: AssistantMessage): Promise<AssistantMessage> {
    if (!this.state.assistantMessages) this.state.assistantMessages = [];
    this.state.assistantMessages.push(msg);
    // update parent conversation messageCount and updatedAt
    if (this.state.assistantConversations) {
      const conv = this.state.assistantConversations.find(c => c.id === msg.conversationId);
      if (conv) {
        conv.messageCount = (conv.messageCount || 0) + 1;
        conv.updatedAt = new Date().toISOString();
      }
    }
    this.flush();
    return msg;
  }

  public async updateAssistantMessageFeedback(id: string, feedback: 'UP' | 'DOWN'): Promise<boolean> {
    if (!this.state.assistantMessages) return false;
    const msg = this.state.assistantMessages.find(m => m.id === id);
    if (msg) {
      msg.feedback = feedback;
      this.flush();
      return true;
    }
    return false;
  }

  // --- Translation Cache ---
  public async getTranslationCache(hashKey: string): Promise<TranslationCacheItem | null> {
    if (!this.state.translationCache) return null;
    return this.state.translationCache.find(t => t.hashKey === hashKey) || null;
  }

  public async saveTranslationCache(item: TranslationCacheItem): Promise<TranslationCacheItem> {
    if (!this.state.translationCache) this.state.translationCache = [];
    const idx = this.state.translationCache.findIndex(t => t.hashKey === item.hashKey);
    if (idx >= 0) {
      this.state.translationCache[idx] = item;
    } else {
      this.state.translationCache.push(item);
    }
    this.flush();
    return item;
  }
}
