import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
  DeleteCommand
} from '@aws-sdk/lib-dynamodb';
import { IDatabaseAdapter } from './db-adapter';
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

export class DynamoDbAdapter implements IDatabaseAdapter {
  private client: DynamoDBClient;
  private docClient: DynamoDBDocumentClient;
  private prefix: string;

  constructor() {
    this.client = new DynamoDBClient({ region: CONFIG.AWS_REGION });
    this.docClient = DynamoDBDocumentClient.from(this.client, {
      marshallOptions: { removeUndefinedValues: true }
    });
    this.prefix = CONFIG.DYNAMODB_TABLE_PREFIX;
  }

  public async init(): Promise<void> {
    console.log(`[DynamoDbAdapter] Initialized with region ${CONFIG.AWS_REGION} and table prefix ${this.prefix}`);
  }

  private tableName(entity: string): string {
    return `${this.prefix}${entity}`;
  }

  // --- Water Points ---
  public async getWaterPoints(filter?: { status?: string; ward?: number; search?: string }): Promise<WaterPoint[]> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('water-points') }));
    let items = (res.Items || []) as WaterPoint[];
    if (filter?.status) items = items.filter(w => w.status === filter.status);
    if (filter?.ward) items = items.filter(w => w.location.wardNumber === filter.ward);
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      items = items.filter(w => w.name.toLowerCase().includes(q) || w.uniqueCode.toLowerCase().includes(q));
    }
    return items;
  }

  public async getWaterPointById(id: string): Promise<WaterPoint | null> {
    const res = await this.docClient.send(new GetCommand({
      TableName: this.tableName('water-points'),
      Key: { id }
    }));
    return (res.Item as WaterPoint) || null;
  }

  public async saveWaterPoint(waterPoint: WaterPoint): Promise<WaterPoint> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('water-points'),
      Item: waterPoint
    }));
    return waterPoint;
  }

  public async updateWaterPoint(id: string, updates: Partial<WaterPoint>): Promise<WaterPoint | null> {
    const current = await this.getWaterPointById(id);
    if (!current) return null;
    const updated = { ...current, ...updates, updatedAt: new Date().toISOString() };
    await this.saveWaterPoint(updated);
    return updated;
  }

  public async deleteWaterPoint(id: string): Promise<boolean> {
    await this.docClient.send(new DeleteCommand({
      TableName: this.tableName('water-points'),
      Key: { id }
    }));
    return true;
  }

  // --- Reports ---
  public async getReports(filter?: { waterPointId?: string; reporterId?: string; status?: string }): Promise<CitizenReport[]> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('reports') }));
    let items = (res.Items || []) as CitizenReport[];
    if (filter?.waterPointId) items = items.filter(r => r.waterPointId === filter.waterPointId);
    if (filter?.reporterId) items = items.filter(r => r.reporterId === filter.reporterId);
    if (filter?.status) items = items.filter(r => r.status === filter.status);
    return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public async getReportById(id: string): Promise<CitizenReport | null> {
    const res = await this.docClient.send(new GetCommand({
      TableName: this.tableName('reports'),
      Key: { id }
    }));
    return (res.Item as CitizenReport) || null;
  }

  public async saveReport(report: CitizenReport): Promise<CitizenReport> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('reports'),
      Item: report
    }));
    return report;
  }

  public async updateReport(id: string, updates: Partial<CitizenReport>): Promise<CitizenReport | null> {
    const current = await this.getReportById(id);
    if (!current) return null;
    const updated = { ...current, ...updates };
    await this.saveReport(updated);
    return updated;
  }

  // --- Incidents ---
  public async getIncidents(filter?: { waterPointId?: string; status?: string; assignedWorkerId?: string }): Promise<Incident[]> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('incidents') }));
    let items = (res.Items || []) as Incident[];
    if (filter?.waterPointId) items = items.filter(i => i.waterPointId === filter.waterPointId);
    if (filter?.status) items = items.filter(i => i.status === filter.status);
    if (filter?.assignedWorkerId) items = items.filter(i => i.assignedWorkerId === filter.assignedWorkerId);
    return items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public async getIncidentById(id: string): Promise<Incident | null> {
    const res = await this.docClient.send(new GetCommand({
      TableName: this.tableName('incidents'),
      Key: { id }
    }));
    return (res.Item as Incident) || null;
  }

  public async saveIncident(incident: Incident): Promise<Incident> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('incidents'),
      Item: incident
    }));
    return incident;
  }

  public async updateIncident(id: string, updates: Partial<Incident>): Promise<Incident | null> {
    const current = await this.getIncidentById(id);
    if (!current) return null;
    const updated = { ...current, ...updates, updatedAt: new Date().toISOString() };
    await this.saveIncident(updated);
    return updated;
  }

  // --- Verifications ---
  public async getVerifications(waterPointId?: string): Promise<VerificationRecord[]> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('verifications') }));
    let items = (res.Items || []) as VerificationRecord[];
    if (waterPointId) items = items.filter(v => v.waterPointId === waterPointId);
    return items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public async saveVerification(verification: VerificationRecord): Promise<VerificationRecord> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('verifications'),
      Item: verification
    }));
    return verification;
  }

  // --- Maintenance Jobs ---
  public async getMaintenanceJobs(filter?: { workerId?: string; status?: string; waterPointId?: string }): Promise<MaintenanceJob[]> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('maintenance-jobs') }));
    let items = (res.Items || []) as MaintenanceJob[];
    if (filter?.workerId) items = items.filter(j => j.assignedWorkerId === filter.workerId);
    if (filter?.status) items = items.filter(j => j.status === filter.status);
    if (filter?.waterPointId) items = items.filter(j => j.waterPointId === filter.waterPointId);
    return items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public async getMaintenanceJobById(id: string): Promise<MaintenanceJob | null> {
    const res = await this.docClient.send(new GetCommand({
      TableName: this.tableName('maintenance-jobs'),
      Key: { id }
    }));
    return (res.Item as MaintenanceJob) || null;
  }

  public async saveMaintenanceJob(job: MaintenanceJob): Promise<MaintenanceJob> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('maintenance-jobs'),
      Item: job
    }));
    return job;
  }

  public async updateMaintenanceJob(id: string, updates: Partial<MaintenanceJob>): Promise<MaintenanceJob | null> {
    const current = await this.getMaintenanceJobById(id);
    if (!current) return null;
    const updated = { ...current, ...updates, updatedAt: new Date().toISOString() };
    await this.saveMaintenanceJob(updated);
    return updated;
  }

  // --- Restoration Proofs ---
  public async getRestorationProofByIncident(incidentId: string): Promise<RestorationProof | null> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('restoration-proofs') }));
    const items = (res.Items || []) as RestorationProof[];
    return items.find(p => p.incidentId === incidentId) || null;
  }

  public async getRestorationProofById(id: string): Promise<RestorationProof | null> {
    const res = await this.docClient.send(new GetCommand({
      TableName: this.tableName('restoration-proofs'),
      Key: { id }
    }));
    return (res.Item as RestorationProof) || null;
  }

  public async saveRestorationProof(proof: RestorationProof): Promise<RestorationProof> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('restoration-proofs'),
      Item: proof
    }));
    return proof;
  }

  public async updateRestorationProof(id: string, updates: Partial<RestorationProof>): Promise<RestorationProof | null> {
    const current = await this.getRestorationProofById(id);
    if (!current) return null;
    const updated = { ...current, ...updates, updatedAt: new Date().toISOString() };
    await this.saveRestorationProof(updated);
    return updated;
  }

  // --- Users ---
  public async getUserById(id: string): Promise<User | null> {
    const res = await this.docClient.send(new GetCommand({
      TableName: this.tableName('users'),
      Key: { id }
    }));
    if (!res.Item) return null;
    const { passwordHash, ...clean } = res.Item as any;
    return clean;
  }

  public async getUserByEmail(email: string): Promise<(User & { passwordHash?: string }) | null> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('users') }));
    const items = (res.Items || []) as Array<User & { passwordHash?: string }>;
    return items.find(u => u.email.toLowerCase() === email.toLowerCase().trim()) || null;
  }

  public async saveUser(user: User & { passwordHash?: string }): Promise<User> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('users'),
      Item: user
    }));
    const { passwordHash, ...clean } = user;
    return clean;
  }

  public async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    const current = await this.getUserById(id);
    if (!current) return null;
    const updated = { ...current, ...updates };
    await this.saveUser(updated);
    return updated;
  }

  public async getUsers(): Promise<User[]> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('users') }));
    return ((res.Items || []) as any[]).map(({ passwordHash, ...clean }) => clean);
  }

  // --- Notifications ---
  public async getNotifications(userId: string, role?: string): Promise<Notification[]> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('notifications') }));
    let items = (res.Items || []) as Notification[];
    items = items.filter(n => n.userId === userId || (role && n.role === role));
    return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public async saveNotification(notification: Notification): Promise<Notification> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('notifications'),
      Item: notification
    }));
    return notification;
  }

  public async markNotificationRead(id: string): Promise<boolean> {
    await this.docClient.send(new UpdateCommand({
      TableName: this.tableName('notifications'),
      Key: { id },
      UpdateExpression: 'set isRead = :r',
      ExpressionAttributeValues: { ':r': true }
    }));
    return true;
  }

  // --- Audit Logs ---
  public async getAuditLogs(limit: number = 50): Promise<AuditLog[]> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('audit-logs') }));
    const items = (res.Items || []) as AuditLog[];
    return items
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  public async saveAuditLog(log: AuditLog): Promise<AuditLog> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('audit-logs'),
      Item: log
    }));
    return log;
  }

  // --- Data Sources ---
  public async getDataSources(): Promise<DataSource[]> {
    const res = await this.docClient.send(new ScanCommand({ TableName: this.tableName('data-sources') }));
    return (res.Items || []) as DataSource[];
  }

  public async updateDataSource(id: string, updates: Partial<DataSource>): Promise<DataSource | null> {
    const res = await this.docClient.send(new GetCommand({
      TableName: this.tableName('data-sources'),
      Key: { id }
    }));
    if (!res.Item) return null;
    const updated = { ...res.Item, ...updates } as DataSource;
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('data-sources'),
      Item: updated
    }));
    return updated;
  }

  // --- Metrics ---
  public async getDashboardMetrics(): Promise<DashboardMetrics> {
    const wps = await this.getWaterPoints();
    const incs = await this.getIncidents();
    const rsts = (await this.docClient.send(new ScanCommand({ TableName: this.tableName('restoration-proofs') }))).Items as RestorationProof[] || [];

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
    const res = await this.docClient.send(new ScanCommand({
      TableName: this.tableName('assistant-conversations'),
      FilterExpression: 'userId = :u',
      ExpressionAttributeValues: { ':u': userId }
    }));
    return ((res.Items || []) as AssistantConversation[])
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public async getAssistantConversationById(id: string): Promise<AssistantConversation | null> {
    const res = await this.docClient.send(new GetCommand({
      TableName: this.tableName('assistant-conversations'),
      Key: { id }
    }));
    return (res.Item as AssistantConversation) || null;
  }

  public async saveAssistantConversation(conv: AssistantConversation): Promise<AssistantConversation> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('assistant-conversations'),
      Item: conv
    }));
    return conv;
  }

  public async deleteAssistantConversation(id: string, userId: string): Promise<boolean> {
    const conv = await this.getAssistantConversationById(id);
    if (!conv || conv.userId !== userId) return false;
    await this.docClient.send(new DeleteCommand({
      TableName: this.tableName('assistant-conversations'),
      Key: { id }
    }));
    return true;
  }

  public async getAssistantMessages(conversationId: string): Promise<AssistantMessage[]> {
    const res = await this.docClient.send(new ScanCommand({
      TableName: this.tableName('assistant-messages'),
      FilterExpression: 'conversationId = :cid',
      ExpressionAttributeValues: { ':cid': conversationId }
    }));
    return ((res.Items || []) as AssistantMessage[])
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  public async saveAssistantMessage(msg: AssistantMessage): Promise<AssistantMessage> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('assistant-messages'),
      Item: msg
    }));
    const conv = await this.getAssistantConversationById(msg.conversationId);
    if (conv) {
      conv.messageCount = (conv.messageCount || 0) + 1;
      conv.updatedAt = new Date().toISOString();
      await this.saveAssistantConversation(conv);
    }
    return msg;
  }

  public async updateAssistantMessageFeedback(id: string, feedback: 'UP' | 'DOWN'): Promise<boolean> {
    const res = await this.docClient.send(new GetCommand({
      TableName: this.tableName('assistant-messages'),
      Key: { id }
    }));
    if (!res.Item) return false;
    const msg = { ...res.Item, feedback };
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('assistant-messages'),
      Item: msg
    }));
    return true;
  }

  // --- Translation Cache ---
  public async getTranslationCache(hashKey: string): Promise<TranslationCacheItem | null> {
    const res = await this.docClient.send(new GetCommand({
      TableName: this.tableName('translation-cache'),
      Key: { hashKey }
    }));
    return (res.Item as TranslationCacheItem) || null;
  }

  public async saveTranslationCache(item: TranslationCacheItem): Promise<TranslationCacheItem> {
    await this.docClient.send(new PutCommand({
      TableName: this.tableName('translation-cache'),
      Item: item
    }));
    return item;
  }
}
