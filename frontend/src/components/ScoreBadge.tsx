import React from 'react';
import { ConfidenceLevel } from '@neertrace/shared';

interface ScoreBadgeProps {
  score: number;
  confidenceLevel?: ConfidenceLevel;
  size?: 'sm' | 'md' | 'lg';
  showConfidence?: boolean;
}

export const ScoreBadge: React.FC<ScoreBadgeProps> = ({
  score,
  confidenceLevel = 'HIGH',
  size = 'md',
  showConfidence = true
}) => {
  let color = 'text-emerald-400 border-emerald-500/40 bg-emerald-950/40';
  let rating = 'Excellent';

  if (score < 40) {
    color = 'text-rose-400 border-rose-500/40 bg-rose-950/40';
    rating = 'Critical';
  } else if (score < 70) {
    color = 'text-amber-400 border-amber-500/40 bg-amber-950/40';
    rating = 'Moderate';
  } else if (score < 85) {
    color = 'text-sky-400 border-sky-500/40 bg-sky-950/40';
    rating = 'Good';
  }

  const confidenceBadge = {
    HIGH: { text: 'High Confidence', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
    MEDIUM: { text: 'Med Confidence', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
    LOW: { text: 'Low Confidence', color: 'bg-rose-500/10 text-rose-400 border-rose-500/20' },
    INSUFFICIENT_DATA: { text: 'Stale / Insufficient', color: 'bg-slate-700/50 text-slate-400 border-slate-600/30' }
  }[confidenceLevel];

  if (size === 'sm') {
    return (
      <div className="inline-flex items-center gap-1.5">
        <span className={`px-2 py-0.5 rounded font-mono font-bold text-xs border ${color}`}>
          {score}
        </span>
      </div>
    );
  }

  if (size === 'lg') {
    return (
      <div className="flex flex-col items-center justify-center p-4 rounded-xl border bg-navy-800/80 border-navy-600 shadow-xl">
        <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-1">
          NRIE Reliability Index
        </div>
        <div className={`text-4xl font-extrabold font-mono tracking-tight my-1 ${color.split(' ')[0]}`}>
          {score}<span className="text-sm font-normal text-slate-400">/100</span>
        </div>
        <div className="text-xs text-slate-300 font-medium mb-2">{rating} Reliability</div>
        {showConfidence && (
          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${confidenceBadge.color}`}>
            {confidenceBadge.text}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2">
      <div className={`px-2.5 py-1 rounded-lg font-mono font-bold text-sm border shadow-inner ${color}`}>
        {score}<span className="text-[10px] font-normal opacity-70">/100</span>
      </div>
      {showConfidence && (
        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${confidenceBadge.color}`}>
          {confidenceBadge.text}
        </span>
      )}
    </div>
  );
};
