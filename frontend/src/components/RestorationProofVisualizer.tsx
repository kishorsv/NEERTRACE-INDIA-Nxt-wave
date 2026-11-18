import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  ShieldCheck,
  Wrench,
  Clock,
  AlertTriangle,
  Users,
  Camera
} from 'lucide-react';
import { CINEMATIC_EASE } from './motion/MotionPrimitives';

interface StageInfo {
  step: number;
  id: string;
  label: string;
  actor: string;
  rule: string;
  icon: React.ComponentType<{ className?: string }>;
  example: string;
}

const STAGES: StageInfo[] = [
  {
    step: 1,
    id: 'SUBMITTED',
    label: 'Citizen Submission',
    actor: 'Citizen / Ananya Sharma',
    rule: 'Geotagged photo + GPS coordinate validation within proximity of a registered public drinking-water point.',
    icon: Camera,
    example: 'Dry standpost report logged at Kuvempunagar 4th Cross with GPS coordinates and timestamp.'
  },
  {
    step: 2,
    id: 'SUSPECTED',
    label: 'NRIE Spatial Hold',
    actor: 'Reliability Intelligence Engine',
    rule: 'CRITICAL RULE: A single report enters SUSPECTED state. Never marks confirmed outage on one unverified signal.',
    icon: AlertTriangle,
    example: 'System runs duplicate/spam velocity checks and holds public alert until corroboration arrives.'
  },
  {
    step: 3,
    id: 'CORROBORATED',
    label: 'Multi-Signal Corroboration',
    actor: 'Second Observer / Sensor',
    rule: 'Corroboration is reached when a second independent citizen or telemetry signal confirms the anomaly.',
    icon: Users,
    example: 'Independent report from Praveen Hegde 18 minutes later elevates confidence and opens active incident.'
  },
  {
    step: 4,
    id: 'ASSIGNED',
    label: 'Technician Dispatch',
    actor: 'Operations Manager',
    rule: 'Maintenance job created with SLA window and dispatched to the assigned municipal field crew.',
    icon: Wrench,
    example: 'Work order assigned to Ward field technician Ramesh Gowda with inlet valve specifications.'
  },
  {
    step: 5,
    id: 'REPAIR_IN_PROGRESS',
    label: 'On-Site Maintenance',
    actor: 'Field Technician',
    rule: 'Technician checks in on site; water point transparently transitions to MAINTENANCE status on the public map.',
    icon: Clock,
    example: 'Cracked PVC inlet valve replaced and air-lock bled from local municipal distribution line.'
  },
  {
    step: 6,
    id: 'RESTORATION_CHECK',
    label: 'Independent Proof Check',
    actor: 'Secondary Field Verifier',
    rule: 'KEY INNOVATION: Tickets cannot close on technician claim alone. Requires independent physical restoration proof.',
    icon: ShieldCheck,
    example: 'Independent verifier confirms restored drinking-water flow with timestamped photo evidence.'
  },
  {
    step: 7,
    id: 'RESOLVED',
    label: 'Verified Resolution',
    actor: 'NRIE Consensus Engine',
    rule: 'Water point returns to OPERATIONAL status, NRIE score recalculates, and audit log permanently seals.',
    icon: CheckCircle2,
    example: 'Public map turns emerald operational and subscribed ward citizens receive live WebSocket notification.'
  }
];

export const RestorationProofVisualizer: React.FC = () => {
  const [activeStep, setActiveStep] = useState(6);
  const reduced = useReducedMotion();
  const current = STAGES[activeStep - 1];
  const progressPercent = ((activeStep - 1) / (STAGES.length - 1)) * 100;

  return (
    <div className="w-full rounded-3xl bg-gradient-to-br from-[#071A2B] via-[#0B2538]/90 to-[#040F1A] border border-cyan-500/20 p-6 md:p-8 backdrop-blur-xl relative overflow-hidden shadow-2xl">
      <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[#29C9FF]/10 blur-3xl pointer-events-none" />

      <div className="mb-8 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#29C9FF] bg-[#29C9FF]/10 px-3 py-1 rounded-full border border-[#29C9FF]/30">
            Anti-Paper-Repair Verification
          </span>
          <h3 className="text-2xl md:text-3xl font-black text-white tracking-tight mt-2.5">
            The 7-Stage Restoration Proof Pipeline
          </h3>
          <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-2xl">
            Every reported water failure moves through strict multi-party evidence gates before a municipal ticket can ever close.
          </p>
        </div>
        <div className="text-xs font-mono text-[#00D6C9] bg-[#040F1A]/80 px-3 py-1.5 rounded-xl border border-[#00D6C9]/25 self-start sm:self-auto">
          STAGE {activeStep} OF 7
        </div>
      </div>

      {/* Desktop 7-Stage Animated Conduit */}
      <div className="hidden lg:grid grid-cols-7 gap-2.5 mb-8 relative z-10">
        {/* Background Rail */}
        <div className="absolute top-[30px] left-8 right-8 h-1 bg-navy-800 rounded-full z-0 overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-[#00D6C9] via-[#29C9FF] to-[#1479D5] shadow-[0_0_12px_rgba(0,214,201,0.8)]"
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: reduced ? 0 : 0.45, ease: CINEMATIC_EASE }}
          />
        </div>

        {STAGES.map(s => {
          const Icon = s.icon;
          const isActive = s.step === activeStep;
          const isPassed = s.step < activeStep;

          return (
            <motion.button
              key={s.id}
              type="button"
              onClick={() => setActiveStep(s.step)}
              whileHover={reduced ? undefined : { y: -3 }}
              whileTap={reduced ? undefined : { scale: 0.97 }}
              className={`relative z-10 flex flex-col items-center p-3 rounded-2xl transition text-center cursor-pointer border ${
                isActive
                  ? 'bg-[#00D6C9]/15 border-[#00D6C9]/60 shadow-lg shadow-[#00D6C9]/15'
                  : isPassed
                  ? 'bg-[#071A2B]/90 border-emerald-500/35 hover:border-emerald-400/60'
                  : 'bg-[#040F1A]/70 border-navy-800 hover:border-navy-600'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs mb-2 transition ${
                  isActive
                    ? 'bg-gradient-to-tr from-[#00D6C9] to-[#29C9FF] text-[#071A2B] shadow-[0_0_16px_rgba(0,214,201,0.65)] scale-110'
                    : isPassed
                    ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                    : 'bg-navy-800 text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span
                className={`text-[11px] font-bold line-clamp-1 ${
                  isActive ? 'text-white' : isPassed ? 'text-slate-200' : 'text-slate-400'
                }`}
              >
                {s.label}
              </span>
              <span className="text-[9px] font-mono text-slate-500 mt-0.5">Step {s.step}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Mobile Compact Step Dots */}
      <div className="flex lg:hidden items-center justify-between gap-1.5 mb-5 relative z-10">
        {STAGES.map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveStep(s.step)}
            className={`flex-1 h-2 rounded-full transition-all ${
              s.step === activeStep
                ? 'bg-[#00D6C9] shadow-[0_0_10px_rgba(0,214,201,0.7)]'
                : s.step < activeStep
                ? 'bg-emerald-500/60'
                : 'bg-navy-800'
            }`}
            aria-label={`Step ${s.step}: ${s.label}`}
          />
        ))}
      </div>

      {/* Animated Active Stage Deep Dive Card */}
      <div className="p-6 rounded-2xl bg-[#040F1A]/90 border border-cyan-500/25 shadow-2xl relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={reduced ? { opacity: 1 } : { opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 1 } : { opacity: 0, x: -18 }}
            transition={{ duration: 0.28, ease: CINEMATIC_EASE }}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-navy-800">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#00D6C9]/20 to-[#29C9FF]/20 text-[#00D6C9] border border-[#00D6C9]/40 flex items-center justify-center shrink-0">
                  {React.createElement(current.icon, { className: 'w-6 h-6' })}
                </div>
                <div>
                  <div className="text-xs font-mono text-[#29C9FF] uppercase font-bold tracking-wider">
                    Stage {current.step} of 7 • {current.id}
                  </div>
                  <h4 className="text-xl font-bold text-white mt-0.5">{current.label}</h4>
                </div>
              </div>

              <div className="text-left md:text-right">
                <div className="text-[10px] uppercase font-semibold text-slate-400">
                  Verified Actor
                </div>
                <div className="text-xs font-bold text-slate-200">{current.actor}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div className="p-4 rounded-xl bg-[#071A2B]/90 border border-navy-800 space-y-1.5">
                <span className="text-[11px] uppercase font-bold text-[#00D6C9]">
                  NRIE Protocol Rule
                </span>
                <p className="text-xs text-slate-200 leading-relaxed font-medium">{current.rule}</p>
              </div>

              <div className="p-4 rounded-xl bg-[#071A2B]/90 border border-navy-800 space-y-1.5">
                <span className="text-[11px] uppercase font-bold text-emerald-400">
                  Mysuru Pilot Workflow Example
                </span>
                <p className="text-xs text-slate-300 leading-relaxed italic">"{current.example}"</p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Controls */}
        <div className="flex justify-between items-center mt-6 pt-4 border-t border-navy-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveStep(prev => Math.max(1, prev - 1))}
            disabled={activeStep === 1}
            className="px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-200 font-semibold disabled:opacity-40 transition cursor-pointer"
          >
            ← Previous Stage
          </button>
          <span className="text-slate-400 font-mono">Stage {activeStep} / 7</span>
          <button
            type="button"
            onClick={() => setActiveStep(prev => Math.min(7, prev + 1))}
            disabled={activeStep === 7}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00D6C9] to-[#29C9FF] text-[#071A2B] font-bold disabled:opacity-40 hover:brightness-110 transition cursor-pointer"
          >
            Next Stage →
          </button>
        </div>
      </div>
    </div>
  );
};
