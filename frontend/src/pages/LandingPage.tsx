import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
  useReducedMotion
} from 'framer-motion';
import {
  Droplets,
  ShieldCheck,
  MapPin,
  Activity,
  AlertTriangle,
  Cpu,
  ArrowRight,
  CheckCircle2,
  Users,
  Sparkles,
  HeartHandshake,
  ChevronDown,
  Radio,
  Globe2,
  Server,
  EyeOff,
  FileWarning,
  ShieldAlert,
  Navigation,
  Wrench,
  Layers
} from 'lucide-react';
import { api } from '../api/client';
import { DashboardMetrics, WaterPoint } from '@neertrace/shared';
import { IndiaWaterNetworkMap } from '../components/IndiaWaterNetworkMap';
import { ReliabilityScoreInteractive } from '../components/ReliabilityScoreInteractive';
import { RestorationProofVisualizer } from '../components/RestorationProofVisualizer';
import { WaterSphereFallback } from '../components/three/WaterSphereFallback';
import {
  StaggerWords,
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
  AnimatedCounter,
  HoverDepthCard,
  FloatingWaterParticles,
  SkeletonCard,
  CINEMATIC_EASE
} from '../components/motion/MotionPrimitives';
import { StatusPill } from '../components/StatusPill';

// Lazy-load Three.js 3D water sphere so initial bundle stays fast & non-blocking
const WaterSphere3D = lazy(() => import('../components/three/WaterSphere3D'));

const CHALLENGE_CARDS = [
  {
    icon: EyeOff,
    badge: 'Gap 01',
    title: 'Invisible Failures',
    accent: 'from-[#FF665C]/25 to-amber-500/10 border-[#FF665C]/30 text-[#FF665C]',
    description:
      'Public standposts, RO kiosks, and overhead tanks frequently run dry without any verified public visibility — leaving families walking to broken taps.'
  },
  {
    icon: FileWarning,
    badge: 'Gap 02',
    title: 'Unreliable Status',
    accent: 'from-amber-500/25 to-orange-500/10 border-amber-500/30 text-amber-300',
    description:
      'Isolated complaints can be duplicated, outdated, or inaccurate. Treating single unverified signals as truth creates alert fatigue and misallocates field crews.'
  },
  {
    icon: ShieldAlert,
    badge: 'Gap 03',
    title: 'Unverified Restoration',
    accent: 'from-[#29C9FF]/25 to-[#1479D5]/10 border-[#29C9FF]/30 text-[#29C9FF]',
    description:
      'Closing a maintenance ticket on paper does not prove clean water is flowing again. Without independent restoration proof, dry taps remain unresolved.'
  }
];

const INTELLIGENCE_PILLARS = [
  {
    step: '01',
    title: 'Multi-Signal Failure Corroboration',
    tag: 'NRIE Module A',
    icon: Radio,
    detail:
      'Combines geotagged citizen reports, field-worker inspections, and connected telemetry feeds. Single reports are placed in SUSPECTED state until corroborated by a second independent signal.'
  },
  {
    step: '02',
    title: 'Explainable 0–100 Reliability Engine',
    tag: 'NRIE Module B',
    icon: Cpu,
    detail:
      'Every water point publishes its live reliability score alongside an auditable breakdown of availability, corroborated incidents, verification freshness decay, and confidence level.'
  },
  {
    step: '03',
    title: 'Verified Alternative Tap Routing',
    tag: 'Geospatial Engine',
    icon: Navigation,
    detail:
      'When a neighbourhood standpost enters outage or maintenance, NEERTRACE automatically computes walking distance and routes citizens to the nearest verified operational drinking-water point.'
  },
  {
    step: '04',
    title: 'Grounded Multilingual & Voice AI',
    tag: '35 Languages + Voice',
    icon: Sparkles,
    detail:
      'Ask NEERTRACE AI in Kannada, Hindi, Tamil, Telugu, Urdu (RTL), or English. Every answer strictly cites live municipal database records — never inventing locations or scores.'
  }
];

const JOURNEY_STEPS = [
  {
    num: '01',
    title: 'Detect',
    subtitle: 'Citizen & Telemetry Signal',
    icon: Radio,
    color: 'text-[#00D6C9] border-[#00D6C9]/35 bg-[#00D6C9]/10',
    desc: 'Citizens report dry taps or leaks with GPS proof, or telemetry flags an operational anomaly.'
  },
  {
    num: '02',
    title: 'Corroborate',
    subtitle: 'NRIE Multi-Signal Gate',
    icon: Layers,
    color: 'text-[#29C9FF] border-[#29C9FF]/35 bg-[#29C9FF]/10',
    desc: 'Duplicate filtering and independent corroboration elevate suspected faults into verified incidents.'
  },
  {
    num: '03',
    title: 'Dispatch',
    subtitle: 'Ward Technician Action',
    icon: Wrench,
    color: 'text-[#1479D5] border-[#1479D5]/40 bg-[#1479D5]/15',
    desc: 'Operations assigns the nearest field crew with SLA timers while citizens see verified alternatives.'
  },
  {
    num: '04',
    title: 'Verify',
    subtitle: 'Independent Restoration Proof',
    icon: ShieldCheck,
    color: 'text-emerald-400 border-emerald-500/35 bg-emerald-500/10',
    desc: 'Independent field confirmation proves physical flow restoration before the incident can close.'
  }
];

export const LandingPage: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [allWaterPoints, setAllWaterPoints] = useState<WaterPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const reduced = useReducedMotion();

  // Hero mouse-responsive parallax glow (GPU transform, zero React re-renders)
  const heroRef = useRef<HTMLElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const glowX = useSpring(mouseX, { stiffness: 60, damping: 24 });
  const glowY = useSpring(mouseY, { stiffness: 60, damping: 24 });

  // Hero scroll parallax
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });
  const heroContentY = useTransform(heroScroll, [0, 1], [0, reduced ? 0 : 72]);
  const heroSphereScale = useTransform(heroScroll, [0, 1], [1, reduced ? 1 : 0.9]);
  const heroOpacity = useTransform(heroScroll, [0, 0.85], [1, reduced ? 1 : 0.25]);

  // Pinned Storytelling Section scroll progress
  const pinnedRef = useRef<HTMLElement>(null);
  const { scrollYProgress: pinnedProgress } = useScroll({
    target: pinnedRef,
    offset: ['start center', 'end center']
  });
  const pinnedLineScale = useSpring(pinnedProgress, { stiffness: 120, damping: 25 });

  useEffect(() => {
    async function fetchData() {
      try {
        const [mRes, wpRes] = await Promise.all([
          api.analytics.getOverview(),
          api.waterPoints.getAll()
        ]);
        setMetrics(mRes.data);
        setAllWaterPoints(wpRes.data);
      } catch (err) {
        console.warn('Landing telemetry fetch bypassed:', err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduced || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width - 0.5) * 44;
    const relY = ((e.clientY - rect.top) / rect.height - 0.5) * 32;
    mouseX.set(relX);
    mouseY.set(relY);
  };

  const featuredPoints = allWaterPoints.slice(0, 4);

  return (
    <div className="flex flex-col min-h-screen bg-[#040F1A] text-[#F7FBFF] font-sans selection:bg-[#00D6C9]/30 selection:text-[#00D6C9] overflow-x-clip">
      {/* =====================================================================
          CHAPTER 1: CINEMATIC WATER HERO + INTERACTIVE 3D WATER SPHERE
         ===================================================================== */}
      <section
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        className="relative min-h-[94vh] flex flex-col justify-center overflow-hidden pt-10 pb-16 bg-gradient-to-b from-[#040F1A] via-[#071A2B] to-[#0B2538] border-b border-cyan-500/15"
      >
        {/* Animated Water Grid + Floating Particles */}
        <div className="absolute inset-0 bg-water-grid opacity-30 pointer-events-none" />
        <FloatingWaterParticles count={22} />

        {/* Mouse-responsive Luminous Aqua & Electric Cyan Aurora */}
        <motion.div
          aria-hidden="true"
          style={{ x: glowX, y: glowY }}
          className="absolute top-[14%] left-[20%] w-[560px] h-[440px] rounded-full bg-gradient-to-tr from-[#00D6C9]/20 via-[#29C9FF]/14 to-transparent blur-[120px] pointer-events-none"
        />
        <motion.div
          aria-hidden="true"
          style={{ x: glowY, y: glowX }}
          className="absolute bottom-[8%] right-[12%] w-[520px] h-[420px] rounded-full bg-gradient-to-tl from-[#1479D5]/22 via-[#29C9FF]/12 to-transparent blur-[120px] pointer-events-none"
        />

        <motion.div
          style={{ y: heroContentY, opacity: heroOpacity }}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full my-auto"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Column: Brand Mark, Staggered Headline, CTAs */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Animated NEERTRACE INDIA Pill */}
              <motion.div
                initial={reduced ? undefined : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: CINEMATIC_EASE }}
                className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#0B2538]/80 border border-[#00D6C9]/35 text-[#00D6C9] text-xs font-semibold tracking-wide backdrop-blur-md shadow-lg shadow-[#00D6C9]/10"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00D6C9] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#00D6C9]" />
                </span>
                <span className="font-mono uppercase tracking-wider text-[11px]">
                  NEERTRACE INDIA • LIVE MYSURU PILOT
                </span>
              </motion.div>

              {/* Staggered Word Reveal Headline */}
              <h1 className="text-4xl sm:text-6xl lg:text-[4.25rem] font-black text-[#F7FBFF] tracking-tight leading-[1.05]">
                <StaggerWords
                  text="Every Drop. Every Signal. Every Community."
                  highlightWords={['Every', 'Signal.']}
                  highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-[#00D6C9] via-[#29C9FF] to-[#8CE8FF]"
                />
              </h1>

              {/* Supporting Line */}
              <motion.p
                initial={reduced ? undefined : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.35, ease: CINEMATIC_EASE }}
                className="text-base sm:text-xl text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed"
              >
                Turning water infrastructure data into intelligence for a more reliable India. Real-time multi-signal failure detection, explainable reliability scoring, and independent restoration proof.
              </motion.p>

              {/* Animated Call-to-Action Buttons */}
              <motion.div
                initial={reduced ? undefined : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.48, ease: CINEMATIC_EASE }}
                className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2"
              >
                <motion.div
                  whileHover={reduced ? undefined : { y: -2, scale: 1.02 }}
                  whileTap={reduced ? undefined : { scale: 0.98 }}
                >
                  <Link
                    to="/map"
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#00D6C9] via-[#29C9FF] to-[#1479D5] text-[#040F1A] font-black text-sm shadow-[0_12px_32px_-8px_rgba(0,214,201,0.5)] hover:brightness-110 transition"
                  >
                    <MapPin className="w-4 h-4 stroke-[2.5]" />
                    <span>Explore NEERTRACE</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </Link>
                </motion.div>

                <motion.div
                  whileHover={reduced ? undefined : { y: -2 }}
                  whileTap={reduced ? undefined : { scale: 0.98 }}
                >
                  <a
                    href="#impact"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0B2538]/90 hover:bg-[#13354E] text-[#F7FBFF] font-bold text-sm border border-cyan-500/30 hover:border-[#00D6C9]/60 transition shadow-lg"
                  >
                    <HeartHandshake className="w-4 h-4 text-[#00D6C9]" />
                    <span>Discover Our Impact</span>
                  </a>
                </motion.div>

                <motion.div
                  whileHover={reduced ? undefined : { y: -2 }}
                  whileTap={reduced ? undefined : { scale: 0.98 }}
                >
                  <Link
                    to="/assistant"
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#00D6C9]/10 hover:bg-[#00D6C9]/20 text-[#29C9FF] font-bold text-sm border border-[#29C9FF]/30 transition"
                  >
                    <Sparkles className="w-4 h-4 text-[#00D6C9]" />
                    <span>Ask NEERTRACE AI</span>
                  </Link>
                </motion.div>
              </motion.div>

              {/* Real Database Telemetry Strip */}
              <motion.div
                initial={reduced ? undefined : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.65 }}
                className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-4 text-xs text-slate-400 font-mono"
              >
                <span className="flex items-center gap-2">
                  <Droplets className="w-3.5 h-3.5 text-[#00D6C9]" />
                  <strong className="text-white">{metrics?.totalWaterPoints ?? allWaterPoints.length}</strong> Verified Pilot Points
                </span>
                <span className="flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 text-[#29C9FF]" />
                  Avg NRIE:{' '}
                  <strong className="text-[#00D6C9]">
                    {metrics?.systemReliabilityIndex ?? '—'}/100
                  </strong>
                </span>
                <span className="flex items-center gap-2">
                  <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                  <strong className="text-white">35</strong> Languages + Voice
                </span>
              </motion.div>
            </div>

            {/* Right Column: Interactive Three.js 3D Liquid Water Sphere */}
            <motion.div
              style={{ scale: heroSphereScale }}
              initial={reduced ? undefined : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.95, delay: 0.2, ease: CINEMATIC_EASE }}
              className="lg:col-span-5 relative flex items-center justify-center"
            >
              <div className="relative w-full max-w-[460px] aspect-square flex items-center justify-center">
                {/* Ambient Halo behind 3D Sphere */}
                <div className="absolute inset-8 rounded-full bg-gradient-to-tr from-[#00D6C9]/20 via-[#29C9FF]/15 to-[#1479D5]/20 blur-3xl pointer-events-none" />

                <Suspense fallback={<WaterSphereFallback />}>
                  <WaterSphere3D />
                </Suspense>

                {/* Subtle Floating Telemetry Overlay Chips */}
                <motion.div
                  animate={reduced ? undefined : { y: [0, -6, 0] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="hidden sm:flex items-center gap-2 absolute top-6 left-2 px-3 py-1.5 rounded-xl glass-panel text-[11px] font-mono text-[#00D6C9] shadow-xl pointer-events-none"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>NRIE ENGINE ACTIVE</span>
                </motion.div>

                <motion.div
                  animate={reduced ? undefined : { y: [0, 6, 0] }}
                  transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="hidden sm:flex items-center gap-2 absolute bottom-8 right-2 px-3 py-1.5 rounded-xl glass-panel text-[11px] font-mono text-[#29C9FF] shadow-xl pointer-events-none"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00D6C9]" />
                  <span>MULTI-SIGNAL VERIFIED</span>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Scroll-Down Indicator */}
        <motion.a
          href="#challenge"
          aria-label="Scroll to water infrastructure challenge"
          initial={reduced ? undefined : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.0, duration: 0.6 }}
          className="relative z-10 mx-auto mt-6 flex flex-col items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-slate-400 hover:text-[#00D6C9] transition"
        >
          <span>Scroll to explore</span>
          <motion.span
            animate={reduced ? undefined : { y: [0, 6, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown className="w-4 h-4 text-[#00D6C9]" />
          </motion.span>
        </motion.a>
      </section>

      {/* =====================================================================
          CHAPTER 2: THE WATER INFRASTRUCTURE CHALLENGE
         ===================================================================== */}
      <section
        id="challenge"
        className="relative py-24 bg-gradient-to-b from-[#0B2538] via-[#071A2B] to-[#071A2B] border-b border-navy-800/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="max-w-3xl mx-auto text-center mb-16 space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FF665C]/10 border border-[#FF665C]/30 text-[#FF665C] text-xs font-mono font-bold uppercase tracking-wider">
              02 • The Infrastructure Blind Spot
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Why Public Drinking-Water Points Fail Silently
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              India maintains millions of public standposts, handpumps, and RO drinking kiosks. Yet citizens and municipal engineers still face three structural information gaps every day.
            </p>
          </ScrollReveal>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CHALLENGE_CARDS.map(card => {
              const Icon = card.icon;
              return (
                <StaggerItem key={card.title}>
                  <HoverDepthCard className="h-full p-7 rounded-3xl glass-card flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br border flex items-center justify-center ${card.accent}`}>
                          <Icon className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-mono text-slate-500 font-bold uppercase">
                          {card.badge}
                        </span>
                      </div>
                      <h3 className="text-xl font-black text-white tracking-tight">{card.title}</h3>
                      <p className="text-sm text-slate-300 leading-relaxed">{card.description}</p>
                    </div>
                    <div className="h-1 w-16 rounded-full bg-gradient-to-r from-[#00D6C9] to-[#29C9FF] opacity-60" />
                  </HoverDepthCard>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 3: NEERTRACE INTELLIGENCE REVEAL (PINNED SCROLL STORYTELLING)
         ===================================================================== */}
      <section
        ref={pinnedRef}
        id="intelligence"
        className="relative py-24 bg-gradient-to-b from-[#071A2B] via-[#061624] to-[#0B2538] border-b border-navy-800/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Pinned Left Narrative Column */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
              <ScrollReveal direction="left">
                <span className="inline-block px-3 py-1 rounded-full bg-[#00D6C9]/10 border border-[#00D6C9]/30 text-[#00D6C9] text-xs font-mono font-bold uppercase tracking-wider">
                  03 • NEERTRACE Intelligence Reveal
                </span>
                <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight mt-3 leading-tight">
                  Meet the NEERTRACE Reliability Intelligence Engine
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed mt-3">
                  Built from first principles for civic transparency. NRIE strictly separates reported status, sensor-confirmed telemetry, and administrator-verified ground truth.
                </p>

                {/* Scroll-linked Vertical Signal Meter */}
                <div className="mt-8 p-5 rounded-2xl bg-[#040F1A]/85 border border-cyan-500/20 space-y-4">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[#00D6C9] font-bold">NRIE INTELLIGENCE STACK</span>
                    <span className="text-slate-400">4 ACTIVE MODULES</span>
                  </div>
                  <div className="w-full h-1.5 bg-navy-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#00D6C9] via-[#29C9FF] to-[#1479D5] origin-left"
                      style={{ scaleX: pinnedLineScale }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Zero Hallucination Guarantee</span>
                    <Link
                      to="/dashboard"
                      className="text-[#29C9FF] hover:text-[#00D6C9] font-semibold inline-flex items-center gap-1"
                    >
                      Open Command Hub <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Right Progressive Intelligence Cards */}
            <div className="lg:col-span-7 space-y-6">
              {INTELLIGENCE_PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <ScrollReveal key={pillar.step} delay={idx * 0.06} direction="up">
                    <HoverDepthCard className="p-6 sm:p-7 rounded-3xl glass-card border border-cyan-500/20 space-y-3">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#00D6C9]/20 to-[#29C9FF]/20 border border-[#00D6C9]/35 text-[#00D6C9] flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#29C9FF]">
                              {pillar.tag}
                            </span>
                            <h3 className="text-lg sm:text-xl font-black text-white">
                              {pillar.title}
                            </h3>
                          </div>
                        </div>
                        <span className="text-2xl font-black font-mono text-navy-600 select-none">
                          {pillar.step}
                        </span>
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed">{pillar.detail}</p>
                    </HoverDepthCard>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 4: ANIMATED HOW-IT-WORKS JOURNEY
         ===================================================================== */}
      <section
        id="how-it-works"
        className="relative py-24 bg-[#0B2538] border-b border-navy-800/70 overflow-hidden"
      >
        <div className="absolute inset-0 bg-water-grid opacity-20 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <ScrollReveal className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-[#29C9FF]/10 border border-[#29C9FF]/30 text-[#29C9FF] text-xs font-mono font-bold uppercase tracking-wider">
              04 • Evidence Pipeline
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              From First Signal to Verified Flow
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              A closed-loop civic reliability protocol that transforms scattered reports into verified municipal action.
            </p>
          </ScrollReveal>

          <div className="relative">
            {/* Animated Desktop Connecting Beam */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-14 left-[12%] right-[12%] h-[2px] bg-navy-700 overflow-hidden"
            >
              <motion.div
                initial={reduced ? { scaleX: 1 } : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 1.2, ease: CINEMATIC_EASE }}
                className="h-full w-full origin-left bg-gradient-to-r from-[#00D6C9] via-[#29C9FF] to-emerald-400"
              />
            </div>

            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {JOURNEY_STEPS.map(step => {
                const Icon = step.icon;
                return (
                  <StaggerItem key={step.num}>
                    <HoverDepthCard className="h-full p-6 rounded-3xl bg-[#071A2B]/90 border border-cyan-500/20 flex flex-col justify-between space-y-5 shadow-xl relative z-10">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div
                            className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${step.color}`}
                          >
                            <Icon className="w-6 h-6" />
                          </div>
                          <span className="font-mono text-xs font-bold text-slate-500">
                            STEP {step.num}
                          </span>
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-white">{step.title}</h3>
                          <p className="text-xs font-mono text-[#00D6C9] mt-0.5">{step.subtitle}</p>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </HoverDepthCard>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </div>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 5: AI WATER RELIABILITY VISUALIZATION
         ===================================================================== */}
      <section
        id="reliability"
        className="relative py-24 bg-gradient-to-b from-[#0B2538] to-[#071A2B] border-b border-navy-800/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-[#00D6C9]/10 border border-[#00D6C9]/30 text-[#00D6C9] text-xs font-mono font-bold uppercase tracking-wider">
              05 • Interactive Scoring Simulator
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Explainable Water Reliability Intelligence
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              No black-box predictions. Inspect the exact mathematical factors driving every water point’s 0–100 reliability index.
            </p>
          </ScrollReveal>

          <ScrollReveal direction="scale">
            <ReliabilityScoreInteractive />
          </ScrollReveal>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 6: INTERACTIVE INDIA WATER NETWORK MAP
         ===================================================================== */}
      <section
        id="network"
        className="relative py-24 bg-[#071A2B] border-b border-navy-800/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-[#29C9FF]/10 border border-[#29C9FF]/30 text-[#29C9FF] text-xs font-mono font-bold uppercase tracking-wider">
              06 • Geospatial Architecture
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              From Mysuru Pilot to National Scale
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Connected directly to live Mysuru database records, engineered on stateless auto-scaling infrastructure ready for state and national corridors.
            </p>
          </ScrollReveal>

          <ScrollReveal direction="up">
            <IndiaWaterNetworkMap metrics={metrics} waterPoints={allWaterPoints} />
          </ScrollReveal>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 7: COMMUNITY WATER WATCH (LIVE MYSURU WATER POINTS)
         ===================================================================== */}
      <section
        id="community"
        className="relative py-24 bg-gradient-to-b from-[#071A2B] to-[#0B2538] border-b border-navy-800/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <ScrollReveal className="space-y-3 max-w-2xl">
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold uppercase tracking-wider">
                07 • Community Water Watch
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Live Monitored Drinking-Water Points in Mysuru
              </h2>
              <p className="text-sm sm:text-base text-slate-300">
                Real records fetched directly from the active NEERTRACE database. Citizens can verify water availability, find nearby operational taps, or file geotagged alerts in seconds.
              </p>
            </ScrollReveal>

            <ScrollReveal delay={0.1} className="flex flex-wrap gap-3">
              <Link
                to="/report"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 text-xs font-bold transition"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Report an Issue</span>
              </Link>
              <Link
                to="/water-points"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00D6C9]/15 hover:bg-[#00D6C9]/25 text-[#00D6C9] border border-[#00D6C9]/35 text-xs font-bold transition"
              >
                <span>View All Points</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </ScrollReveal>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[0, 1, 2, 3].map(i => (
                <SkeletonCard key={i} lines={3} />
              ))}
            </div>
          ) : (
            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {featuredPoints.map(wp => (
                <StaggerItem key={wp.id}>
                  <Link to={`/water-points/${wp.id}`} className="block h-full">
                    <HoverDepthCard className="h-full p-5 rounded-2xl glass-card flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-navy-950/90 text-[#29C9FF] border border-navy-700">
                            {wp.uniqueCode}
                          </span>
                          <StatusPill status={wp.status} size="sm" />
                        </div>
                        <h3 className="text-base font-bold text-white leading-snug line-clamp-2">
                          {wp.name}
                        </h3>
                        <p className="text-xs text-slate-400 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#00D6C9] shrink-0" />
                          <span>
                            Ward {wp.location.wardNumber}
                            {wp.location.wardName ? ` • ${wp.location.wardName}` : ''}
                          </span>
                        </p>
                      </div>

                      <div className="pt-3 border-t border-navy-800/90 flex items-center justify-between text-xs">
                        <span className="text-slate-400">NRIE Score</span>
                        <span
                          className={`font-mono font-black text-base ${
                            wp.reliabilityScore >= 80
                              ? 'text-[#00D6C9]'
                              : wp.reliabilityScore >= 50
                              ? 'text-amber-400'
                              : 'text-[#FF665C]'
                          }`}
                        >
                          {wp.reliabilityScore}/100
                        </span>
                      </div>
                    </HoverDepthCard>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 8: RESTORATION PROOF ANIMATION
         ===================================================================== */}
      <section
        id="restoration"
        className="relative py-24 bg-[#0B2538] border-b border-navy-800/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-purple-500/15 border border-purple-400/35 text-purple-300 text-xs font-mono font-bold uppercase tracking-wider">
              08 • Restoration Proof System
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Proof of Water, Not Proof of Paperwork
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Step through the 7-stage verification lifecycle that ensures every repaired drinking-water point is independently confirmed before resolution.
            </p>
          </ScrollReveal>

          <ScrollReveal direction="scale">
            <RestorationProofVisualizer />
          </ScrollReveal>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 9: IMPACT & LIVE PLATFORM ANALYTICS
         ===================================================================== */}
      <section
        id="impact"
        className="relative py-24 bg-gradient-to-b from-[#0B2538] via-[#071A2B] to-[#040F1A] border-b border-navy-800/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <ScrollReveal className="text-center max-w-3xl mx-auto space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-[#00D6C9]/10 border border-[#00D6C9]/30 text-[#00D6C9] text-xs font-mono font-bold uppercase tracking-wider">
              09 • Verified Platform Telemetry
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Measurable Civic Reliability & Architecture
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Live database counters from the active Mysuru pilot combined with production-grade multilingual AI and auto-scaling infrastructure.
            </p>
          </ScrollReveal>

          {/* Animated Real Database Counters */}
          <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <StaggerItem>
              <HoverDepthCard className="p-6 rounded-3xl glass-card text-center space-y-2">
                <Droplets className="w-6 h-6 text-[#00D6C9] mx-auto" />
                <div className="text-4xl font-black font-mono text-white">
                  <AnimatedCounter value={metrics?.totalWaterPoints ?? allWaterPoints.length} />
                </div>
                <div className="text-xs font-semibold text-slate-300">Registered Water Points</div>
                <div className="text-[10px] font-mono text-[#00D6C9]">LIVE DATABASE</div>
              </HoverDepthCard>
            </StaggerItem>

            <StaggerItem>
              <HoverDepthCard className="p-6 rounded-3xl glass-card text-center space-y-2">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                <div className="text-4xl font-black font-mono text-emerald-400">
                  <AnimatedCounter
                    value={
                      metrics?.operationalPoints ??
                      allWaterPoints.filter(w => w.status === 'OPERATIONAL').length
                    }
                  />
                </div>
                <div className="text-xs font-semibold text-slate-300">Verified Operational</div>
                <div className="text-[10px] font-mono text-emerald-400">CONFIRMED FLOW</div>
              </HoverDepthCard>
            </StaggerItem>

            <StaggerItem>
              <HoverDepthCard className="p-6 rounded-3xl glass-card text-center space-y-2">
                <Activity className="w-6 h-6 text-[#29C9FF] mx-auto" />
                <div className="text-4xl font-black font-mono text-[#29C9FF]">
                  <AnimatedCounter value={metrics?.systemReliabilityIndex ?? 85} suffix="/100" />
                </div>
                <div className="text-xs font-semibold text-slate-300">Mean NRIE Reliability</div>
                <div className="text-[10px] font-mono text-[#29C9FF]">COMPUTED SCORE</div>
              </HoverDepthCard>
            </StaggerItem>

            <StaggerItem>
              <HoverDepthCard className="p-6 rounded-3xl glass-card text-center space-y-2">
                <Globe2 className="w-6 h-6 text-sky-300 mx-auto" />
                <div className="text-4xl font-black font-mono text-white">
                  <AnimatedCounter value={35} />
                </div>
                <div className="text-xs font-semibold text-slate-300">Supported Languages</div>
                <div className="text-[10px] font-mono text-sky-300">23 INDIAN + 12 GLOBAL</div>
              </HoverDepthCard>
            </StaggerItem>
          </StaggerContainer>

          {/* Engineering & Cloud Reliability Highlights */}
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StaggerItem>
              <HoverDepthCard className="h-full p-6 rounded-2xl bg-[#071A2B]/85 border border-cyan-500/20 space-y-3">
                <Server className="w-6 h-6 text-[#00D6C9]" />
                <h3 className="text-base font-bold text-white">Auto-Scaling Cloud Architecture</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Stateless Express API instances with non-blocking atomic persistence, sliding-window rate limiting, idempotency protection, and Cloud Run horizontal concurrency.
                </p>
              </HoverDepthCard>
            </StaggerItem>

            <StaggerItem>
              <HoverDepthCard className="h-full p-6 rounded-2xl bg-[#071A2B]/85 border border-cyan-500/20 space-y-3">
                <Users className="w-6 h-6 text-[#29C9FF]" />
                <h3 className="text-base font-bold text-white">Role-Based Civic Governance</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Dedicated experiences for Citizens, Field Technicians, Operations Managers, and Municipal Auditors with JWT authentication and full audit trails.
                </p>
              </HoverDepthCard>
            </StaggerItem>

            <StaggerItem>
              <HoverDepthCard className="h-full p-6 rounded-2xl bg-[#071A2B]/85 border border-cyan-500/20 space-y-3">
                <Sparkles className="w-6 h-6 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Voice & RTL Accessibility</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Full speech-to-text, text-to-speech, and right-to-left (Urdu/Arabic) layout support so every resident can check nearby water access effortlessly.
                </p>
              </HoverDepthCard>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 10: FINAL CINEMATIC CALL-TO-ACTION
         ===================================================================== */}
      <section className="relative py-28 bg-[#040F1A] overflow-hidden">
        <FloatingWaterParticles count={14} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[360px] rounded-full bg-gradient-to-r from-[#00D6C9]/20 via-[#29C9FF]/15 to-[#1479D5]/20 blur-[120px] pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-7">
          <ScrollReveal direction="scale">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#00D6C9]/10 border border-[#00D6C9]/30 text-[#00D6C9] text-xs font-mono font-bold uppercase tracking-wider mb-4">
              <Droplets className="w-3.5 h-3.5" />
              <span>Ready to Inspect Live Telemetry</span>
            </div>
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight">
              Experience Evidence-Driven Water Intelligence Today
            </h2>
            <p className="text-sm sm:text-lg text-slate-300 max-w-2xl mx-auto mt-4 leading-relaxed">
              Explore live Mysuru water points on the interactive map, inspect the operations command center, or speak directly with NEERTRACE AI in your regional language.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-8">
              <motion.div
                whileHover={reduced ? undefined : { y: -2, scale: 1.02 }}
                whileTap={reduced ? undefined : { scale: 0.98 }}
              >
                <Link
                  to="/map"
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-[#00D6C9] via-[#29C9FF] to-[#1479D5] text-[#040F1A] font-black text-sm shadow-[0_14px_38px_-10px_rgba(0,214,201,0.55)] hover:brightness-110 transition"
                >
                  <MapPin className="w-4 h-4 stroke-[2.5]" />
                  <span>Launch Interactive Map</span>
                </Link>
              </motion.div>

              <motion.div
                whileHover={reduced ? undefined : { y: -2 }}
                whileTap={reduced ? undefined : { scale: 0.98 }}
              >
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-[#0B2538] hover:bg-[#13354E] text-white font-bold text-sm border border-cyan-500/30 hover:border-[#00D6C9]/60 transition"
                >
                  <span>Open Operations Dashboard</span>
                  <ArrowRight className="w-4 h-4 text-[#00D6C9]" />
                </Link>
              </motion.div>

              <motion.div
                whileHover={reduced ? undefined : { y: -2 }}
                whileTap={reduced ? undefined : { scale: 0.98 }}
              >
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-transparent hover:bg-[#0B2538]/70 text-cyan-300 font-bold text-sm border border-navy-700 hover:border-cyan-500/40 transition"
                >
                  <span>Sign In / Switch Role</span>
                </Link>
              </motion.div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
};
