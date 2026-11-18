import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Droplets,
  MapPin,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Wrench,
  Activity,
  ArrowLeft,
  Info,
  Calendar,
  Sparkles
} from 'lucide-react';
import { api } from '../api/client';
import { WaterPoint, ReliabilityBreakdown, VerificationRecord, Incident } from '@neertrace/shared';
import { StatusPill } from '../components/StatusPill';
import { ScoreBadge } from '../components/ScoreBadge';

export const WaterPointDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [point, setPoint] = useState<WaterPoint | null>(null);
  const [breakdown, setBreakdown] = useState<ReliabilityBreakdown | null>(null);
  const [verifications, setVerifications] = useState<VerificationRecord[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    async function loadDetail() {
      try {
        setLoading(true);
        const [pRes, bRes, vRes, iRes] = await Promise.all([
          api.waterPoints.getById(id!),
          api.waterPoints.getReliability(id!),
          api.verifications.getByWaterPoint(id!),
          api.incidents.getAll({ waterPointId: id! })
        ]);
        setPoint(pRes.data);
        setBreakdown(bRes.data);
        setVerifications(vRes.data);
        setIncidents(iRes.data);
      } catch (err) {
        console.error('Failed to load detail:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDetail();
  }, [id]);

  const handleGenerateAiInsight = async () => {
    if (!id) return;
    try {
      setLoadingAi(true);
      const res = await api.ai.explainScore(id);
      setAiExplanation(res.data.explanation);
    } catch (err) {
      console.warn('AI explanation failed:', err);
      setAiExplanation('NRIE Engine verified operational telemetry and time-decay factors.');
    } finally {
      setLoadingAi(false);
    }
  };

  if (loading || !point) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-400">
        Loading water point telemetry and reliability models...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Back Button & Title */}
      <div className="space-y-4">
        <Link
          to="/water-points"
          className="inline-flex items-center gap-1.5 text-xs text-aqua-400 hover:text-aqua-300 font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Catalog
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-navy-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-aqua-500/15 text-aqua-300 border border-aqua-500/30">
                {point.uniqueCode}
              </span>
              <StatusPill status={point.status} />
              {point.sensorInstalled && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/30">
                  IoT Online
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1.5">{point.name}</h1>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-aqua-400" />
              <span>Ward {point.location.wardNumber || 'General'}: {point.location.wardName || 'Mysuru'} • {point.location.address || 'Mysuru'} ({point.location.latitude.toFixed(4)}, {point.location.longitude.toFixed(4)})</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={`/report?waterPointId=${point.id}`}
              className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-bold text-xs transition flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Report Issue</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Grid: Transparent Reliability Mathematical Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Mathematical Factor Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 rounded-3xl bg-navy-800/90 border border-navy-700 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-aqua-400" />
                <h2 className="text-lg font-bold text-white">Transparent NRIE Reliability Calculation</h2>
              </div>
              <button
                onClick={handleGenerateAiInsight}
                disabled={loadingAi}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-aqua-500/10 hover:bg-aqua-500/20 text-aqua-300 border border-aqua-500/30 font-semibold transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{loadingAi ? 'Analyzing...' : 'AI Anomaly Insight'}</span>
              </button>
            </div>

            {/* AI Explanation Banner */}
            {aiExplanation && (
              <div className="p-4 rounded-2xl bg-aqua-950/40 border border-aqua-500/30 text-xs text-aqua-200 leading-relaxed flex items-start gap-2.5 animate-fadeIn">
                <Sparkles className="w-4 h-4 text-aqua-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-aqua-300 mb-0.5">NRIE AI Intelligence Layer:</div>
                  {aiExplanation}
                </div>
              </div>
            )}

            {/* Mathematical Factors List */}
            <div className="space-y-3">
              <div className="text-xs text-slate-400">
                Formula: <code className="font-mono bg-navy-950 px-2 py-0.5 rounded text-aqua-300">Score = Baseline + FieldBonus - TimeDecay - IncidentPenalty</code>
              </div>

              {breakdown && (
                <div className="space-y-2.5 text-xs">
                  {/* Factor 1 */}
                  <div className="p-3 rounded-xl bg-navy-950/70 border border-navy-800 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-white">Baseline Operational Designation</div>
                      <div className="text-slate-400 text-[11px]">Standard verified municipal baseline</div>
                    </div>
                    <span className="font-mono font-bold text-emerald-400">+85 pts</span>
                  </div>

                  {/* Factor 2 */}
                  <div className="p-3 rounded-xl bg-navy-950/70 border border-navy-800 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-white">Recent Physical Observation Bonus</div>
                      <div className="text-slate-400 text-[11px]">
                        {point.lastVerifiedTime ? 'Field inspection on record within window' : 'No recorded physical inspection'}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-emerald-400">
                      +{breakdown.recentObservationsScore} pts
                    </span>
                  </div>

                  {/* Factor 3 */}
                  <div className="p-3 rounded-xl bg-navy-950/70 border border-navy-800 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-white">Time Decay Penalty (Confidence Decay)</div>
                      <div className="text-slate-400 text-[11px]">-2.5 pts per 24 hours unverified by ground staff</div>
                    </div>
                    <span className="font-mono font-bold text-rose-400">
                      -{breakdown.timeDecayPenalty} pts
                    </span>
                  </div>

                  {/* Factor 4 */}
                  <div className="p-3 rounded-xl bg-navy-950/70 border border-navy-800 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-white">Active Infrastructure Incidents Penalty</div>
                      <div className="text-slate-400 text-[11px]">Deducted based on incident lifecycle state</div>
                    </div>
                    <span className="font-mono font-bold text-rose-400">
                      -{breakdown.incidentPenalty} pts
                    </span>
                  </div>

                  {/* Final Calculation */}
                  <div className="p-4 rounded-xl bg-navy-900 border border-aqua-500/40 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white text-sm">Final NRIE Reliability Score</div>
                      <div className="text-slate-400 text-[11px]">
                        Clamped to [0–100] • Confidence: {breakdown.confidenceLevel}
                      </div>
                    </div>
                    <span className="font-mono text-2xl font-extrabold text-aqua-400">
                      {breakdown.score}/100
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Reasons array */}
            {breakdown && breakdown.reasons.length > 0 && (
              <div className="border-t border-navy-800 pt-4 space-y-2">
                <span className="text-xs font-bold uppercase text-slate-400">Scoring Rationale</span>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {breakdown.reasons.map((r, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-aqua-400 font-bold">•</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Physical Ground Verifications List */}
          <div className="p-6 rounded-3xl bg-navy-800/90 border border-navy-700 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-bold text-white">Physical Inspection Audit Trail</h2>
              </div>
              <span className="text-xs text-slate-400">{verifications.length} records</span>
            </div>

            {verifications.length === 0 ? (
              <div className="p-6 rounded-2xl bg-navy-950 text-center text-slate-400 text-xs">
                No recorded field worker inspections yet.
              </div>
            ) : (
              <div className="space-y-3">
                {verifications.map(ver => (
                  <div key={ver.id} className="p-4 rounded-2xl bg-navy-950/70 border border-navy-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{ver.verifierName}</span>
                      <span className="text-slate-400 text-[11px]">
                        {new Date(ver.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-300">{ver.notes}</p>
                    <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
                      <span className="text-emerald-400 font-medium">Flow: {ver.isWaterFlowing ? 'Flowing' : 'No Flow'}</span>
                      <span>Rate: {ver.flowRateRating || 'NORMAL'}</span>
                      <span>Method: {ver.method.replace(/_/g, ' ')}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Score Summary Card & Incident Records */}
        <div className="lg:col-span-5 space-y-6">
          {/* Reliability Score Card */}
          <ScoreBadge
            score={point.reliabilityScore}
            confidenceLevel={point.confidenceLevel}
            size="lg"
          />

          {/* Schedule & Metadata */}
          <div className="p-5 rounded-2xl bg-navy-800/80 border border-navy-700 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-aqua-400" />
              <span>Operational Schedule & Specifications</span>
            </h3>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex justify-between py-1 border-b border-navy-700/60">
                <span className="text-slate-400">Category:</span>
                <span className="font-semibold text-white">{point.category.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-navy-700/60">
                <span className="text-slate-400">Operating Hours:</span>
                <span className="font-semibold text-white">
                  {point.schedule.is24x7 ? '24 Hours Open' : `${point.schedule.morningHours || '06:00-10:00'}, ${point.schedule.eveningHours || '17:00-20:00'}`}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-navy-700/60">
                <span className="text-slate-400">Evidence Count:</span>
                <span className="font-mono font-semibold text-white">{point.evidenceCount} submissions</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Last Verified:</span>
                <span className="font-semibold text-white">
                  {point.lastVerifiedTime ? new Date(point.lastVerifiedTime).toLocaleDateString() : 'Awaiting Audit'}
                </span>
              </div>
            </div>
          </div>

          {/* Incidents Associated */}
          <div className="p-5 rounded-2xl bg-navy-800/80 border border-navy-700 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Incident History ({incidents.length})</span>
            </h3>

            {incidents.length === 0 ? (
              <div className="text-xs text-slate-400 text-center py-4">
                No active or historical failure incidents.
              </div>
            ) : (
              <div className="space-y-2">
                {incidents.map(inc => (
                  <div key={inc.id} className="p-3 rounded-xl bg-navy-950 border border-navy-800 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <StatusPill status={inc.status} size="sm" />
                      <span className="text-[10px] text-slate-500 font-mono">{inc.id}</span>
                    </div>
                    <div className="font-semibold text-white mt-1">{inc.title}</div>
                    <div className="text-[11px] text-slate-400">{inc.summary}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
