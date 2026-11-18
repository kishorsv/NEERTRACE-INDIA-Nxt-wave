import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Wrench,
  HelpCircle,
  Clock,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { WaterPointStatus, IncidentStatus } from '@neertrace/shared';

interface StatusPillProps {
  status: WaterPointStatus | IncidentStatus | string;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusPill: React.FC<StatusPillProps> = ({ status, size = 'md' }) => {
  let bg = 'bg-slate-800 text-slate-300 border-slate-700';
  let icon = <HelpCircle className="w-3.5 h-3.5" />;
  let label = String(status).replace(/_/g, ' ');

  switch (status) {
    case 'OPERATIONAL':
    case 'RESOLVED':
    case 'RESTORED_VERIFIED':
      bg = 'bg-emerald-950/80 text-emerald-400 border-emerald-500/30';
      icon = <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      label = status === 'RESOLVED' ? 'Resolved' : 'Operational';
      break;

    case 'DEGRADED':
    case 'SUSPECTED':
      bg = 'bg-amber-950/80 text-amber-400 border-amber-500/30';
      icon = <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />;
      label = status === 'SUSPECTED' ? 'Suspected Issue' : 'Degraded Service';
      break;

    case 'CORROBORATED':
      bg = 'bg-orange-950/80 text-orange-400 border-orange-500/30';
      icon = <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />;
      label = 'Corroborated';
      break;

    case 'UNAVAILABLE':
    case 'VERIFIED':
      bg = 'bg-rose-950/80 text-rose-400 border-rose-500/30';
      icon = <XCircle className="w-3.5 h-3.5 text-rose-400" />;
      label = status === 'VERIFIED' ? 'Verified Failure' : 'Unavailable';
      break;

    case 'MAINTENANCE':
    case 'ASSIGNED':
    case 'REPAIR_IN_PROGRESS':
      bg = 'bg-sky-950/80 text-sky-400 border-sky-500/30';
      icon = <Wrench className="w-3.5 h-3.5 text-sky-400" />;
      label =
        status === 'ASSIGNED'
          ? 'Technician Assigned'
          : status === 'REPAIR_IN_PROGRESS'
          ? 'Repair In Progress'
          : 'Under Maintenance';
      break;

    case 'RESTORATION_CHECK':
    case 'PARTIALLY_CORROBORATED':
      bg = 'bg-indigo-950/80 text-indigo-400 border-indigo-500/30';
      icon = <UserCheck className="w-3.5 h-3.5 text-indigo-400" />;
      label = 'Restoration Check';
      break;

    case 'SUBMITTED':
      bg = 'bg-slate-800 text-slate-300 border-slate-700';
      icon = <Clock className="w-3.5 h-3.5 text-slate-400" />;
      label = 'Submitted';
      break;
  }

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-medium',
    lg: 'text-sm px-3 py-1.5 gap-2 font-medium'
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border shadow-sm ${bg} ${sizeClasses[size]}`}
    >
      {icon}
      <span className="capitalize">{label}</span>
    </span>
  );
};
