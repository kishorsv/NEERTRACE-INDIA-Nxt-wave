import React from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '@neertrace/shared';
import { ShieldAlert, User, Wrench, ShieldCheck } from 'lucide-react';

export const DemoRoleSwitcher: React.FC = () => {
  const { user, switchDemoRole } = useAuth();

  const roles: Array<{ role: UserRole; label: string; icon: any; color: string }> = [
    {
      role: 'CITIZEN',
      label: 'Citizen',
      icon: User,
      color: 'hover:border-cyan-500 hover:text-cyan-400'
    },
    {
      role: 'FIELD_WORKER',
      label: 'Field Tech',
      icon: Wrench,
      color: 'hover:border-amber-500 hover:text-amber-400'
    },
    {
      role: 'OPERATIONS_MANAGER',
      label: 'Ops Manager',
      icon: ShieldCheck,
      color: 'hover:border-sky-500 hover:text-sky-400'
    },
    {
      role: 'SUPER_ADMIN',
      label: 'Super Admin',
      icon: ShieldAlert,
      color: 'hover:border-rose-500 hover:text-rose-400'
    }
  ];

  return (
    <div className="flex items-center gap-1.5 p-1 bg-navy-950/90 border border-navy-700/80 rounded-xl shadow-lg backdrop-blur-md">
      <span className="text-[10px] uppercase font-bold tracking-wider px-2 text-slate-400 border-r border-navy-700 select-none">
        Demo Persona:
      </span>
      <div className="flex items-center gap-1">
        {roles.map(({ role, label, icon: Icon, color }) => {
          const isActive = user?.role === role;
          return (
            <button
              key={role}
              onClick={() => switchDemoRole(role)}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg transition-all duration-200 font-medium ${
                isActive
                  ? 'bg-aqua-500 text-navy-950 font-bold shadow-md shadow-aqua-500/20'
                  : `bg-navy-900/60 text-slate-300 border border-transparent ${color}`
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
