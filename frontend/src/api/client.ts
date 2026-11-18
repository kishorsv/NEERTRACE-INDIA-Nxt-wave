import {
  WaterPoint,
  CitizenReport,
  Incident,
  VerificationRecord,
  MaintenanceJob,
  RestorationProof,
  User,
  DashboardMetrics,
  ReliabilityBreakdown,
  DataSource,
  AuditLog,
  AssistantConversation,
  AssistantMessage,
  SupportedLanguageCode,
  SupportedLanguage
} from '@neertrace/shared';

const API_BASE = '/api/v1';

function getSessionId(): string {
  let sid = localStorage.getItem('neertrace_session_id');
  if (!sid) {
    sid = 'sid_' + Math.random().toString(36).substring(2, 12);
    localStorage.setItem('neertrace_session_id', sid);
  }
  return sid;
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('neertrace_token');
  return {
    'Content-Type': 'application/json',
    'x-session-id': getSessionId(),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options?.headers || {})
    }
  });

  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error?.message || data.error || 'Request failed');
  }
  return data;
}

export const api = {
  // Auth
  auth: {
    login: (credentials: { email: string; password: string }) =>
      request<{ success: boolean; data: { user: User; token: string } }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials)
      }),
    register: (userData: any) =>
      request<{ success: boolean; data: { user: User; token: string } }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData)
      }),
    me: () => request<{ success: boolean; data: User }>('/auth/me'),
    getDemoUsers: () => request<{ success: boolean; data: any[] }>('/auth/demo-users'),
    updatePreferences: (prefs: { preferredLanguage?: string; voiceEnabled?: boolean; voiceRate?: number }) =>
      request<{ success: boolean; data: User }>('/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify(prefs)
      })
  },

  // Water Points
  waterPoints: {
    getAll: (params?: { status?: string; ward?: number; search?: string; limit?: number; page?: number }) => {
      const query = new URLSearchParams();
      if (params?.status) query.set('status', params.status);
      if (params?.ward) query.set('ward', String(params.ward));
      if (params?.search) query.set('search', params.search);
      if (params?.limit) query.set('limit', String(params.limit));
      if (params?.page) query.set('page', String(params.page));
      return request<{ success: boolean; count: number; data: WaterPoint[] }>(
        `/water-points?${query.toString()}`
      );
    },
    getById: (id: string) =>
      request<{ success: boolean; data: WaterPoint }>(`/water-points/${id}`),
    getAlternatives: (id: string) =>
      request<{
        success: boolean;
        currentPoint: string;
        count: number;
        data: Array<{
          waterPoint: WaterPoint;
          distanceMeters: number;
          estimatedWalkingMinutes: number;
        }>;
      }>(`/water-points/${id}/alternatives`),
    getReliability: (id: string) =>
      request<{ success: boolean; data: ReliabilityBreakdown }>(`/water-points/${id}/reliability`),
    create: (data: Partial<WaterPoint>) =>
      request<{ success: boolean; data: WaterPoint }>('/water-points', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    update: (id: string, updates: Partial<WaterPoint>) =>
      request<{ success: boolean; data: WaterPoint }>(`/water-points/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates)
      }),
    delete: (id: string) =>
      request<{ success: boolean; message: string }>(`/water-points/${id}`, {
        method: 'DELETE'
      })
  },

  // Citizen Reports
  reports: {
    getAll: (params?: { waterPointId?: string; status?: string }) => {
      const query = new URLSearchParams();
      if (params?.waterPointId) query.set('waterPointId', params.waterPointId);
      if (params?.status) query.set('status', params.status);
      return request<{ success: boolean; count: number; data: CitizenReport[] }>(
        `/reports?${query.toString()}`
      );
    },
    submit: (reportData: {
      waterPointId: string;
      category: string;
      description: string;
      latitude: number;
      longitude: number;
      photoUrl?: string;
    }) =>
      request<{
        success: boolean;
        message: string;
        data: { report: CitizenReport; incident: Incident };
      }>('/reports', {
        method: 'POST',
        body: JSON.stringify(reportData)
      })
  },

  // Incidents
  incidents: {
    getAll: (params?: { status?: string; waterPointId?: string }) => {
      const query = new URLSearchParams();
      if (params?.status) query.set('status', params.status);
      if (params?.waterPointId) query.set('waterPointId', params.waterPointId);
      return request<{ success: boolean; count: number; data: Incident[] }>(
        `/incidents?${query.toString()}`
      );
    },
    getById: (id: string) =>
      request<{ success: boolean; data: Incident & { reports: CitizenReport[] } }>(
        `/incidents/${id}`
      ),
    verify: (id: string, severity?: string) =>
      request<{ success: boolean; data: Incident }>(`/incidents/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ severity })
      }),
    assign: (id: string, data: { workerId: string; notes?: string; priority?: string }) =>
      request<{ success: boolean; data: { incident: Incident; maintenanceJob: MaintenanceJob } }>(
        `/incidents/${id}/assign`,
        {
          method: 'POST',
          body: JSON.stringify(data)
        }
      )
  },

  // Verifications
  verifications: {
    getByWaterPoint: (waterPointId?: string) =>
      request<{ success: boolean; count: number; data: VerificationRecord[] }>(
        `/verifications?${waterPointId ? `waterPointId=${waterPointId}` : ''}`
      ),
    submit: (data: Partial<VerificationRecord>) =>
      request<{ success: boolean; data: VerificationRecord }>('/verifications', {
        method: 'POST',
        body: JSON.stringify(data)
      })
  },

  // Maintenance
  maintenance: {
    getAll: (params?: { workerId?: string; status?: string }) => {
      const query = new URLSearchParams();
      if (params?.workerId) query.set('workerId', params.workerId);
      if (params?.status) query.set('status', params.status);
      return request<{ success: boolean; count: number; data: MaintenanceJob[] }>(
        `/maintenance?${query.toString()}`
      );
    },
    getById: (id: string) =>
      request<{ success: boolean; data: MaintenanceJob }>(`/maintenance/${id}`),
    updateProgress: (
      id: string,
      data: {
        status: string;
        notes?: string;
        beforePhotoUrl?: string;
        afterPhotoUrl?: string;
        partsReplaced?: string[];
      }
    ) =>
      request<{
        success: boolean;
        message: string;
        data: { job: MaintenanceJob; restorationProof: RestorationProof | null };
      }>(`/maintenance/${id}/progress`, {
        method: 'PATCH',
        body: JSON.stringify(data)
      })
  },

  // Restoration Proof
  restoration: {
    getByIncident: (incidentId: string) =>
      request<{ success: boolean; data: RestorationProof }>(`/restoration/incident/${incidentId}`),
    getById: (id: string) =>
      request<{
        success: boolean;
        data: RestorationProof & { waterPoint: WaterPoint; incident: Incident };
      }>(`/restoration/${id}`),
    submitObservation: (
      id: string,
      data: {
        isWaterFlowing: boolean;
        pressureSufficient?: boolean;
        photoUrl?: string;
        latitude: number;
        longitude: number;
        notes?: string;
      }
    ) =>
      request<{
        success: boolean;
        isResolved: boolean;
        message: string;
        data: RestorationProof;
      }>(`/restoration/${id}/observe`, {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    adminOverride: (id: string, data: { overrideReason: string; forceStatus: 'RESTORED' | 'REJECTED' }) =>
      request<{ success: boolean; message: string; data: RestorationProof }>(
        `/restoration/${id}/override`,
        {
          method: 'POST',
          body: JSON.stringify(data)
        }
      )
  },

  // Analytics
  analytics: {
    getOverview: () => request<{ success: boolean; data: DashboardMetrics }>('/analytics/overview'),
    getWardBreakdown: () => request<{ success: boolean; count: number; data: any[] }>('/analytics/ward-breakdown'),
    getFailureFrequency: () => request<{ success: boolean; data: any[] }>('/analytics/failure-frequency'),
    exportCsvUrl: `${API_BASE}/analytics/export/csv`
  },

  // AI
  ai: {
    analyzeIncident: (incidentId: string) =>
      request<{
        success: boolean;
        data: {
          summary: string;
          anomalyAnalysis: string;
          conflictingEvidence: string | null;
          recommendedAction: string;
          suggestedSeverity: string;
          provider: string;
        };
      }>('/ai/analyze-incident', {
        method: 'POST',
        body: JSON.stringify({ incidentId })
      }),
    explainScore: (waterPointId: string) =>
      request<{
        success: boolean;
        data: {
          score: number;
          confidenceLevel: string;
          explanation: string;
          breakdown: ReliabilityBreakdown;
        };
      }>('/ai/explain-score', {
        method: 'POST',
        body: JSON.stringify({ waterPointId })
      })
  },

  // System
  system: {
    getHealth: () => request<{ status: string; service: string; pilot: string }>('/health'),
    getDataSources: () => request<{ success: boolean; count: number; data: DataSource[] }>('/system/data-sources'),
    syncOsm: () => request<{ success: boolean; message: string; data: any[] }>('/system/sync-osm', { method: 'POST' }),
    getAuditLogs: () => request<{ success: boolean; count: number; data: AuditLog[] }>('/system/audit-logs'),
    getUsers: () => request<{ success: boolean; count: number; data: User[] }>('/system/users')
  },

  // AI Assistant
  assistant: {
    getConversations: () =>
      request<{ success: boolean; data: AssistantConversation[] }>('/assistant/conversations'),
    createConversation: (title?: string, language?: string) =>
      request<{ success: boolean; data: AssistantConversation }>('/assistant/conversations', {
        method: 'POST',
        body: JSON.stringify({ title, language })
      }),
    getConversation: (id: string) =>
      request<{ success: boolean; data: { conversation: AssistantConversation; messages: AssistantMessage[] } }>(
        `/assistant/conversations/${id}`
      ),
    deleteConversation: (id: string) =>
      request<{ success: boolean; data: { deleted: boolean } }>(`/assistant/conversations/${id}`, {
        method: 'DELETE'
      }),
    sendMessage: (params: { message: string; conversationId?: string; language?: string }) =>
      request<{
        success: boolean;
        data: {
          conversation: AssistantConversation;
          userMessage: AssistantMessage;
          assistantMessage: AssistantMessage;
        };
      }>('/assistant/chat', {
        method: 'POST',
        body: JSON.stringify(params)
      }),
    sendFeedback: (messageId: string, feedback: 'UP' | 'DOWN') =>
      request<{ success: boolean; data: { updated: boolean } }>(`/assistant/messages/${messageId}/feedback`, {
        method: 'POST',
        body: JSON.stringify({ feedback })
      }),
    getSuggestions: (lang?: string) =>
      request<{ success: boolean; data: string[] }>(`/assistant/suggestions?lang=${lang || 'en'}`)
  },

  // Translation Service
  translate: {
    translateText: (params: { text: string; targetLanguage: SupportedLanguageCode; sourceLanguage?: string; context?: string }) =>
      request<{
        success: boolean;
        data: {
          originalText: string;
          translatedText: string;
          sourceLanguage: string;
          targetLanguage: SupportedLanguageCode;
          provider: string;
        };
      }>('/translate', {
        method: 'POST',
        body: JSON.stringify(params)
      }),
    getLanguages: () =>
      request<{ success: boolean; data: SupportedLanguage[] }>('/translate/languages')
  },

  // File Uploads
  uploads: {
    uploadDirect: async (file: File): Promise<{ fileUrl: string }> => {
      const formData = new FormData();
      formData.append('photo', file);
      const token = localStorage.getItem('neertrace_token');
      const res = await fetch(`${API_BASE}/uploads/direct`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to upload photo');
      }
      return data.data;
    }
  }
};
