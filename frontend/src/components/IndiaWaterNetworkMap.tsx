import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  MapPin,
  Droplets,
  ShieldCheck,
  ArrowRight,
  Radio,
  Compass
} from 'lucide-react';
import { DashboardMetrics, WaterPoint } from '@neertrace/shared';
import { CINEMATIC_EASE } from './motion/MotionPrimitives';

interface NetworkNode {
  id: string;
  city: string;
  state: string;
  coords: { x: number; y: number };
  status: 'LIVE_PILOT' | 'PLANNED_EXPANSION';
  phase: string;
  description: string;
}

const NETWORK_NODES: NetworkNode[] = [
  {
    id: 'mysuru',
    city: 'Mysuru',
    state: 'Karnataka (Live Pilot Hub)',
    coords: { x: 374, y: 716 },
    status: 'LIVE_PILOT',
    phase: 'Phase 1 — Active Database Telemetry',
    description:
      'Live civic water intelligence pilot running across Mysuru municipal wards with verified standposts, RO kiosks, citizen reports, and restoration proofs.'
  },
  {
    id: 'bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    coords: { x: 406, y: 690 },
    status: 'PLANNED_EXPANSION',
    phase: 'Phase 2 — State Corridor Blueprint',
    description:
      'Planned state-level command integration connecting Mysuru pilot infrastructure with Karnataka urban drinking-water boards.'
  },
  {
    id: 'chennai',
    city: 'Chennai',
    state: 'Tamil Nadu',
    coords: { x: 454, y: 694 },
    status: 'PLANNED_EXPANSION',
    phase: 'Phase 2 — Coastal Urban Blueprint',
    description:
      'Architecture target for coastal ward reliability tracking and desalination-linked public standpost verification.'
  },
  {
    id: 'kochi',
    city: 'Kochi',
    state: 'Kerala',
    coords: { x: 364, y: 778 },
    status: 'PLANNED_EXPANSION',
    phase: 'Phase 2 — Southern Grid Blueprint',
    description:
      'Designed for multilingual Malayalam & English citizen water watch integration.'
  },
  {
    id: 'hyderabad',
    city: 'Hyderabad',
    state: 'Telangana',
    coords: { x: 424, y: 586 },
    status: 'PLANNED_EXPANSION',
    phase: 'Phase 2 — Deccan Grid Blueprint',
    description:
      'Planned Telugu & Urdu RTL citizen reporting corridor using the stateless Cloud Run API architecture.'
  },
  {
    id: 'mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    coords: { x: 294, y: 556 },
    status: 'PLANNED_EXPANSION',
    phase: 'Phase 3 — Western Metro Blueprint',
    description:
      'High-density ward telemetry blueprint engineered for multi-signal corroboration across public taps.'
  },
  {
    id: 'jaipur',
    city: 'Jaipur',
    state: 'Rajasthan',
    coords: { x: 338, y: 368 },
    status: 'PLANNED_EXPANSION',
    phase: 'Phase 3 — Arid-Zone Blueprint',
    description:
      'Planned water-stress monitoring template for seasonal scarcity detection and alternative tap routing.'
  },
  {
    id: 'delhi',
    city: 'Delhi NCR',
    state: 'National Capital Region',
    coords: { x: 382, y: 312 },
    status: 'PLANNED_EXPANSION',
    phase: 'Phase 3 — National Federation Hub',
    description:
      'Multi-state interoperability hub blueprint supporting Hindi, Punjabi, and Urdu civic telemetry.'
  },
  {
    id: 'kolkata',
    city: 'Kolkata',
    state: 'West Bengal',
    coords: { x: 604, y: 472 },
    status: 'PLANNED_EXPANSION',
    phase: 'Phase 3 — Eastern Delta Blueprint',
    description:
      'Planned Bengali civic reporting expansion with independent restoration proof workflows.'
  }
];

// Stylized accurate silhouette outline of India (viewBox 160 120 560 720)
const INDIA_OUTLINE_PATH =
  'M 360 156 L 395 144 L 424 164 L 444 188 L 434 214 L 456 238 L 444 268 L 466 290 L 502 316 L 548 344 L 584 358 L 614 344 L 648 334 L 680 342 L 696 364 L 678 386 L 664 416 L 642 444 L 626 426 L 616 456 L 626 488 L 598 514 L 570 534 L 538 564 L 504 598 L 478 634 L 468 672 L 456 716 L 428 756 L 404 794 L 386 816 L 372 798 L 352 758 L 336 714 L 318 666 L 304 612 L 288 564 L 278 518 L 266 492 L 234 486 L 210 462 L 222 436 L 246 428 L 234 406 L 258 384 L 284 354 L 306 318 L 324 278 L 316 246 L 332 214 L 342 182 Z';

interface IndiaWaterNetworkMapProps {
  metrics?: DashboardMetrics | null;
  waterPoints?: WaterPoint[];
}

export const IndiaWaterNetworkMap: React.FC<IndiaWaterNetworkMapProps> = ({
  metrics = null,
  waterPoints = []
}) => {
  const [activeNode, setActiveNode] = useState<NetworkNode>(NETWORK_NODES[0]);
  const reduced = useReducedMotion();

  const liveStats = useMemo(() => {
    const totalPoints = metrics?.totalWaterPoints ?? waterPoints.length;
    const operational =
      metrics?.operationalPoints ??
      waterPoints.filter(wp => wp.status === 'OPERATIONAL').length;
    const avgScore =
      metrics?.systemReliabilityIndex ??
      (waterPoints.length > 0
        ? Math.round(
            waterPoints.reduce((acc, w) => acc + (w.reliabilityScore || 0), 0) /
              waterPoints.length
          )
        : 0);
    const openIncidents = (metrics?.suspectedFailures ?? 0) + (metrics?.verifiedFailures ?? 0);
    const uniqueWards = new Set(waterPoints.map(wp => wp.location?.wardNumber).filter(Boolean)).size;
    return {
      totalPoints,
      operational,
      avgScore,
      openIncidents,
      wardCount: uniqueWards > 0 ? uniqueWards : 15
    };
  }, [metrics, waterPoints]);

  // Connect Mysuru pilot hub to regional expansion corridors
  const connections = useMemo(() => {
    const pairs: Array<[string, string]> = [
      ['mysuru', 'bengaluru'],
      ['mysuru', 'kochi'],
      ['bengaluru', 'chennai'],
      ['bengaluru', 'hyderabad'],
      ['hyderabad', 'mumbai'],
      ['hyderabad', 'kolkata'],
      ['mumbai', 'jaipur'],
      ['jaipur', 'delhi'],
      ['delhi', 'kolkata']
    ];
    return pairs
      .map(([aId, bId]) => {
        const a = NETWORK_NODES.find(n => n.id === aId);
        const b = NETWORK_NODES.find(n => n.id === bId);
        return a && b ? { id: `${aId}-${bId}`, a, b } : null;
      })
      .filter((x): x is { id: string; a: NetworkNode; b: NetworkNode } => x !== null);
  }, []);

  const isLivePilot = activeNode.status === 'LIVE_PILOT';

  return (
    <div className="w-full rounded-3xl bg-gradient-to-b from-[#0B2538]/90 via-[#071A2B]/95 to-[#040F1A]/95 border border-cyan-500/20 p-6 md:p-8 backdrop-blur-xl relative overflow-hidden shadow-2xl">
      {/* Subtle Ambient Glows */}
      <div className="absolute inset-0 bg-water-grid opacity-30 pointer-events-none" />
      <div className="absolute -top-28 -right-28 w-80 h-80 rounded-full bg-[#29C9FF]/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-28 -left-28 w-80 h-80 rounded-full bg-[#00D6C9]/10 blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 relative z-10">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00D6C9]/10 border border-[#00D6C9]/30 text-[#00D6C9] text-xs font-semibold mb-2">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Geospatial Telemetry & Expansion Map</span>
          </div>
          <h3 className="text-xl md:text-2xl font-black text-white tracking-tight">
            India Public Drinking-Water Intelligence Network
          </h3>
          <p className="text-xs md:text-sm text-slate-300 mt-0.5">
            Live database telemetry active in <span className="text-[#00D6C9] font-semibold">Mysuru, Karnataka</span>; additional cities show planned national rollout corridors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Live Pilot Data
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 font-semibold">
            <span className="w-2 h-2 rounded-full bg-cyan-400/70" /> Planned Rollout
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* Interactive India SVG Map */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="relative w-full max-w-[520px] aspect-[5/6] bg-[#040F1A]/75 rounded-2xl border border-cyan-500/15 p-3 sm:p-4 flex items-center justify-center overflow-hidden shadow-inner">
            <svg
              viewBox="170 125 545 715"
              className="w-full h-full max-h-[540px] drop-shadow-[0_0_24px_rgba(0,214,201,0.16)]"
              role="img"
              aria-label="Interactive India Water Network Map"
            >
              <defs>
                <linearGradient id="indiaFillGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1479D5" stopOpacity="0.22" />
                  <stop offset="55%" stopColor="#0B2538" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#00D6C9" stopOpacity="0.18" />
                </linearGradient>
                <linearGradient id="indiaStrokeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#29C9FF" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#00D6C9" stopOpacity="0.85" />
                </linearGradient>
                <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00D6C9" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#29C9FF" stopOpacity="0.45" />
                </linearGradient>
                <filter id="nodeGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Stylized India Geographic Silhouette */}
              <motion.path
                d={INDIA_OUTLINE_PATH}
                fill="url(#indiaFillGrad)"
                stroke="url(#indiaStrokeGrad)"
                strokeWidth="2.2"
                strokeLinejoin="round"
                initial={reduced ? { opacity: 1 } : { pathLength: 0, opacity: 0.3 }}
                whileInView={{ pathLength: 1, opacity: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 1.5, ease: CINEMATIC_EASE }}
              />

              {/* Animated Curved Telemetry Connections */}
              {connections.map(({ id, a, b }) => {
                const midX = (a.coords.x + b.coords.x) / 2;
                const midY = (a.coords.y + b.coords.y) / 2 - 22;
                const d = `M ${a.coords.x} ${a.coords.y} Q ${midX} ${midY} ${b.coords.x} ${b.coords.y}`;
                const isHighlighted = activeNode.id === a.id || activeNode.id === b.id;
                const touchesPilot = a.id === 'mysuru' || b.id === 'mysuru';

                return (
                  <g key={id}>
                    <path
                      d={d}
                      fill="none"
                      stroke="url(#arcGrad)"
                      strokeWidth={isHighlighted ? 2.4 : touchesPilot ? 1.8 : 1.1}
                      strokeOpacity={isHighlighted ? 0.9 : 0.32}
                      strokeDasharray={touchesPilot ? '6 5' : '3 5'}
                      className={reduced ? '' : 'animate-signal-dash'}
                    />
                  </g>
                );
              })}

              {/* Interactive Location Nodes */}
              {NETWORK_NODES.map(node => {
                const isSelected = activeNode.id === node.id;
                const isPilot = node.status === 'LIVE_PILOT';

                return (
                  <g
                    key={node.id}
                    onClick={() => setActiveNode(node)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') setActiveNode(node);
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${node.city}, ${node.state}`}
                    className="cursor-pointer outline-none"
                  >
                    {/* Animated Outer Beacon Ring */}
                    {(isSelected || isPilot) && (
                      <motion.circle
                        cx={node.coords.x}
                        cy={node.coords.y}
                        r={isPilot ? 22 : 16}
                        fill={isPilot ? '#00D6C9' : '#29C9FF'}
                        fillOpacity={0.14}
                        stroke={isPilot ? '#00D6C9' : '#29C9FF'}
                        strokeWidth={1.2}
                        strokeOpacity={0.65}
                        animate={
                          reduced
                            ? undefined
                            : { scale: [0.9, 1.35, 0.9], opacity: [0.75, 0.15, 0.75] }
                        }
                        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                        style={{ transformOrigin: `${node.coords.x}px ${node.coords.y}px` }}
                      />
                    )}

                    {/* Core Marker */}
                    <circle
                      cx={node.coords.x}
                      cy={node.coords.y}
                      r={isSelected ? 9 : isPilot ? 8 : 5.5}
                      fill={isPilot ? '#00D6C9' : isSelected ? '#29C9FF' : '#1479D5'}
                      stroke="#F7FBFF"
                      strokeWidth={isSelected || isPilot ? 2 : 1}
                      filter={isSelected || isPilot ? 'url(#nodeGlow)' : undefined}
                    />

                    {/* City Label */}
                    <text
                      x={node.coords.x + (node.id === 'mumbai' || node.id === 'mysuru' || node.id === 'kochi' ? -12 : 12)}
                      y={node.coords.y + 4}
                      textAnchor={node.id === 'mumbai' || node.id === 'mysuru' || node.id === 'kochi' ? 'end' : 'start'}
                      className={`text-[13px] font-bold select-none pointer-events-none ${
                        isSelected || isPilot ? 'fill-white' : 'fill-slate-400'
                      }`}
                    >
                      {node.city}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Map Corner Indicator */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-slate-400 px-2.5 py-1.5 rounded-lg bg-[#071A2B]/85 border border-navy-700/60 backdrop-blur-md">
              <span className="flex items-center gap-1.5">
                <Compass className="w-3 h-3 text-[#00D6C9]" />
                CLICK ANY NODE TO INSPECT
              </span>
              <span className="text-[#00D6C9]">PILOT: 12.2958°N, 76.6394°E</span>
            </div>
          </div>
        </div>

        {/* Animated Information Panel */}
        <div className="lg:col-span-5 space-y-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeNode.id}
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 1 } : { opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.28, ease: CINEMATIC_EASE }}
              className="rounded-2xl bg-[#0B2538]/85 border border-cyan-500/25 p-6 space-y-5 shadow-xl"
            >
              {/* Status & City */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                      isLivePilot
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                        : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isLivePilot ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400'
                      }`}
                    />
                    {isLivePilot ? 'Live Platform Telemetry' : 'Planned Expansion Node'}
                  </span>
                  <h4 className="text-2xl font-black text-white mt-2">{activeNode.city}</h4>
                  <p className="text-xs text-[#29C9FF] font-medium">{activeNode.state}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#071A2B] border border-cyan-500/20 text-[#00D6C9]">
                  <MapPin className="w-5 h-5" />
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {activeNode.description}
              </p>

              {/* REAL DATA vs TRANSPARENT BLUEPRINT STATE */}
              {isLivePilot ? (
                <div className="space-y-3">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Connected to Live Backend Database
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#071A2B]/90 border border-navy-700/80">
                      <div className="text-[10px] uppercase text-slate-400 font-semibold">
                        Registered Points
                      </div>
                      <div className="text-2xl font-black font-mono text-white mt-0.5">
                        {liveStats.totalPoints}
                      </div>
                      <div className="text-[10px] text-[#00D6C9] mt-0.5">
                        {liveStats.operational} operational
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#071A2B]/90 border border-navy-700/80">
                      <div className="text-[10px] uppercase text-slate-400 font-semibold">
                        Avg NRIE Score
                      </div>
                      <div className="text-2xl font-black font-mono text-[#00D6C9] mt-0.5">
                        {liveStats.avgScore}
                        <span className="text-xs text-slate-500">/100</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {liveStats.openIncidents} open incidents
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      to="/map"
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00D6C9] to-[#29C9FF] text-[#071A2B] font-bold text-xs shadow-lg shadow-cyan-500/20 hover:brightness-110 transition"
                    >
                      <span>Open Live Mysuru Map</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to="/water-points"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#071A2B] border border-cyan-500/30 text-cyan-300 font-semibold text-xs hover:bg-navy-800 transition"
                    >
                      <Droplets className="w-3.5 h-3.5" />
                      <span>Directory</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-[#071A2B]/90 border border-cyan-500/20 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-medium">Rollout Stage</span>
                      <span className="font-mono font-bold text-[#29C9FF]">{activeNode.phase}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-medium">Live Sensor Feed</span>
                      <span className="font-mono text-amber-300">Not Yet Provisioned</span>
                    </div>
                    <p className="text-[11px] text-slate-400 pt-1.5 border-t border-navy-800 leading-relaxed">
                      Data transparency guarantee: NEERTRACE never fabricates live water statistics for unprovisioned cities. Select <button type="button" onClick={() => setActiveNode(NETWORK_NODES[0])} className="text-[#00D6C9] underline font-semibold">Mysuru</button> to view verified live telemetry.
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Quick City Pill Selector */}
          <div className="flex flex-wrap gap-1.5">
            {NETWORK_NODES.map(node => (
              <button
                key={node.id}
                type="button"
                onClick={() => setActiveNode(node)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition border ${
                  activeNode.id === node.id
                    ? 'bg-[#00D6C9]/20 text-[#00D6C9] border-[#00D6C9]/50 shadow-sm'
                    : 'bg-[#071A2B]/80 text-slate-400 border-navy-800 hover:text-white hover:border-navy-600'
                }`}
              >
                {node.city}
                {node.status === 'LIVE_PILOT' && (
                  <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 align-middle" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
