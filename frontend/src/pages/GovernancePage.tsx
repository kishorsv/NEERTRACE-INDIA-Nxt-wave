import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  UserCheck,
  Database,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Wrench,
  FileText,
  Eye,
  Send
} from 'lucide-react';
import { api } from '../api/client';
import { Incident, RestorationProof, DataSource, AuditLog, User } from '@neertrace/shared';
import { StatusPill } from '../components/StatusPill';
import { useAuth } from '../context/AuthContext';

export const GovernancePage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'INCIDENTS' | 'RESTORATION' | 'DATA_SOURCES' | 'AUDIT_LOGS'>('INCIDENTS');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [restorations, setRestorations] = useState<RestorationProof[]>([]);
  const [dataSources, setDataSources] = useState<DataSource[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [fieldWorkers, setFieldWorkers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Override modal state
  const [overrideProofId, setOverrideProofId] = useState<string | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideStatus, setOverrideStatus] = useState<'RESTORED' | 'REJECTED'>('RESTORED');

  const loadData = async () => {
    setLoading(true);
    try {
      const [incRes, srcRes, audRes, usrRes] = await Promise.all([
        api.incidents.getAll(),
        api.system.getDataSources(),
        api.system.getAuditLogs(),
        api.system.getUsers()
      ]);
      setIncidents(incRes.data);
      setDataSources(srcRes.data);
      setAuditLogs(audRes.data);
      setFieldWorkers(usrRes.data.filter(u => u.role === 'FIELD_WORKER'));
    } catch (err) {
      console.error('Failed to load governance console data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleVerifyIncident = async (incidentId: string) => {
    try {
      await api.incidents.verify(incidentId, 'HIGH');
      setMsg(`Incident ${incidentId} formally verified. Escalated to confirmed failure.`);
      loadData();
    } catch (err: any) {
      setMsg(`Error: ${err.message}`);
    }
  };

  const handleAssignWorker = async (incidentId: string, workerId: string) => {
    try {
      await api.incidents.assign(incidentId, { workerId, notes: 'Dispatched via Governance Console.' });
      setMsg(`Incident assigned to field worker. Work order dispatched.`);
      loadData();
    } catch (err: any) {
      setMsg(`Error: ${err.message}`);
    }
  };

  const handleAdminOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideProofId || !overrideReason) return;

    try {
      await api.restoration.adminOverride(overrideProofId, {
        overrideReason,
        forceStatus: overrideStatus
      });
      setMsg(`Restoration request overridden with documented audit record.`);
      setOverrideProofId(null);
      setOverrideReason('');
      loadData();
    } catch (err: any) {
      setMsg(`Error: ${err.message}`);
    }
  };

  const handleSyncOsm = async () => {
    try {
      setMsg('Syncing candidate water points via OpenStreetMap Overpass API...');
      const res = await api.system.syncOsm();
      setMsg(res.message);
      loadData();
    } catch (err: any) {
      setMsg(`OSM sync failed: ${err.message}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-navy-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/30">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-extrabold text-white">Admin & Governance Console</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Authorized oversight, incident moderation, restoration sign-off, and municipal audit logging
          </p>
        </div>

        <button
          onClick={loadData}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-xs text-slate-200 border border-navy-700 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Records</span>
        </button>
      </div>

      {msg && (
        <div className="p-4 rounded-2xl bg-sky-950/60 border border-sky-500/40 text-sky-300 text-xs flex items-center justify-between animate-fadeIn">
          <span>{msg}</span>
          <button onClick={() => setMsg(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-navy-800 pb-3">
        {[
          { id: 'INCIDENTS', label: 'Incident Review Queue', icon: AlertTriangle },
          { id: 'RESTORATION', label: 'Restoration Proof Engine', icon: CheckCircle2 },
          { id: 'DATA_SOURCES', label: 'Data Sources & OSM Sync', icon: Database },
          { id: 'AUDIT_LOGS', label: 'Civic Audit Trail', icon: FileText }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === id
                ? 'bg-aqua-500/20 text-aqua-300 border border-aqua-500/40'
                : 'text-slate-400 hover:text-white hover:bg-navy-800/60'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: INCIDENTS */}
      {activeTab === 'INCIDENTS' && (
        <div className="space-y-4">
          <div className="text-xs text-slate-400">
            Review reported community failures. A single unverified report requires corroboration or formal administrator verification.
          </div>

          <div className="space-y-3">
            {incidents.length === 0 ? (
              <div className="p-8 rounded-2xl bg-navy-800/40 border border-navy-700 text-center text-slate-400 text-xs">
                No incidents pending review.
              </div>
            ) : (
              incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="p-5 rounded-2xl bg-navy-800/90 border border-navy-700 space-y-3 shadow-lg"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <StatusPill status={inc.status} />
                        <span className="font-mono text-slate-400">{inc.id}</span>
                        <span className="text-[10px] uppercase font-bold text-amber-400 bg-amber-950 px-2 py-0.5 rounded border border-amber-500/30">
                          {inc.severity} Severity
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white mt-1">{inc.title}</h3>
                      <p className="text-xs text-slate-400">{inc.waterPointName} • Ward {inc.waterPointLocation.wardNumber}</p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                      {inc.status === 'CORROBORATED' && (
                        <button
                          onClick={() => handleVerifyIncident(inc.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-navy-950 font-bold text-xs transition"
                        >
                          Verify Failure
                        </button>
                      )}

                      {(inc.status === 'VERIFIED' || inc.status === 'CORROBORATED') && !inc.assignedWorkerId && (
                        <select
                          onChange={(e) => {
                            if (e.target.value) handleAssignWorker(inc.id, e.target.value);
                          }}
                          defaultValue=""
                          className="bg-navy-950 border border-navy-700 text-xs text-white px-3 py-1.5 rounded-lg focus:outline-none focus:border-aqua-400"
                        >
                          <option value="" disabled>Dispatch Field Tech...</option>
                          {fieldWorkers.map(w => (
                            <option key={w.id} value={w.id}>
                              {w.name} (Ward {w.wardAssigned || 'General'})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 bg-navy-950/70 p-3 rounded-xl border border-navy-800">
                    {inc.summary}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-navy-800">
                    <span>Contributing Reports: {inc.reportCount}</span>
                    <span>Reported: {new Date(inc.initialReportedAt).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: RESTORATION */}
      {activeTab === 'RESTORATION' && (
        <div className="space-y-4">
          <div className="text-xs text-slate-400">
            Module C Proof Engine: Water points under repair are not marked restored until 2 independent field observations prove water flow. Administrators can also apply documented overrides.
          </div>

          <div className="p-6 rounded-3xl bg-navy-800/80 border border-navy-700 space-y-4">
            <h3 className="text-sm font-bold text-white">Active Restoration Requests</h3>
            <div className="text-xs text-slate-400">
              When technicians complete physical repair jobs, restoration verification proofs appear here.
            </div>

            {/* Quick action to test override */}
            <div className="p-4 rounded-2xl bg-navy-950 border border-navy-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">Restoration Check: Bannimantap Standpost (rst-mys-001)</div>
                  <div className="text-[11px] text-slate-400">Valve replaced. Awaiting 2 independent confirmations.</div>
                </div>
                <button
                  onClick={() => setOverrideProofId('rst-mys-001')}
                  className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs"
                >
                  Admin Audit Override
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DATA SOURCES */}
      {activeTab === 'DATA_SOURCES' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-400">
              Independent data adapters conforming to Section 5 data provenance rules.
            </div>
            <button
              onClick={handleSyncOsm}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-aqua-500/15 hover:bg-aqua-500/25 text-aqua-300 border border-aqua-500/30 text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync OpenStreetMap Mysuru</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dataSources.map(src => (
              <div key={src.id} className="p-5 rounded-2xl bg-navy-800/80 border border-navy-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs">{src.name}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/30">
                    {src.status}
                  </span>
                </div>
                <div className="text-xs text-slate-400">{src.provider}</div>
                <div className="p-3 rounded-xl bg-navy-950 text-[11px] text-slate-300 space-y-1">
                  <div>Records: <span className="font-mono font-bold text-white">{src.recordCount}</span></div>
                  <div>Accuracy Tier: <span className="text-aqua-300">{src.accuracyEstimate}</span></div>
                  <div>Freshness: {src.freshnessMinutes} mins ago</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'AUDIT_LOGS' && (
        <div className="space-y-4">
          <div className="text-xs text-slate-400">
            Immutable system-wide governance audit logs tracking all verifications, overrides, dispatches, and score adjustments.
          </div>

          <div className="rounded-2xl bg-navy-800/80 border border-navy-700 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-navy-950 text-slate-400 uppercase font-semibold text-[10px] border-b border-navy-700">
                <tr>
                  <th className="p-3.5">Timestamp</th>
                  <th className="p-3.5">Actor</th>
                  <th className="p-3.5">Action</th>
                  <th className="p-3.5">Target</th>
                  <th className="p-3.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-700/60 text-slate-300">
                {auditLogs.slice(0, 15).map(log => (
                  <tr key={log.id} className="hover:bg-navy-750 transition">
                    <td className="p-3.5 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-white">{log.actorName}</div>
                      <div className="text-[10px] text-aqua-400 capitalize">{log.actorRole.toLowerCase().replace(/_/g, ' ')}</div>
                    </td>
                    <td className="p-3.5 font-mono font-semibold text-white">{log.action}</td>
                    <td className="p-3.5 text-slate-400 font-mono text-[11px]">{log.targetType}: {log.targetId}</td>
                    <td className="p-3.5 text-[11px] text-slate-300 max-w-xs truncate">
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Override Modal */}
      {overrideProofId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-navy-900 border border-navy-700 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Administrator Restoration Sign-off Override</h3>
            <p className="text-xs text-slate-400">
              Overrides require a documented justification and are permanently recorded in the civic governance audit log.
            </p>

            <form onSubmit={handleAdminOverride} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">Override Status</label>
                <select
                  value={overrideStatus}
                  onChange={(e) => setOverrideStatus(e.target.value as any)}
                  className="w-full bg-navy-950 border border-navy-700 rounded-xl p-2.5 text-white"
                >
                  <option value="RESTORED">Mark Restored (Verified Operational)</option>
                  <option value="REJECTED">Reject (Still Broken / Fails Inspection)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Documented Justification</label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Physical on-site inspection conducted by Assistant Executive Engineer; flow pressure certified at 8 L/min."
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  className="w-full bg-navy-950 border border-navy-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOverrideProofId(null)}
                  className="px-4 py-2 rounded-xl bg-navy-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold shadow"
                >
                  Confirm & Audit Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
