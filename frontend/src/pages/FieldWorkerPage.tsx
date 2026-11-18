import React, { useState, useEffect } from 'react';
import {
  Wrench,
  CheckCircle2,
  Clock,
  MapPin,
  Camera,
  Navigation,
  FileCheck,
  AlertTriangle,
  Send,
  UploadCloud
} from 'lucide-react';
import { api } from '../api/client';
import { MaintenanceJob, RestorationProof } from '@neertrace/shared';
import { useAuth } from '../context/AuthContext';
import { StatusPill } from '../components/StatusPill';

export const FieldWorkerPage: React.FC = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<MaintenanceJob[]>([]);
  const [selectedJob, setSelectedJob] = useState<MaintenanceJob | null>(null);
  const [repairNotes, setRepairNotes] = useState('');
  const [partsReplaced, setPartsReplaced] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadJobs = async () => {
    try {
      const res = await api.maintenance.getAll();
      setJobs(res.data);
      if (res.data.length > 0 && !selectedJob) {
        setSelectedJob(res.data[0]);
      }
    } catch (err) {
      console.error('Failed to load maintenance jobs:', err);
    }
  };

  useEffect(() => {
    loadJobs();
  }, [user]);

  const handleUpdateStatus = async (newStatus: string) => {
    if (!selectedJob) return;
    setIsUpdating(true);
    setFeedback(null);

    try {
      const parts = partsReplaced
        ? partsReplaced.split(',').map(p => p.trim())
        : undefined;

      const res = await api.maintenance.updateProgress(selectedJob.id, {
        status: newStatus,
        notes: repairNotes || selectedJob.notes,
        partsReplaced: parts
      });

      setSelectedJob(res.data.job);
      setFeedback(res.message);
      loadJobs();
    } catch (err: any) {
      setFeedback(`Error: ${err.message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-navy-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/30">
              <Wrench className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-extrabold text-white">Field Operations & Dispatch Portal</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Logged in as Field Technician: <span className="text-white font-semibold">{user?.name}</span> (Ward {user?.wardAssigned || 'All'})
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs bg-navy-950 px-3 py-1.5 rounded-xl border border-navy-700">
          <Clock className="w-3.5 h-3.5 text-aqua-400" />
          <span className="text-slate-400">Assigned Jobs:</span>
          <span className="font-mono font-bold text-white">{jobs.length} active</span>
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-sky-950/60 border border-sky-500/40 text-sky-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Jobs List */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            Assigned Maintenance Work Orders
          </h2>

          {jobs.length === 0 ? (
            <div className="p-8 rounded-2xl bg-navy-800/60 border border-navy-700 text-center text-slate-400 text-xs">
              No active maintenance tickets assigned to your queue.
            </div>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                onClick={() => setSelectedJob(job)}
                className={`p-4 rounded-2xl border cursor-pointer transition space-y-2 ${
                  selectedJob?.id === job.id
                    ? 'bg-navy-800 border-sky-500/60 shadow-lg'
                    : 'bg-navy-900/80 border-navy-800 hover:border-navy-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-aqua-400">{job.id}</span>
                  <StatusPill status={job.status} size="sm" />
                </div>
                <div className="font-bold text-white text-sm">{job.waterPointName}</div>
                <div className="text-xs text-slate-400 flex items-center justify-between pt-1 border-t border-navy-800/80">
                  <span>Priority: {job.priority}</span>
                  <span>Date: {job.scheduledDate}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Selected Job Action Details */}
        <div className="lg:col-span-7">
          {selectedJob ? (
            <div className="p-6 rounded-3xl bg-navy-800/90 border border-navy-700 space-y-6 shadow-xl">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-aqua-400">{selectedJob.id}</span>
                    <StatusPill status={selectedJob.status} />
                  </div>
                  <h3 className="text-xl font-bold text-white mt-1">{selectedJob.waterPointName}</h3>
                  <p className="text-xs text-slate-400 mt-1">Incident ID: {selectedJob.incidentId}</p>
                </div>

                <a
                  href={`https://maps.google.com/?q=12.305,76.655`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-950 hover:bg-navy-900 border border-navy-700 text-xs text-aqua-400 font-semibold"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>GPS Directions</span>
                </a>
              </div>

              {/* Maintenance Notes & Parts */}
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">
                    Technician Work Notes
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter diagnostic findings, leak causes, repairs made..."
                    value={repairNotes}
                    onChange={(e) => setRepairNotes(e.target.value)}
                    className="w-full bg-navy-950 border border-navy-700 rounded-xl p-3 text-white focus:outline-none focus:border-aqua-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">
                    Parts / Materials Replaced (comma separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 3/4 inch brass gate valve, Teflon sealing tape, rubber gasket"
                    value={partsReplaced}
                    onChange={(e) => setPartsReplaced(e.target.value)}
                    className="w-full bg-navy-950 border border-navy-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-aqua-400"
                  />
                </div>
              </div>

              {/* Step Workflow Action Buttons */}
              <div className="space-y-3 pt-2">
                <div className="text-xs font-bold uppercase text-slate-400">Update Job Lifecycle</div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => handleUpdateStatus('IN_PROGRESS')}
                    disabled={isUpdating || selectedJob.status === 'IN_PROGRESS'}
                    className="py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-navy-950 font-bold text-xs transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Wrench className="w-4 h-4" />
                    <span>Mark Work Started (In Progress)</span>
                  </button>

                  <button
                    onClick={() => handleUpdateStatus('COMPLETED')}
                    disabled={isUpdating || selectedJob.status === 'COMPLETED'}
                    className="py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-navy-950 font-bold text-xs transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Complete & Request Restoration Check</span>
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-navy-950 border border-navy-800 text-[11px] text-slate-400 leading-relaxed">
                  * Notice: Marking "Completed" creates a formal <strong className="text-aqua-300">Restoration Verification Request</strong>. The water point will only be marked Operational after independent observations prove physical water flow.
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 rounded-3xl bg-navy-800/60 border border-navy-700 text-center text-slate-400 text-xs">
              Select a maintenance work order from the left to view job details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
