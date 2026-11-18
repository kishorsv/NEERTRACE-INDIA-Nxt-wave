import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Info } from 'lucide-react';
import { CINEMATIC_EASE } from './motion/MotionPrimitives';

export const ReliabilityScoreInteractive: React.FC = () => {
  const [availability, setAvailability] = useState(90);
  const [activeIncidents, setActiveIncidents] = useState(0);
  const [hoursSinceVerification, setHoursSinceVerification] = useState(6);
  const [maintenanceHistory, setMaintenanceHistory] = useState(85);
  const reduced = useReducedMotion();

  const availabilityScore = (availability / 100) * 35;
  const incidentPenalty = Math.min(40, activeIncidents * 20);
  const timeDecayPenalty =
    hoursSinceVerification > 12 ? Math.min(15, (hoursSinceVerification - 12) * 0.4) : 0;
  const maintenanceScore = (maintenanceHistory / 100) * 25;

  const rawScore = 40 + availabilityScore + maintenanceScore - incidentPenalty - timeDecayPenalty;
  const finalScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  let confidence: 'HIGH' | 'MEDIUM' | 'LOW' = 'HIGH';
  if (hoursSinceVerification > 48 || availability < 30) {
    confidence = 'LOW';
  } else if (hoursSinceVerification > 24 || activeIncidents > 1) {
    confidence = 'MEDIUM';
  }

  const strokeColor =
    finalScore >= 80 ? '#00D6C9' : finalScore >= 50 ? '#F59E0B' : '#FF665C';

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (finalScore / 100) * circumference;

  return (
    <div className="w-full rounded-3xl bg-gradient-to-br from-[#071A2B] via-[#0B2538]/90 to-[#040F1A] border border-[#00D6C9]/20 p-6 md:p-8 backdrop-blur-xl relative overflow-hidden shadow-2xl">
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#00D6C9]/10 blur-3xl pointer-events-none" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-7 pb-6 border-b border-navy-800/90 relative z-10">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#00D6C9] bg-[#00D6C9]/10 px-3 py-1 rounded-full border border-[#00D6C9]/30">
            NRIE Mathematical Engine
          </span>
          <h3 className="text-xl md:text-2xl font-black text-white tracking-tight mt-2.5">
            Transparent 0–100 Water Reliability Scoring
          </h3>
          <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-xl">
            Drag the real NRIE parameters below to inspect how availability, incident corroboration, inspection freshness, and maintenance proof compute every score.
          </p>
        </div>

        {/* Animated Circular SVG Gauge */}
        <div className="flex items-center gap-5 bg-[#040F1A]/85 border border-cyan-500/20 rounded-2xl px-5 py-4 shrink-0 shadow-xl">
          <div className="relative w-24 h-24 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="#13354E"
                strokeWidth="8"
              />
              <motion.circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={strokeColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: reduced ? 0 : 0.45, ease: CINEMATIC_EASE }}
                style={{ filter: `drop-shadow(0 0 8px ${strokeColor}88)` }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-black font-mono text-white leading-none">
                {finalScore}
              </span>
              <span className="text-[10px] font-mono text-slate-400">/100</span>
            </div>
          </div>

          <div className="border-l border-navy-800 pl-4 space-y-1.5">
            <div className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider">
              Confidence
            </div>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-bold inline-block ${
                confidence === 'HIGH'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                  : confidence === 'MEDIUM'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/35'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/35'
              }`}
            >
              {confidence}
            </span>
            <div className="text-[10px] font-mono text-slate-400 pt-1">
              Base 40 + {availabilityScore.toFixed(0)} + {maintenanceScore.toFixed(0)} −{' '}
              {(incidentPenalty + timeDecayPenalty).toFixed(0)}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Sliders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 relative z-10">
        {/* Factor 1 */}
        <div className="p-4 rounded-2xl bg-[#071A2B]/80 border border-navy-800 hover:border-[#00D6C9]/35 transition space-y-3">
          <div className="flex justify-between items-center text-xs">
            <label className="font-bold text-slate-200">1. Recent Verified Availability</label>
            <span className="font-mono font-bold text-[#00D6C9]">
              {availability}% (+{availabilityScore.toFixed(1)})
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={availability}
            onChange={e => setAvailability(Number(e.target.value))}
            className="w-full accent-[#00D6C9] cursor-pointer"
          />
          <p className="text-[11px] text-slate-400">
            Weighted 35%. Sourced from positive flow readings or confirmed field verifications.
          </p>
        </div>

        {/* Factor 2 */}
        <div className="p-4 rounded-2xl bg-[#071A2B]/80 border border-navy-800 hover:border-rose-500/35 transition space-y-3">
          <div className="flex justify-between items-center text-xs">
            <label className="font-bold text-slate-200">2. Active Corroborated Incidents</label>
            <span className="font-mono font-bold text-[#FF665C]">
              {activeIncidents} (−{incidentPenalty})
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="3"
            step="1"
            value={activeIncidents}
            onChange={e => setActiveIncidents(Number(e.target.value))}
            className="w-full accent-[#FF665C] cursor-pointer"
          />
          <p className="text-[11px] text-slate-400">
            Deducts 20 pts per corroborated failure. Single unverified reports are held in suspected state.
          </p>
        </div>

        {/* Factor 3 */}
        <div className="p-4 rounded-2xl bg-[#071A2B]/80 border border-navy-800 hover:border-[#29C9FF]/35 transition space-y-3">
          <div className="flex justify-between items-center text-xs">
            <label className="font-bold text-slate-200">3. Time Since Last Verification</label>
            <span className="font-mono font-bold text-[#29C9FF]">
              {hoursSinceVerification}h (−{timeDecayPenalty.toFixed(1)})
            </span>
          </div>
          <input
            type="range"
            min="1"
            max="72"
            value={hoursSinceVerification}
            onChange={e => setHoursSinceVerification(Number(e.target.value))}
            className="w-full accent-[#29C9FF] cursor-pointer"
          />
          <p className="text-[11px] text-slate-400">
            Decays score and degrades confidence if uninspected beyond 12–24 hours.
          </p>
        </div>

        {/* Factor 4 */}
        <div className="p-4 rounded-2xl bg-[#071A2B]/80 border border-navy-800 hover:border-emerald-500/35 transition space-y-3">
          <div className="flex justify-between items-center text-xs">
            <label className="font-bold text-slate-200">4. Maintenance & Restoration Proof</label>
            <span className="font-mono font-bold text-emerald-400">
              {maintenanceHistory}% (+{maintenanceScore.toFixed(1)})
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={maintenanceHistory}
            onChange={e => setMaintenanceHistory(Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
          <p className="text-[11px] text-slate-400">
            Rewards prompt repair turnaround backed by independent post-repair verification.
          </p>
        </div>
      </div>

      {/* Axiom Footnote */}
      <div className="mt-6 p-4 rounded-2xl bg-[#040F1A]/75 border border-cyan-500/20 flex items-start gap-3 text-xs text-slate-300 relative z-10">
        <Info className="w-5 h-5 text-[#29C9FF] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-white">Core NRIE Axiom:</strong> Stale or uncorroborated data explicitly lowers confidence rather than producing false optimism. No algorithm claims direct water-flow measurement without a verified sensor or physical observer.
        </p>
      </div>
    </div>
  );
};
