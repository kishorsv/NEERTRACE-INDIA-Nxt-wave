import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Droplets,
  Lock,
  Mail,
  User,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  UserCheck,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  MapPin,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { UserRole } from '@neertrace/shared';
import { LanguageSelector } from '../components/LanguageSelector';
import { FloatingWaterParticles } from '../components/motion/MotionPrimitives';

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('CITIZEN');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRegisterMode) {
        await register({ email, password, name, role });
      } else {
        await login(email, password);
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string, demoPass: string) => {
    setError(null);
    setLoading(true);
    try {
      await login(demoEmail, demoPass);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    {
      title: 'Super Administrator',
      email: 'admin@neertrace.gov.in',
      pass: 'Admin@123',
      role: 'SUPER_ADMIN',
      icon: ShieldAlert,
      color: 'border-rose-500/30 text-rose-300 hover:border-rose-500/60 bg-rose-950/20',
      badge: 'Admin'
    },
    {
      title: 'Operations Manager',
      email: 'ops@neertrace.gov.in',
      pass: 'Ops@123',
      role: 'OPERATIONS_MANAGER',
      icon: ShieldCheck,
      color: 'border-cyan-500/30 text-cyan-300 hover:border-cyan-500/60 bg-cyan-950/20',
      badge: 'Ops'
    },
    {
      title: 'Field Worker (Zone 1)',
      email: 'ramesh.field@neertrace.gov.in',
      pass: 'Worker@123',
      role: 'FIELD_WORKER',
      icon: Wrench,
      color: 'border-amber-500/30 text-amber-300 hover:border-amber-500/60 bg-amber-950/20',
      badge: 'Technician'
    },
    {
      title: 'Civic Citizen',
      email: 'ananya.citizen@gmail.com',
      pass: 'Citizen@123',
      role: 'CITIZEN',
      icon: UserCheck,
      color: 'border-emerald-500/30 text-emerald-300 hover:border-emerald-500/60 bg-emerald-950/20',
      badge: 'Citizen'
    }
  ];

  return (
    <div className="min-h-[calc(100vh-64px)] grid grid-cols-1 lg:grid-cols-12 bg-navy-950">
      
      {/* =========================================================================
          LEFT SIDE: BRAND IDENTITY & PROJECT VALUES
          ========================================================================= */}
      <div className="lg:col-span-5 bg-gradient-to-br from-[#0B2538] via-navy-900 to-[#071A2B] p-8 md:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-navy-800 relative overflow-hidden">
        {/* Background Subtle Water Mesh & Floating Particles */}
        <div className="absolute inset-0 bg-water-grid opacity-30 pointer-events-none" />
        <FloatingWaterParticles count={12} />
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-aqua-400/10 blur-3xl pointer-events-none" />

        {/* Top Header */}
        <div className="relative z-10 space-y-4">
          <Link to="/" className="inline-flex items-center gap-3 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-aqua-400 to-cyan-500 flex items-center justify-center text-navy-950 shadow-lg shadow-cyan-500/25 group-hover:scale-105 transition-transform">
              <Droplets className="w-7 h-7 stroke-[2.2]" />
            </div>
            <div>
              <div className="font-black text-xl text-white font-mono tracking-tight">
                NEERTRACE <span className="text-cyan-400">INDIA</span>
              </div>
              <div className="text-[11px] text-slate-300 font-medium">
                Pilot: Mysuru, Karnataka
              </div>
            </div>
          </Link>

          <div className="pt-6">
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
              Every Drop. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-aqua-400 to-cyan-300">
                Every Signal.
              </span>{' '}
              Every Community.
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
              India's first multi-signal civic infrastructure reliability engine. Detects disruptions, validates ground evidence, and verifies physical restoration.
            </p>
          </div>
        </div>

        {/* Core Architectural Pillars */}
        <div className="relative z-10 py-8 space-y-3">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-navy-950/60 border border-navy-700/60 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-200"><strong>Multi-Signal Corroboration:</strong> Eliminates fake alerts</span>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-navy-950/60 border border-navy-700/60 text-xs">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-slate-200"><strong>0–100 Water Reliability Score:</strong> Real-time decay formula</span>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-navy-950/60 border border-navy-700/60 text-xs">
            <CheckCircle2 className="w-4 h-4 text-aqua-400 shrink-0" />
            <span className="text-slate-200"><strong>Restoration Proof Engine:</strong> Prevents premature ticket closure</span>
          </div>
        </div>

        {/* Footer Meta */}
        <div className="relative z-10 text-[11px] text-slate-400 border-t border-navy-700/60 pt-4 flex items-center justify-between">
          <span>Active Pilot: Wards 1 to 15, Mysuru</span>
          <span className="text-cyan-400 font-mono">AWS & Cloud Run</span>
        </div>
      </div>

      {/* =========================================================================
          RIGHT SIDE: CLEAN AUTHENTICATION CARD & DEMO ROLES
          ========================================================================= */}
      <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center max-w-xl mx-auto w-full space-y-8">
        
        {/* Top Language & Mode Toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {isRegisterMode ? 'New User Registration' : 'Account Sign In'}
            </span>
          </div>
          <LanguageSelector compact />
        </div>

        {/* 1-Click Demo Evaluation Personas */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              1-Click Demo Personas
            </span>
            <span className="text-[10px] text-cyan-400 font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30">
              Instant Access for Judges
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {demoAccounts.map(({ title, email: dEmail, pass, icon: Icon, color, badge }) => (
              <button
                key={dEmail}
                type="button"
                onClick={() => handleQuickDemoLogin(dEmail, pass)}
                className={`p-3 rounded-2xl border text-left transition hover:scale-[1.01] flex items-center justify-between cursor-pointer ${color}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="truncate">
                    <div className="font-bold text-xs truncate">{badge}</div>
                    <div className="text-[10px] opacity-75 font-mono truncate">{dEmail.split('@')[0]}</div>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 opacity-60" />
              </button>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-navy-800" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-wider text-slate-400">
            <span className="bg-navy-950 px-3">or continue with credentials</span>
          </div>
        </div>

        {/* Manual Form */}
        <div className="p-6 rounded-3xl bg-navy-900/90 border border-navy-700/80 shadow-2xl space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {isRegisterMode && (
              <div>
                <label className="block text-slate-300 font-bold mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-navy-950 border border-navy-700 rounded-xl pl-10 pr-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-slate-300 font-bold mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  placeholder="name@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-navy-950 border border-navy-700 rounded-xl pl-10 pr-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-navy-950 border border-navy-700 rounded-xl pl-10 pr-10 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-aqua-400 to-cyan-400 hover:from-aqua-300 hover:to-cyan-300 text-navy-950 font-black text-xs shadow-lg shadow-cyan-500/20 transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Authenticating...' : isRegisterMode ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <div className="pt-2 text-center text-[11px]">
            <button
              type="button"
              onClick={() => setIsRegisterMode(!isRegisterMode)}
              className="text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
            >
              {isRegisterMode ? 'Already registered? Sign in here' : "Don't have an account? Register as Citizen"}
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
