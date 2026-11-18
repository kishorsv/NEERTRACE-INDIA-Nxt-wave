import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Wrench,
  Clock,
  ShieldCheck,
  TrendingUp,
  MapPin,
  RefreshCw,
  ExternalLink,
  Radio,
  Server,
  Sparkles,
  ArrowRight,
  Filter,
  Check,
  ChevronRight
} from 'lucide-react';
import { api } from '../api/client';
import { DashboardMetrics, Incident, WaterPoint, VerificationRecord } from '@neertrace/shared';
import { StatusPill } from '../components/StatusPill';
import { ScoreBadge } from '../components/ScoreBadge';
import { useLanguage } from '../context/LanguageContext';
import { TranslateContentButton } from '../components/TranslateContentButton';
import { useAuth } from '../context/AuthContext';
import {
  StaggerContainer,
  StaggerItem,
  AnimatedCounter,
  HoverDepthCard,
  SkeletonCard
} from '../components/motion/MotionPrimitives';

export const DashboardPage: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [waterPoints, setWaterPoints] = useState<WaterPoint[]>([]);
  const [verifications, setVerifications] = useState<VerificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');

  const loadData = async () => {
    try {
      const [mRes, incRes, wpRes, verRes] = await Promise.all([
        api.analytics.getOverview(),
        api.incidents.getAll(),
        api.waterPoints.getAll(),
        api.verifications.getByWaterPoint()
      ]);
      setMetrics(mRes.data);
      setIncidents(incRes.data);
      setWaterPoints(wpRes.data);
      setVerifications(verRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000); // 10s auto refresh
    return () => clearInterval(interval);
  }, []);

  const filteredIncidents = incidents.filter(inc => {
    if (inc.status === 'RESOLVED') return false;
    if (filterSeverity === 'ALL') return true;
    return inc.severity === filterSeverity;
  });

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* =========================================================================
            COMMAND CENTER TOP BAR: IDENTITY & LIVE STATUS
            ========================================================================= */}
        <div className="p-6 rounded-3xl bg-gradient-to-r from-navy-900 via-[#0B2538] to-navy-950 border border-cyan-500/25 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-water-grid opacity-20 pointer-events-none" />
          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono text-[10px] font-bold uppercase tracking-wider">
                Command Center • Mysuru Grid
              </span>
              <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Live Telemetry
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Civic Infrastructure Intelligence Hub
            </h1>
            <p className="text-xs text-slate-300 max-w-xl">
              Real-time multi-signal sensor telemetry, community reports, and restoration tracking across Wards 1 to 15.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3">
            <Link
              to="/report"
              className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Report Outage</span>
            </Link>

            <Link
              to="/map"
              className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-navy-950 font-bold text-xs transition flex items-center gap-1.5 shadow-md shadow-cyan-600/20"
            >
              <MapPin className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Open Map</span>
            </Link>

            <button
              onClick={loadData}
              className="p-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-300 hover:text-white border border-navy-700 transition"
              title="Refresh Telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>


        {/* =========================================================================
            KPI TELEMETRY ROW (6 CARDS WITH VISUAL PROGRESS METRICS)
            ========================================================================= */}
        {loading && !metrics ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[0, 1, 2, 3, 4, 5].map(i => (
              <SkeletonCard key={i} lines={2} />
            ))}
          </div>
        ) : (
          <StaggerContainer className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {/* Card 1: Total Points */}
            <StaggerItem>
              <HoverDepthCard className="p-4 rounded-2xl glass-card space-y-2 h-full">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Total Units</span>
                  <Droplets className="w-4 h-4 text-[#00D6C9]" />
                </div>
                <div className="text-3xl font-black font-mono text-white">
                  <AnimatedCounter value={metrics?.totalWaterPoints || waterPoints.length} />
                </div>
                <div className="text-[10px] text-slate-400">15 Pilot Wards</div>
              </HoverDepthCard>
            </StaggerItem>

            {/* Card 2: Operational */}
            <StaggerItem>
              <HoverDepthCard className="p-4 rounded-2xl glass-card hover:border-emerald-500/40 space-y-2 h-full">
                <div className="flex items-center justify-between text-emerald-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Operational</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-3xl font-black font-mono text-emerald-400">
                  <AnimatedCounter value={metrics?.operationalPoints || 0} />
                </div>
                <div className="text-[10px] text-slate-400">Normal Flow Verified</div>
              </HoverDepthCard>
            </StaggerItem>

            {/* Card 3: Degraded */}
            <StaggerItem>
              <HoverDepthCard className="p-4 rounded-2xl glass-card hover:border-amber-500/40 space-y-2 h-full">
                <div className="flex items-center justify-between text-amber-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Degraded</span>
                  <Activity className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-3xl font-black font-mono text-amber-400">
                  <AnimatedCounter value={metrics?.degradedPoints || 0} />
                </div>
                <div className="text-[10px] text-slate-400">Low Flow / Pressure</div>
              </HoverDepthCard>
            </StaggerItem>

            {/* Card 4: Suspected Failures */}
            <StaggerItem>
              <HoverDepthCard className="p-4 rounded-2xl glass-card hover:border-rose-500/40 space-y-2 h-full">
                <div className="flex items-center justify-between text-rose-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Suspected</span>
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                </div>
                <div className="text-3xl font-black font-mono text-rose-400">
                  <AnimatedCounter value={metrics?.suspectedFailures || 0} />
                </div>
                <div className="text-[10px] text-slate-400">Pending Corroboration</div>
              </HoverDepthCard>
            </StaggerItem>

            {/* Card 5: In Repair */}
            <StaggerItem>
              <HoverDepthCard className="p-4 rounded-2xl glass-card hover:border-sky-500/40 space-y-2 h-full">
                <div className="flex items-center justify-between text-sky-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider">In Repair</span>
                  <Wrench className="w-4 h-4 text-sky-400" />
                </div>
                <div className="text-3xl font-black font-mono text-sky-400">
                  <AnimatedCounter value={metrics?.underMaintenance || 0} />
                </div>
                <div className="text-[10px] text-slate-400">Technician Active</div>
              </HoverDepthCard>
            </StaggerItem>

            {/* Card 6: Restoration Verification */}
            <StaggerItem>
              <HoverDepthCard className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950/70 to-[#071A2B] border border-indigo-500/35 space-y-2 h-full shadow-lg">
                <div className="flex items-center justify-between text-indigo-300">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Restoration</span>
                  <ShieldCheck className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="text-3xl font-black font-mono text-indigo-300">
                  <AnimatedCounter value={metrics?.restorationRequestsPending || 0} />
                </div>
                <div className="text-[10px] text-slate-400">Awaiting Flow Proof</div>
              </HoverDepthCard>
            </StaggerItem>
          </StaggerContainer>
        )}


        {/* =========================================================================
            MAIN WORKSPACE: INCIDENTS (8 COLS) + AI & VERIFICATION (4 COLS)
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: ACTIVE INCIDENTS QUEUE & RELIABILITY CATALOG */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Active Incidents Queue */}
            <div className="p-6 rounded-3xl bg-navy-900/90 border border-navy-800 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-navy-800">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    <AlertTriangle className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-white">Active Infrastructure Incidents</h2>
                    <p className="text-xs text-slate-400">Multi-signal corroboration queue across Mysuru wards</p>
                  </div>
                </div>

                {/* Severity Filter Tabs */}
                <div className="flex items-center gap-1 bg-navy-950 p-1 rounded-xl border border-navy-800 text-xs">
                  {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM'].map(s => (
                    <button
                      key={s}
                      onClick={() => setFilterSeverity(s)}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                        filterSeverity === s ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {filteredIncidents.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400 space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p>No active incidents matching the selected filter. Grid operational.</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredIncidents.map(inc => (
                    <div
                      key={inc.id}
                      className="p-4 rounded-2xl bg-navy-950/70 border border-navy-800 hover:border-cyan-500/30 transition space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <StatusPill status={inc.status} />
                            <span className="text-[10px] font-mono text-slate-400">#{inc.id}</span>
                          </div>
                          <h3 className="text-sm font-bold text-white mt-1">{inc.title}</h3>
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-cyan-400" />
                            <span>{inc.waterPointName} • Ward {inc.waterPointLocation.wardNumber || 'General'}</span>
                          </p>
                        </div>

                        <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase ${
                          inc.severity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                          inc.severity === 'HIGH' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                          'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}>
                          {inc.severity}
                        </span>
                      </div>

                      {inc.summary && (
                        <div className="p-3 rounded-xl bg-navy-900/90 border border-navy-800 text-xs text-slate-300 leading-relaxed space-y-1">
                          <p>{inc.summary}</p>
                          <TranslateContentButton originalText={inc.summary} />
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-navy-900">
                        <span>Report count: {inc.reportCount} independent citizen(s)</span>
                        <span>Updated: {new Date(inc.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Monitored Water Points Grid Table */}
            <div className="p-6 rounded-3xl bg-navy-900/90 border border-navy-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-navy-800">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                    <Droplets className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-white">Monitored Water Points Catalog</h2>
                    <p className="text-xs text-slate-400">Live operational status and NRIE reliability scores</p>
                  </div>
                </div>

                <Link
                  to="/water-points"
                  className="text-xs text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1"
                >
                  <span>Full Directory</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-2.5">
                {waterPoints.slice(0, 6).map(wp => (
                  <Link
                    key={wp.id}
                    to={`/water-points/${wp.id}`}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-navy-950/70 hover:bg-navy-800/80 border border-navy-800 hover:border-cyan-500/40 transition group"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-cyan-400 font-bold">{wp.uniqueCode}</span>
                        <span className="text-[10px] text-slate-400">• Ward {wp.location.wardNumber}</span>
                      </div>
                      <div className="text-xs font-bold text-white truncate group-hover:text-cyan-300 transition mt-0.5">
                        {wp.name}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <StatusPill status={wp.status} size="sm" />
                      <ScoreBadge score={wp.reliabilityScore} confidenceLevel={wp.confidenceLevel} size="sm" />
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>

          </div>


          {/* RIGHT COLUMN: AI ASSISTANT CARD & FIELD VERIFICATION INSPECTIONS */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* NEERTRACE AI Hub Card */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-navy-900 via-[#0B2538] to-cyan-950/60 border border-cyan-500/30 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center font-bold">
                    ✨
                  </div>
                  <h3 className="font-bold text-white text-sm">NEERTRACE AI Assistant</h3>
                </div>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 font-mono">
                  Grounded
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Ask questions about Mysuru registered water points, score breakdowns, or report tracking in your preferred Indian language.
              </p>

              <div className="space-y-2 pt-1 text-xs">
                <button
                  onClick={() => window.location.href = '/assistant'}
                  className="w-full text-left p-2.5 rounded-xl bg-navy-950/80 hover:bg-navy-900 border border-navy-800 text-slate-300 hover:text-white transition flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate">"Is water available in Ward 7?"</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                </button>
                <button
                  onClick={() => window.location.href = '/assistant'}
                  className="w-full text-left p-2.5 rounded-xl bg-navy-950/80 hover:bg-navy-900 border border-navy-800 text-slate-300 hover:text-white transition flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate">"ಚಾಮುಂಡಿಪುರಂ ನೀರಿನ ಕೇಂದ್ರದ ಸ್ಥಿತಿ ಏನು?"</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                </button>
              </div>

              <Link
                to="/assistant"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-md shadow-cyan-600/25 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-cyan-200" />
                <span>Launch Full-Screen Assistant</span>
              </Link>
            </div>

            {/* Recent Field Inspections */}
            <div className="p-6 rounded-3xl bg-navy-900/90 border border-navy-800 shadow-xl space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-navy-800">
                <span className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-bold text-white text-sm">Recent Ground Inspections</h3>
                  <p className="text-[11px] text-slate-400">Physical verification logs by authorized technicians</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {verifications.slice(0, 4).map(ver => (
                  <div
                    key={ver.id}
                    className="p-3.5 rounded-2xl bg-navy-950/70 border border-navy-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{ver.verifierName}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(ver.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-slate-300 text-[11px]">{ver.notes}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-navy-900">
                      <span className="text-emerald-400">Flow: {ver.isWaterFlowing ? 'Confirmed' : 'None'}</span>
                      <span className="font-mono text-cyan-400">Method: {ver.method.replace(/_/g, ' ')}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
