import React from 'react';

export const WaterSphereFallback: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`relative w-full h-full flex items-center justify-center select-none ${className}`}
      aria-label="NEERTRACE 3D Water Intelligence Visualization"
    >
      {/* Ambient Outer Aura */}
      <div className="absolute w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-gradient-to-tr from-[#00D6C9]/25 via-[#29C9FF]/20 to-[#1479D5]/25 blur-3xl animate-pulse-subtle" />

      {/* Outer Orbital Ring */}
      <svg
        viewBox="0 0 400 400"
        className="w-full h-full max-w-[440px] max-h-[440px] drop-shadow-[0_0_40px_rgba(0,214,201,0.28)]"
      >
        <defs>
          <radialGradient id="waterCoreGrad" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#7CE8FF" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#00D6C9" stopOpacity="0.72" />
            <stop offset="65%" stopColor="#1479D5" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#071A2B" stopOpacity="0.95" />
          </radialGradient>
          <radialGradient id="specularRim" cx="50%" cy="50%" r="50%">
            <stop offset="75%" stopColor="#00D6C9" stopOpacity="0" />
            <stop offset="94%" stopColor="#29C9FF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#F7FBFF" stopOpacity="0.8" />
          </radialGradient>
          <linearGradient id="orbitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00D6C9" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#29C9FF" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#1479D5" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Orbital Telemetry Rings */}
        <ellipse
          cx="200"
          cy="200"
          rx="168"
          ry="64"
          fill="none"
          stroke="url(#orbitGrad)"
          strokeWidth="1.2"
          strokeDasharray="6 6"
          transform="rotate(-22 200 200)"
          className="animate-signal-dash"
        />
        <ellipse
          cx="200"
          cy="200"
          rx="156"
          ry="58"
          fill="none"
          stroke="#29C9FF"
          strokeOpacity="0.35"
          strokeWidth="1"
          transform="rotate(28 200 200)"
        />

        {/* Core Translucent Liquid Sphere */}
        <circle cx="200" cy="200" r="108" fill="url(#waterCoreGrad)" />
        <circle cx="200" cy="200" r="108" fill="url(#specularRim)" />

        {/* Subtle Inner Wave Lines */}
        <path
          d="M 102 206 Q 150 184 200 204 T 298 198"
          fill="none"
          stroke="#F7FBFF"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <path
          d="M 110 226 Q 160 210 205 224 T 292 218"
          fill="none"
          stroke="#00D6C9"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Glowing Telemetry Nodes */}
        <circle cx="136" cy="146" r="4.5" fill="#00D6C9" />
        <circle cx="268" cy="176" r="4" fill="#29C9FF" />
        <circle cx="230" cy="252" r="5" fill="#7CE8FF" />
        <circle cx="348" cy="144" r="3.5" fill="#00D6C9" />
        <circle cx="62" cy="248" r="3.5" fill="#29C9FF" />

        {/* Connection Filaments */}
        <line x1="136" y1="146" x2="268" y2="176" stroke="#7CE8FF" strokeOpacity="0.35" strokeWidth="1" />
        <line x1="268" y1="176" x2="230" y2="252" stroke="#00D6C9" strokeOpacity="0.4" strokeWidth="1" />
        <line x1="230" y1="252" x2="136" y2="146" stroke="#29C9FF" strokeOpacity="0.3" strokeWidth="1" />
      </svg>
    </div>
  );
};
