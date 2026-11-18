import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  Search,
  Plus,
  Filter,
  MapPin,
  Clock,
  ShieldCheck,
  ChevronRight,
  X,
  Check
} from 'lucide-react';
import { api } from '../api/client';
import { WaterPoint, MYSURU_PILOT_CONFIG } from '@neertrace/shared';
import { StatusPill } from '../components/StatusPill';
import { ScoreBadge } from '../components/ScoreBadge';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  StaggerContainer,
  StaggerItem,
  HoverDepthCard,
  SkeletonCard,
  CINEMATIC_EASE
} from '../components/motion/MotionPrimitives';

export const WaterPointsPage: React.FC = () => {
  const { user } = useAuth();
  const [points, setPoints] = useState<WaterPoint[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [wardFilter, setWardFilter] = useState<number | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New Water Point form state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('STANDPOST_TAP');
  const [newAddress, setNewAddress] = useState('');
  const [newWard, setNewWard] = useState(1);
  const [newLat, setNewLat] = useState('12.3050');
  const [newLng, setNewLng] = useState('76.6550');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadPoints = async () => {
    try {
      setLoading(true);
      const res = await api.waterPoints.getAll({
        search: search || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        ward: wardFilter !== 'ALL' ? wardFilter : undefined
      });
      setPoints(res.data);
    } catch (err) {
      console.error('Failed to load points:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPoints();
  }, [statusFilter, wardFilter]);

  const handleCreatePoint = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      setIsSubmitting(true);
      await api.waterPoints.create({
        name: newName,
        category: newCategory as any,
        location: {
          latitude: parseFloat(newLat),
          longitude: parseFloat(newLng),
          address: newAddress,
          wardNumber: newWard,
          wardName: MYSURU_PILOT_CONFIG.wards.find(w => w.number === newWard)?.name || `Ward ${newWard}`
        },
        schedule: { is24x7: true }
      });
      setIsModalOpen(false);
      setNewName('');
      setNewAddress('');
      loadPoints();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create water point.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const canCreate = user?.role === 'OPERATIONS_MANAGER' || user?.role === 'SUPER_ADMIN';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-navy-800">
        <div>
          <div className="flex items-center gap-2">
            <Droplets className="w-6 h-6 text-aqua-400" />
            <h1 className="text-2xl font-extrabold text-white">Water Point Management</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Registered public drinking-water infrastructure catalog in Mysuru, Karnataka
          </p>
        </div>

        {canCreate && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-aqua-500 hover:bg-aqua-400 text-navy-950 font-bold text-xs transition shadow-lg shadow-aqua-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Register Water Point</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-navy-800/80 border border-navy-700">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by code, name, address..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadPoints()}
              className="bg-navy-950 border border-navy-700 text-xs text-white pl-9 pr-3 py-2 rounded-xl focus:outline-none focus:border-aqua-400 w-56 sm:w-64"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-navy-950 border border-navy-700 text-xs text-white px-3 py-2 rounded-xl focus:outline-none focus:border-aqua-400"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPERATIONAL">Operational</option>
            <option value="DEGRADED">Degraded</option>
            <option value="UNAVAILABLE">Unavailable</option>
            <option value="MAINTENANCE">Maintenance</option>
          </select>

          {/* Ward Filter */}
          <select
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
            className="bg-navy-950 border border-navy-700 text-xs text-white px-3 py-2 rounded-xl focus:outline-none focus:border-aqua-400"
          >
            <option value="ALL">All 15 Wards</option>
            {MYSURU_PILOT_CONFIG.wards.map(w => (
              <option key={w.number} value={w.number}>
                Ward {w.number}: {w.name}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-400">
          Showing <span className="font-bold text-white">{points.length}</span> verified points
        </div>
      </div>

      {/* Grid of Water Points */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <SkeletonCard key={i} lines={4} />
          ))}
        </div>
      ) : (
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {points.map(wp => (
            <StaggerItem key={wp.id}>
              <HoverDepthCard className="h-full p-5 rounded-2xl glass-card flex flex-col justify-between space-y-4 group">
                <div className="space-y-3">
                  {/* Header Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-[#00D6C9] font-bold bg-[#040F1A] px-2 py-0.5 rounded border border-navy-800">
                      {wp.uniqueCode}
                    </span>
                    <StatusPill status={wp.status} size="sm" />
                  </div>

                  {/* Title & Location */}
                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-[#00D6C9] transition">
                      {wp.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#00D6C9] shrink-0" />
                      <span>Ward {wp.location.wardNumber || 'General'} • {wp.location.address || 'Mysuru'}</span>
                    </p>
                  </div>

                  {/* Reliability Score Block */}
                  <div className="p-3 rounded-xl bg-[#040F1A]/85 border border-navy-700/80 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">NRIE Reliability</div>
                      <div className="text-[11px] text-slate-300">Evidence Count: {wp.evidenceCount}</div>
                    </div>
                    <ScoreBadge score={wp.reliabilityScore} confidenceLevel={wp.confidenceLevel} size="sm" />
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="pt-3 border-t border-navy-700/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400 text-[11px]">
                    {wp.sensorInstalled ? '📡 IoT Sensor Online' : '👥 Citizen Verified'}
                  </span>

                  <Link
                    to={`/water-points/${wp.id}`}
                    className="flex items-center gap-1 text-[#00D6C9] hover:text-[#29C9FF] font-bold transition"
                  >
                    <span>Audit Breakdown</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </HoverDepthCard>
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}

      {/* Modal: Register Water Point */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.24, ease: CINEMATIC_EASE }}
              className="w-full max-w-lg rounded-3xl bg-[#071A2B] border border-[#00D6C9]/30 p-6 space-y-5 shadow-2xl"
            >
            <div className="flex items-center justify-between pb-3 border-b border-navy-800">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-aqua-400" />
                <h3 className="text-base font-bold text-white">Register Public Water Point</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-navy-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreatePoint} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Water Point Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Saraswathipuram 2nd Main RO Kiosk"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-navy-950 border border-navy-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-aqua-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-navy-950 border border-navy-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-aqua-400"
                  >
                    <option value="STANDPOST_TAP">Standpost Tap</option>
                    <option value="COMMUNITY_RO_KIOSK">Community RO Kiosk</option>
                    <option value="PUBLIC_BOREWELL">Public Borewell</option>
                    <option value="WATER_ATM">Water ATM</option>
                    <option value="OVERHEAD_TANK_OUTLET">Overhead Tank Outlet</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Mysuru Ward</label>
                  <select
                    value={newWard}
                    onChange={(e) => setNewWard(Number(e.target.value))}
                    className="w-full bg-navy-950 border border-navy-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-aqua-400"
                  >
                    {MYSURU_PILOT_CONFIG.wards.map(w => (
                      <option key={w.number} value={w.number}>
                        Ward {w.number}: {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Physical Address / Landmark</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Near Fire Station, 1st Main Road"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full bg-navy-950 border border-navy-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-aqua-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newLat}
                    onChange={(e) => setNewLat(e.target.value)}
                    className="w-full bg-navy-950 border border-navy-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-aqua-400 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newLng}
                    onChange={(e) => setNewLng(e.target.value)}
                    className="w-full bg-navy-950 border border-navy-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-aqua-400 font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-navy-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-aqua-500 hover:bg-aqua-400 text-navy-950 font-bold shadow-md shadow-aqua-500/20 disabled:opacity-50"
                >
                  {isSubmitting ? 'Registering...' : 'Register Point'}
                </button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
