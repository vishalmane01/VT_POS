import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: 'amber' | 'emerald' | 'blue' | 'purple' | 'red';
  trend?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'amber',
  trend,
}) => {
  const colorMap = {
    amber: 'bg-white border-amber-200 shadow-sm',
    emerald: 'bg-white border-emerald-200 shadow-sm',
    blue: 'bg-white border-sky-200 shadow-sm',
    purple: 'bg-white border-purple-200 shadow-sm',
    red: 'bg-white border-rose-200 shadow-sm',
  };

  const iconBgMap = {
    amber: 'bg-amber-100 text-amber-700',
    emerald: 'bg-emerald-100 text-emerald-700',
    blue: 'bg-sky-100 text-sky-700',
    purple: 'bg-purple-100 text-purple-700',
    red: 'bg-rose-100 text-rose-700',
  };

  return (
    <div
      className={`p-5 rounded-2xl border ${colorMap[color]} flex flex-col justify-between transition-all hover:shadow-md`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {title}
        </span>
        <div className={`p-2.5 rounded-xl ${iconBgMap[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div className="mt-3">
        <div className="text-2xl font-extrabold text-slate-900 tracking-tight font-mono">{value}</div>
        {subtitle && <p className="text-xs text-slate-500 mt-1 font-medium">{subtitle}</p>}
        {trend && (
          <span className="inline-block mt-2 text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
            {trend}
          </span>
        )}
      </div>
    </div>
  );
};
