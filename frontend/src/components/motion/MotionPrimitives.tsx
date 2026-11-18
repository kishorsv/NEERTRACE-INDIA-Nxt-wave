import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useInView,
  useScroll,
  useSpring,
  useReducedMotion,
  animate,
  HTMLMotionProps
} from 'framer-motion';

export const CINEMATIC_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Global ultra-thin Aqua -> Electric Cyan scroll progress bar pinned to top
 */
export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001
  });
  const reduced = useReducedMotion();

  if (reduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] z-50 origin-left pointer-events-none bg-gradient-to-r from-[#00D6C9] via-[#29C9FF] to-[#1479D5] shadow-[0_0_12px_rgba(0,214,201,0.8)]"
      style={{ scaleX }}
    />
  );
};

/**
 * Seamless route/page transition wrapper
 */
export const PageTransition: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
      transition={{ duration: reduced ? 0 : 0.28, ease: CINEMATIC_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Staggered word-by-word cinematic text reveal
 */
export const StaggerWords: React.FC<{
  text: string;
  className?: string;
  wordClassName?: string;
  highlightWords?: string[];
  highlightClassName?: string;
  delay?: number;
}> = ({
  text,
  className = '',
  wordClassName = '',
  highlightWords = [],
  highlightClassName = 'text-transparent bg-clip-text bg-gradient-to-r from-[#00D6C9] via-[#29C9FF] to-[#7CE8FF]',
  delay = 0.08
}) => {
  const reduced = useReducedMotion();
  const words = text.split(' ');

  if (reduced) {
    return (
      <span className={className}>
        {words.map((word, idx) => {
          const isHighlight = highlightWords.some(hw => word.toLowerCase().includes(hw.toLowerCase()));
          return (
            <span key={idx} className={`${wordClassName} ${isHighlight ? highlightClassName : ''}`}>
              {word}{idx < words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </span>
    );
  }

  return (
    <motion.span
      className={`inline-block ${className}`}
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.065,
            delayChildren: delay
          }
        }
      }}
    >
      {words.map((word, idx) => {
        const isHighlight = highlightWords.some(hw => word.toLowerCase().includes(hw.toLowerCase()));
        return (
          <span key={idx} className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0 pb-[0.06em]">
            <motion.span
              className={`inline-block ${wordClassName} ${isHighlight ? highlightClassName : ''}`}
              variants={{
                hidden: { y: '105%', opacity: 0 },
                visible: {
                  y: '0%',
                  opacity: 1,
                  transition: { duration: 0.65, ease: CINEMATIC_EASE }
                }
              }}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </motion.span>
  );
};

/**
 * Scroll-triggered reveal container (GPU transform + opacity only)
 */
interface ScrollRevealProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  direction?: 'up' | 'down' | 'left' | 'right' | 'scale' | 'none';
  delay?: number;
  duration?: number;
  distance?: number;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  direction = 'up',
  delay = 0,
  duration = 0.6,
  distance = 28,
  className = '',
  ...rest
}) => {
  const reduced = useReducedMotion();

  const offsets = {
    up: { y: distance, x: 0, scale: 1 },
    down: { y: -distance, x: 0, scale: 1 },
    left: { x: distance, y: 0, scale: 1 },
    right: { x: -distance, y: 0, scale: 1 },
    scale: { x: 0, y: 12, scale: 0.96 },
    none: { x: 0, y: 0, scale: 1 }
  }[direction];

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, ...offsets }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration, delay, ease: CINEMATIC_EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
};

/**
 * Orchestrated staggered grid/list reveal
 */
export const StaggerContainer: React.FC<{
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}> = ({ children, className = '', staggerDelay = 0.08 }) => {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: staggerDelay }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 22 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.52, ease: CINEMATIC_EASE }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Animated number counter triggered on viewport entry
 */
export const AnimatedCounter: React.FC<{
  value: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  decimals?: number;
  className?: string;
}> = ({ value, suffix = '', prefix = '', duration = 1.2, decimals = 0, className = '' }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.3 });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (!isInView) return;
    if (reduced) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: CINEMATIC_EASE,
      onUpdate: latest => setDisplay(latest)
    });
    return () => controls.stop();
  }, [isInView, value, duration, reduced]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

/**
 * Interactive card with refined hover elevation & tactile press
 */
interface HoverDepthCardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
}

export const HoverDepthCard: React.FC<HoverDepthCardProps> = ({
  children,
  className = '',
  ...rest
}) => {
  const reduced = useReducedMotion();

  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -4, transition: { duration: 0.22, ease: CINEMATIC_EASE } }}
      whileTap={reduced ? undefined : { scale: 0.992 }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
};

/**
 * Lightweight GPU-accelerated ambient floating water particles
 * Automatically reduces count on mobile and pauses when offscreen or reduced-motion.
 */
export const FloatingWaterParticles: React.FC<{
  count?: number;
  className?: string;
}> = ({ count = 20, className = '' }) => {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (reduced) return null;

  const actualCount = isMobile ? Math.min(8, Math.ceil(count / 2.5)) : count;
  const particles = Array.from({ length: actualCount }, (_, i) => {
    // Deterministic pseudo-random distribution to avoid hydration/re-render jitter
    const left = ((i * 37 + 13) % 94) + 3;
    const top = ((i * 53 + 7) % 90) + 5;
    const size = (i % 4) * 1.5 + 2.5;
    const dur = 6 + (i % 5) * 2.2;
    const delay = (i % 7) * 0.6;
    const isAqua = i % 2 === 0;
    return { id: i, left, top, size, dur, delay, isAqua };
  });

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}
    >
      {isVisible &&
        particles.map(p => (
          <motion.span
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: p.size,
              height: p.size,
              backgroundColor: p.isAqua ? '#00D6C9' : '#29C9FF',
              boxShadow: p.isAqua
                ? '0 0 10px rgba(0, 214, 201, 0.7)'
                : '0 0 12px rgba(41, 201, 255, 0.7)'
            }}
            animate={{
              y: [0, -28, 0],
              x: [0, p.id % 2 === 0 ? 10 : -10, 0],
              opacity: [0.18, 0.75, 0.18],
              scale: [0.85, 1.25, 0.85]
            }}
            transition={{
              duration: p.dur,
              delay: p.delay,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
          />
        ))}
    </div>
  );
};

/**
 * Branded Skeleton Loading Block & Water Ripple Loader
 */
export const SkeletonCard: React.FC<{ className?: string; lines?: number }> = ({
  className = '',
  lines = 3
}) => (
  <div className={`rounded-2xl bg-[#0B2538]/70 border border-cyan-500/15 p-5 space-y-3 ${className}`}>
    <div className="h-4 w-1/3 rounded-md skeleton-shimmer" />
    {Array.from({ length: lines }).map((_, idx) => (
      <div
        key={idx}
        className={`h-3 rounded-md skeleton-shimmer ${idx === lines - 1 ? 'w-2/3' : 'w-full'}`}
      />
    ))}
  </div>
);

export const WaterLoader: React.FC<{ label?: string }> = ({ label = 'Syncing water telemetry...' }) => (
  <div className="flex flex-col items-center justify-center py-12 gap-4">
    <div className="relative w-14 h-14 flex items-center justify-center">
      <span className="absolute inset-0 rounded-full border-2 border-[#00D6C9]/40 animate-liquid-pulse" />
      <span
        className="absolute inset-0 rounded-full border-2 border-[#29C9FF]/30 animate-liquid-pulse"
        style={{ animationDelay: '0.9s' }}
      />
      <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#00D6C9] to-[#29C9FF] shadow-[0_0_20px_rgba(0,214,201,0.6)]" />
    </div>
    <p className="text-xs font-mono text-cyan-300/80 tracking-wider uppercase">{label}</p>
  </div>
);
