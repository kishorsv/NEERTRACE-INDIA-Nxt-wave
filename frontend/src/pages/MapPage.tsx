import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Search,
  Filter,
  Navigation,
  Clock,
  Droplets,
  ExternalLink,
  AlertTriangle,
  RefreshCw,
  Compass
} from 'lucide-react';
import { api } from '../api/client';
import { WaterPoint, MYSURU_PILOT_CONFIG } from '@neertrace/shared';
import { MapComponent } from '../components/MapComponent';
import { StatusPill } from '../components/StatusPill';
import { ScoreBadge } from '../components/ScoreBadge';

export const MapPage: React.FC = () => {
  const [waterPoints, setWaterPoints] = useState<WaterPoint[]>([]);
  const [selectedPoint, setSelectedPoint] = useState<WaterPoint | null>(null);
  const [alternatives, setAlternatives] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [wardFilter, setWardFilter] = useState<number | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);

  const fetchPoints = async () => {
    try {
      setLoading(true);
      const res = await api.waterPoints.getAll({
        search: search || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        ward: wardFilter !== 'ALL' ? wardFilter : undefined
      });
      setWaterPoints(res.data);
      if (res.data.length > 0 && !selectedPoint) {
        setSelectedPoint(res.data[0]);
      }
    } catch (err) {
      console.error('Failed to load water points for map:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPoints();
  }, [statusFilter, wardFilter]);

  // When selected point changes, fetch nearby verified alternatives if degraded or unavailable
  useEffect(() => {
    if (selectedPoint) {
      api.waterPoints.getAlternatives(selectedPoint.id)
        .then(res => setAlternatives(res.data))
        .catch(err => {
          console.warn('Could not fetch alternatives:', err);
          setAlternatives([]);
        });
    }
  }, [selectedPoint]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl bg-navy-800/80 border border-navy-700">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-aqua-400" />
            <h1 className="text-xl font-extrabold text-white">Live Geospatial Intelligence Map</h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Mysuru Urban Pilot • 15 Wards Monitored • Real-Time Evidence Fused
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search points, areas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchPoints()}
              className="bg-navy-950 border border-navy-700 text-xs text-white pl-9 pr-3 py-2 rounded-xl focus:outline-none focus:border-aqua-400 w-44 sm:w-56"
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

          <button
            onClick={fetchPoints}
            className="p-2 rounded-xl bg-navy-700 hover:bg-navy-600 text-slate-200 border border-navy-600 transition"
            title="Refresh Map Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Map & Detail Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Map View */}
        <div className="lg:col-span-8">
          <MapComponent
            waterPoints={waterPoints}
            selectedPoint={selectedPoint}
            onSelectPoint={(point) => setSelectedPoint(point)}
            height="620px"
            zoom={13}
          />
        </div>

        {/* Selected Water Point Details Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          {selectedPoint ? (
            <div className="p-5 rounded-2xl bg-navy-800/95 border border-navy-700 space-y-4 shadow-xl">
              {/* Header */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-aqua-400 font-bold">
                    {selectedPoint.uniqueCode}
                  </span>
                  <StatusPill status={selectedPoint.status} size="sm" />
                </div>
                <h3 className="text-base font-bold text-white mt-1 leading-snug">
                  {selectedPoint.name}
                </h3>
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-aqua-400 shrink-0" />
                  <span>Ward {selectedPoint.location.wardNumber || 'General'} • {selectedPoint.location.address || 'Mysuru'}</span>
                </p>
              </div>

              {/* Score & Confidence */}
              <div className="p-3.5 rounded-xl bg-navy-950/80 border border-navy-700/80 flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Reliability Score</div>
                  <div className="text-xs text-slate-300 mt-0.5">NRIE Calculated</div>
                </div>
                <ScoreBadge
                  score={selectedPoint.reliabilityScore}
                  confidenceLevel={selectedPoint.confidenceLevel}
                  size="md"
                />
              </div>

              {/* Operating Schedule */}
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-aqua-400" />
                  <span>Operating Schedule:</span>
                </div>
                <div className="text-slate-400 pl-5">
                  {selectedPoint.schedule.is24x7 ? (
                    <span className="text-emerald-400 font-medium">24x7 Continuous Access</span>
                  ) : (
                    <>
                      <div>Morning: {selectedPoint.schedule.morningHours || '06:00 - 10:00'}</div>
                      <div>Evening: {selectedPoint.schedule.eveningHours || '17:00 - 20:00'}</div>
                    </>
                  )}
                </div>
              </div>

              {/* Last Physical Verification */}
              <div className="text-xs space-y-1 border-t border-navy-700 pt-3">
                <span className="text-slate-400">Last Verified Inspection:</span>
                <div className="text-slate-200 font-medium">
                  {selectedPoint.lastVerifiedTime
                    ? new Date(selectedPoint.lastVerifiedTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
                    : 'Awaiting field audit'}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  to={`/report?waterPointId=${selectedPoint.id}`}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-bold text-xs transition"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Report Issue</span>
                </Link>

                <Link
                  to={`/water-points/${selectedPoint.id}`}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-aqua-500/15 hover:bg-aqua-500/25 text-aqua-300 border border-aqua-500/30 font-bold text-xs transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Audit Detail</span>
                </Link>
              </div>

              {/* Nearby Alternatives Recommendation (Section 4.J) */}
              {selectedPoint.status !== 'OPERATIONAL' && alternatives.length > 0 && (
                <div className="border-t border-navy-700 pt-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-aqua-400">
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Nearby Verified Alternatives</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Because this point has reported issues, NRIE automatically recommends these operational alternatives nearby:
                  </p>

                  <div className="space-y-2">
                    {alternatives.map((alt, idx) => (
                      <div
                        key={idx}
                        onClick={() => setSelectedPoint(alt.waterPoint)}
                        className="p-2.5 rounded-xl bg-navy-950 hover:bg-navy-900 border border-navy-700/80 cursor-pointer transition space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white truncate max-w-[180px]">
                            {alt.waterPoint.name}
                          </span>
                          <span className="font-mono text-emerald-400 font-bold">
                            {alt.waterPoint.reliabilityScore}/100
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="text-aqua-300 font-medium">
                            {alt.distanceMeters}m away (~{alt.estimatedWalkingMinutes} min walk)
                          </span>
                          <span>Ward {alt.waterPoint.location.wardNumber}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-navy-800/80 border border-navy-700 text-center text-slate-400 text-xs">
              Click any water point marker on the map to inspect reliability details and alternatives.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
