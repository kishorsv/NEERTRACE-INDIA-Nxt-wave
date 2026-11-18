import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Droplets,
  MapPin,
  LayoutDashboard,
  FileSpreadsheet,
  AlertCircle,
  Wrench,
  ShieldCheck,
  BarChart3,
  Menu,
  X,
  LogOut,
  Radio,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { DemoRoleSwitcher } from './DemoRoleSwitcher';
import { NotificationDrawer } from './NotificationDrawer';
import { LanguageSelector } from './LanguageSelector';
import { CINEMATIC_EASE } from './motion/MotionPrimitives';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { to: '/', label: t('nav.home'), icon: Droplets, public: true },
    { to: '/map', label: t('nav.map'), icon: MapPin, public: true },
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard, public: true },
    { to: '/water-points', label: t('nav.waterPoints'), icon: FileSpreadsheet, public: true },
    { to: '/report', label: t('nav.report'), icon: AlertCircle, public: true },
    { to: '/assistant', label: t('nav.assistant'), icon: Sparkles, public: true, highlight: true },
    {
      to: '/field',
      label: t('nav.fieldWorker'),
      icon: Wrench,
      roles: ['FIELD_WORKER', 'OPERATIONS_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/governance',
      label: t('nav.governance'),
      icon: ShieldCheck,
      roles: ['OPERATIONS_MANAGER', 'SUPER_ADMIN']
    },
    { to: '/analytics', label: t('nav.analytics'), icon: BarChart3, public: true }
  ];

  const visibleLinks = navLinks.filter(link => {
    if (link.public) return true;
    if (!user) return false;
    return link.roles?.includes(user.role);
  });

  const isActive = (path: string) => {
    if (path === '/' && location.pathname !== '/') return false;
    return location.pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-navy-700/80 bg-[#071A2B]/95 backdrop-blur-xl shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-[#00D6C9] to-[#29C9FF] text-navy-950 shadow-md shadow-cyan-500/20 group-hover:scale-105 transition-transform">
              <Droplets className="w-6 h-6 stroke-[2.4]" />
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-[#071A2B] animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold tracking-tight text-white text-lg font-mono">
                  NEERTRACE
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  INDIA
                </span>
              </div>
              <div className="text-[10px] text-slate-400 font-medium tracking-tight">
                {t('nav.pilotBadge')}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {visibleLinks.map(({ to, label, icon: Icon, highlight }: any) => {
              const active = isActive(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    active
                      ? 'text-[#00D6C9]'
                      : highlight
                      ? 'bg-gradient-to-r from-[#00D6C9]/15 to-[#29C9FF]/15 text-cyan-200 border border-cyan-500/30 hover:bg-cyan-500/25'
                      : 'text-slate-300 hover:text-white hover:bg-navy-800/70'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#00D6C9]/15 border border-[#00D6C9]/35 -z-10 shadow-[0_0_16px_rgba(0,214,201,0.18)]"
                    />
                  )}
                  <Icon className={`w-3.5 h-3.5 ${highlight ? 'text-[#29C9FF]' : ''}`} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Header Controls */}
          <div className="hidden sm:flex items-center gap-2.5">
            {/* Global Language Selector */}
            <LanguageSelector />

            {/* Live stream status badge */}
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-[10px] text-emerald-400 font-medium">
              <Radio className="w-3 h-3 animate-pulse" />
              <span>LIVE FEED</span>
            </div>

            {/* Demo Role Switcher */}
            <DemoRoleSwitcher />

            {/* Notification Drawer */}
            <NotificationDrawer />

            {/* User Profile / Logout */}
            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-navy-700">
                <div className="text-right hidden md:block">
                  <div className="text-xs font-bold text-slate-200 truncate max-w-[130px]">
                    {user.name.split(' ')[0]}
                  </div>
                  <div className="text-[10px] font-mono text-aqua-400 capitalize">
                    {user.role.toLowerCase().replace(/_/g, ' ')}
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="p-2 rounded-xl bg-navy-800/80 hover:bg-rose-950/60 hover:text-rose-400 text-slate-400 border border-navy-700 transition"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-lg bg-aqua-500 hover:bg-aqua-400 text-navy-950 font-bold text-xs transition"
              >
                {t('nav.login')}
              </Link>
            )}
          </div>

          {/* Mobile hamburger button */}
          <div className="flex items-center gap-2 lg:hidden">
            <LanguageSelector compact />
            <NotificationDrawer />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-navy-800 text-slate-300 hover:text-white border border-navy-700"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: CINEMATIC_EASE }}
            className="lg:hidden overflow-hidden border-t border-navy-800 bg-[#040F1A]/95 backdrop-blur-xl px-4 pt-3 pb-6 space-y-3"
          >
            <div className="pb-3 border-b border-navy-800 flex items-center justify-between">
              <DemoRoleSwitcher />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {visibleLinks.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition ${
                    isActive(to)
                      ? 'bg-[#00D6C9] text-[#071A2B] font-bold shadow-md shadow-[#00D6C9]/25'
                      : 'bg-navy-900 text-slate-300 hover:bg-navy-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
