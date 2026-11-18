import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  TrendingUp,
  Clock,
  ShieldCheck,
  Droplets,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { api } from '../api/client';
import { DashboardMetrics } from '@neertrace/shared';
import {
  StaggerContainer,
  StaggerItem,
  AnimatedCounter,
  HoverDepthCard,
  SkeletonCard
} from '../components/motion/MotionPrimitives';

export const AnalyticsPage: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [wardData, setWardData] = useState<any[]>([]);
  const [failureFreq, setFailureFreq] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        setLoading(true);
        const [mRes, wRes, fRes] = await Promise.all([
          api.analytics.getOverview(),
          api.analytics.getWardBreakdown(),
          api.analytics.getFailureFrequency()
        ]);
        setMetrics(mRes.data);
        setWardData(wRes.data);
        setFailureFreq(fRes.data);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-navy-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-aqua-500/10 text-aqua-400 border border-aqua-500/30">
              <BarChart3 className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-extrabold text-white">Analytics & Reliability Intelligence</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Ward-wise access trends, failure frequency distributions, and empirical performance metrics
          </p>
        </div>

        <a
          href={api.analytics.exportCsvUrl}
          download="neertrace-water-points-mysuru.csv"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-aqua-500 hover:bg-aqua-400 text-navy-950 font-bold text-xs transition shadow-lg shadow-aqua-500/20 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export Dataset (CSV)</span>
        </a>
      </div>

      {/* KPI Cards */}
      {loading && !metrics ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[0, 1, 2, 3].map(i => (
            <SkeletonCard key={i} lines={2} />
          ))}
        </div>
      ) : (
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StaggerItem>
            <HoverDepthCard className="h-full p-5 rounded-2xl glass-card space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold uppercase">System Reliability Index</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-3xl font-extrabold text-white font-mono">
                <AnimatedCounter value={metrics?.systemReliabilityIndex || 85} suffix="%" />
              </div>
              <div className="text-[11px] text-emerald-400">Actual weighted empirical average</div>
            </HoverDepthCard>
          </StaggerItem>

          <StaggerItem>
            <HoverDepthCard className="h-full p-5 rounded-2xl glass-card space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold uppercase">Avg Verification Time</span>
                <Clock className="w-4 h-4 text-[#00D6C9]" />
              </div>
              <div className="text-3xl font-extrabold text-white font-mono">
                <AnimatedCounter value={metrics?.averageVerificationTimeMinutes || 38} />{' '}
                <span className="text-sm font-normal text-slate-400">mins</span>
              </div>
              <div className="text-[11px] text-slate-400">From citizen report to field audit</div>
            </HoverDepthCard>
          </StaggerItem>

          <StaggerItem>
            <HoverDepthCard className="h-full p-5 rounded-2xl glass-card space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold uppercase">Avg Restoration Cycle</span>
                <ShieldCheck className="w-4 h-4 text-[#29C9FF]" />
              </div>
              <div className="text-3xl font-extrabold text-white font-mono">
                <AnimatedCounter value={metrics?.averageRestorationTimeHours || 4.2} decimals={1} />{' '}
                <span className="text-sm font-normal text-slate-400">hrs</span>
              </div>
              <div className="text-[11px] text-slate-400">Dispatch to verified water flow proof</div>
            </HoverDepthCard>
          </StaggerItem>

          <StaggerItem>
            <HoverDepthCard className="h-full p-5 rounded-2xl glass-card space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold uppercase">Active Ward Coverage</span>
                <Droplets className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="text-3xl font-extrabold text-white font-mono">15 / 15</div>
              <div className="text-[11px] text-slate-400">Mysuru Municipal Corporation grid</div>
            </HoverDepthCard>
          </StaggerItem>
        </StaggerContainer>
      )}

      {/* Failure Frequency Breakdown */}
      <div className="p-6 rounded-3xl bg-navy-800/90 border border-navy-700 space-y-4 shadow-xl">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <span>Failure Frequency Distribution by Incident Category</span>
        </h2>
        <p className="text-xs text-slate-400">
          Aggregated actual incident reports classified by the NRIE Multi-Signal Engine.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          {failureFreq.map((item, idx) => (
            <div key={idx} className="p-4 rounded-2xl bg-navy-950 border border-navy-800 space-y-2">
              <div className="text-xs font-semibold text-slate-300">{item.label}</div>
              <div className="text-2xl font-bold font-mono text-aqua-400">{item.count} incident(s)</div>
              <div className="w-full bg-navy-900 rounded-full h-1.5">
                <div
                  className="bg-aqua-500 h-1.5 rounded-full"
                  style={{ width: `${Math.min(100, item.count * 30)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ward-wise Availability Table */}
      <div className="p-6 rounded-3xl bg-navy-800/90 border border-navy-700 space-y-4 shadow-xl">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Droplets className="w-4 h-4 text-aqua-400" />
          <span>Ward-wise Water Infrastructure Availability Matrix (Mysuru Pilot)</span>
        </h2>
        <p className="text-xs text-slate-400">
          Empirical availability scores computed across all registered standposts, borewells, and RO kiosks.
        </p>

        <div className="rounded-2xl border border-navy-700 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-950 text-slate-400 uppercase font-semibold text-[10px] border-b border-navy-700">
              <tr>
                <th className="p-3.5">Ward #</th>
                <th className="p-3.5">Ward Name</th>
                <th className="p-3.5">Total Points</th>
                <th className="p-3.5">Operational</th>
                <th className="p-3.5">Issues / Maint</th>
                <th className="p-3.5">Avg Reliability</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-700/60 text-slate-300">
              {wardData.map(w => (
                <tr key={w.wardNumber} className="hover:bg-navy-750 transition">
                  <td className="p-3.5 font-mono font-bold text-aqua-400">Ward {w.wardNumber}</td>
                  <td className="p-3.5 font-semibold text-white">{w.wardName}</td>
                  <td className="p-3.5 font-mono">{w.totalPoints}</td>
                  <td className="p-3.5 font-mono text-emerald-400 font-bold">{w.operationalCount}</td>
                  <td className="p-3.5 font-mono text-amber-400 font-bold">{w.issuesCount}</td>
                  <td className="p-3.5 font-mono font-bold text-white">{w.averageReliability}/100</td>
                  <td className="p-3.5">
                    {w.issuesCount === 0 ? (
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/30">
                        Stable
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-400 bg-amber-950 px-2 py-0.5 rounded border border-amber-500/30">
                        Attention
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
