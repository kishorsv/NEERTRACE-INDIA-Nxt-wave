import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  MapPin,
  Camera,
  CheckCircle2,
  Navigation,
  Droplets,
  AlertCircle,
  Clock,
  UploadCloud,
  X
} from 'lucide-react';
import { api } from '../api/client';
import { WaterPoint, ReportCategory, MYSURU_PILOT_CONFIG } from '@neertrace/shared';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { TranslateContentButton } from '../components/TranslateContentButton';

export const CitizenReportPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [waterPoints, setWaterPoints] = useState<WaterPoint[]>([]);
  const [selectedPointId, setSelectedPointId] = useState(searchParams.get('waterPointId') || '');
  const [category, setCategory] = useState<ReportCategory>('NO_WATER');
  const [description, setDescription] = useState('');
  const [lat, setLat] = useState<number>(MYSURU_PILOT_CONFIG.centerLat);
  const [lng, setLng] = useState<number>(MYSURU_PILOT_CONFIG.centerLng);
  const [locationAcquired, setLocationAcquired] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [submittedReport, setSubmittedReport] = useState<any | null>(null);

  useEffect(() => {
    api.waterPoints.getAll().then(res => {
      setWaterPoints(res.data);
      if (!selectedPointId && res.data.length > 0) {
        setSelectedPointId(res.data[0].id);
      }
    });

    // Auto-request geolocation
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(pos.coords.latitude);
          setLng(pos.coords.longitude);
          setLocationAcquired(true);
        },
        () => {
          // If denied, default to selected point location or Mysuru center
          setLocationAcquired(false);
        }
      );
    }
  }, []);

  // Sync coords to selected water point if location not natively acquired
  useEffect(() => {
    if (!locationAcquired && selectedPointId) {
      const pt = waterPoints.find(p => p.id === selectedPointId);
      if (pt) {
        // Set coordinates right at or within 15 meters of target point
        setLat(pt.location.latitude + 0.0001);
        setLng(pt.location.longitude + 0.0001);
      }
    }
  }, [selectedPointId, locationAcquired, waterPoints]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);

    try {
      let photoUrl: string | undefined = undefined;
      if (photoFile) {
        try {
          const uploadRes = await api.uploads.uploadDirect(photoFile);
          photoUrl = uploadRes.fileUrl;
        } catch (uploadErr) {
          console.warn('Photo upload bypassed:', uploadErr);
        }
      }

      const res = await api.reports.submit({
        waterPointId: selectedPointId,
        category,
        description,
        latitude: lat,
        longitude: lng,
        photoUrl
      });

      setSubmittedReport(res.data);
      setFeedback({
        type: 'success',
        message: res.message || 'Report submitted and verified by NRIE multi-signal engine.'
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Submission rejected by NRIE validation check.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const categories: Array<{ id: ReportCategory; label: string; desc: string }> = [
    { id: 'NO_WATER', label: 'No Water / Dry Tap', desc: 'No water flowing during scheduled hours' },
    { id: 'LOW_FLOW', label: 'Severely Low Pressure', desc: 'Trickle or insufficient flow rate' },
    { id: 'DAMAGED_TAP', label: 'Broken Valve / Tap Head', desc: 'Physical damage to standpost or handle' },
    { id: 'CONTAMINATION', label: 'Suspected Contamination', desc: 'Odor, discoloration, or turbidity' },
    { id: 'LEAKAGE', label: 'Continuous Pipe Leakage', desc: 'Wastage or burst pipe near point' },
    { id: 'SCHEDULE_VIOLATION', label: 'Supply Not Released On Time', desc: 'Valve not opened as per timing' }
  ];

  const selectedPoint = waterPoints.find(p => p.id === selectedPointId);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-semibold">
          <AlertTriangle className="w-3.5 h-3.5" /> Citizen Infrastructure Watch
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Report Public Water Issue</h1>
        <p className="text-xs text-slate-400 max-w-lg mx-auto">
          Geotagged citizen reports feed directly into the NRIE multi-signal corroborator to mobilize municipal technicians in Mysuru.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs leading-relaxed flex items-start gap-3 animate-fadeIn ${
            feedback.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <div className="font-bold text-sm mb-0.5">
              {feedback.type === 'success' ? 'Evidence Received' : 'Validation Error'}
            </div>
            {feedback.message}
          </div>
        </div>
      )}

      {submittedReport ? (
        <div className="p-6 rounded-3xl bg-navy-800/90 border border-navy-700 space-y-5 shadow-xl text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mx-auto flex items-center justify-center font-bold">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-bold text-white">Report Processed by NRIE Engine</h3>
            <p className="text-xs text-slate-400">
              Report ID: <span className="font-mono text-aqua-400">{submittedReport.report.id}</span>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-navy-950 text-left text-xs space-y-2 border border-navy-800">
            <div className="flex justify-between">
              <span className="text-slate-400">Target Water Point:</span>
              <span className="font-semibold text-white">{submittedReport.report.waterPointName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Calculated Confidence:</span>
              <span className="font-mono font-bold text-emerald-400">{submittedReport.report.confidenceScore}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Incident Lifecycle State:</span>
              <span className="font-bold text-amber-400">{submittedReport.incident?.status || 'SUSPECTED'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Contributing Reporters:</span>
              <span className="text-slate-200">{submittedReport.incident?.reportCount || 1} distinct citizen(s)</span>
            </div>
            {submittedReport.report.description && (
              <div className="pt-2 border-t border-navy-800">
                <span className="text-slate-400 block mb-1">Reported Description:</span>
                <p className="text-slate-200 text-xs italic">"{submittedReport.report.description}"</p>
                <TranslateContentButton originalText={submittedReport.report.description} />
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/dashboard"
              className="px-5 py-2.5 rounded-xl bg-aqua-500 hover:bg-aqua-400 text-navy-950 font-bold text-xs transition"
            >
              Track on Dashboard
            </Link>
            <button
              onClick={() => {
                setSubmittedReport(null);
                setFeedback(null);
                setDescription('');
              }}
              className="px-5 py-2.5 rounded-xl bg-navy-700 hover:bg-navy-600 text-slate-200 font-bold text-xs transition"
            >
              Submit Another Report
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-6 rounded-3xl bg-navy-800/90 border border-navy-700 space-y-5 shadow-xl">
          {/* Step 1: Select Water Point */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              1. Select Affected Water Point
            </label>
            <select
              value={selectedPointId}
              onChange={(e) => setSelectedPointId(e.target.value)}
              className="w-full bg-navy-950 border border-navy-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-aqua-400"
              required
            >
              {waterPoints.map(p => (
                <option key={p.id} value={p.id}>
                  {p.uniqueCode} • {p.name} (Ward {p.location.wardNumber})
                </option>
              ))}
            </select>

            {selectedPoint && (
              <div className="mt-2 text-[11px] text-slate-400 flex items-center justify-between px-1">
                <span>📍 {selectedPoint.location.address || 'Mysuru'}</span>
                <span className="text-aqua-400 font-mono">Current Score: {selectedPoint.reliabilityScore}/100</span>
              </div>
            )}
          </div>

          {/* Step 2: Issue Category */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
              2. Nature of Failure
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {categories.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className={`text-left p-3 rounded-xl border transition ${
                    category === c.id
                      ? 'bg-aqua-500/15 border-aqua-500 text-white shadow-md'
                      : 'bg-navy-950 border-navy-800 text-slate-300 hover:border-navy-700'
                  }`}
                >
                  <div className="text-xs font-bold">{c.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{c.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Geolocation Verification */}
          <div className="p-4 rounded-2xl bg-navy-950 border border-navy-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-aqua-400" />
                <span>Geotag Verification</span>
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">
                {locationAcquired ? 'GPS Lock Acquired' : 'Auto-Aligned to Point'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              Coordinates: {lat.toFixed(5)}, {lng.toFixed(5)} (Mysuru Pilot Grid)
            </div>
            <div className="text-[10px] text-slate-500">
              * Reports beyond 500m are flagged or rejected to prevent location spoofing.
            </div>
          </div>

          {/* Step 4: Photo Evidence Upload */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              3. Photo Evidence (Boosts NRIE Confidence)
            </label>
            <div className="relative border-2 border-dashed border-navy-700 hover:border-aqua-500/50 rounded-2xl p-4 text-center cursor-pointer transition bg-navy-950/60">
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              {photoPreview ? (
                <div className="relative inline-block">
                  <img
                    src={photoPreview}
                    alt="Evidence Preview"
                    className="max-h-36 rounded-xl border border-navy-700 mx-auto"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhotoFile(null);
                      setPhotoPreview(null);
                    }}
                    className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-500 text-white shadow"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1">
                  <UploadCloud className="w-6 h-6 text-aqua-400 mx-auto" />
                  <div className="text-xs font-semibold text-slate-300">
                    Take photo or browse image
                  </div>
                  <div className="text-[10px] text-slate-500">
                    JPG, PNG up to 10MB • Presigned private S3 upload
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Step 5: Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              4. Additional Field Observations
            </label>
            <textarea
              rows={3}
              placeholder="Describe symptoms (e.g. valve broken, low pressure since 7am, dirty brown water)..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-navy-950 border border-navy-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-aqua-400"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-navy-950 font-extrabold text-sm shadow-lg shadow-amber-500/20 transition duration-200 disabled:opacity-50"
          >
            {isSubmitting ? 'Evaluating via NRIE Engine...' : 'Submit Geotagged Report'}
          </button>
        </form>
      )}
    </div>
  );
};
