import React from 'react';
import { Inbox, Flame, Clock, Timer } from 'lucide-react';
import { TriagedEmail } from '../types/email';

interface MetricsBarProps {
  emails: TriagedEmail[];
}

export const MetricsBar: React.FC<MetricsBarProps> = ({ emails }) => {
  const totalTriaged = emails.length;
  const criticalCount = emails.filter((e) => e.urgency_score === 'CRITICAL').length;
  const pendingCount = emails.filter((e) => e.status === 'pending_approval').length;
  const estTimeSavedMins = totalTriaged * 4;

  const cards = [
    {
      label: 'Total Triaged',
      value: totalTriaged,
      icon: Inbox,
      accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/25',
    },
    {
      label: 'Critical Fires Flagged',
      value: criticalCount,
      icon: Flame,
      accent: 'text-rose-400 bg-rose-500/10 border-rose-500/25',
    },
    {
      label: 'Pending Human Approval',
      value: pendingCount,
      icon: Clock,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    },
    {
      label: 'Est. Time Saved',
      value: `${estTimeSavedMins} mins`,
      icon: Timer,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-medium text-slate-400">{card.label}</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-white">{card.value}</p>
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg border ${card.accent}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
    </section>
  );
};
