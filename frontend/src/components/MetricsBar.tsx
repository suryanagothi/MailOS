import React from 'react';
import { Inbox, Flame, Clock, Timer, ShieldCheck } from 'lucide-react';
import { TriagedEmail } from '../types/email';

interface MetricsBarProps {
  emails: TriagedEmail[];
}

function getProtectedInrValue(emails: TriagedEmail[]): number {
  return emails.reduce((sum, email) => {
    const entities = email.extracted_entities || {};
    for (const [key, rawVal] of Object.entries(entities)) {
      const lower = key.toLowerCase();
      if (
        lower.includes('amount') ||
        lower.includes('inr') ||
        lower.includes('value') ||
        lower.includes('budget')
      ) {
        const numeric =
          typeof rawVal === 'number'
            ? rawVal
            : Number(String(rawVal).replace(/[^0-9.]/g, ''));
        if (Number.isFinite(numeric) && numeric > 0) {
          return sum + numeric;
        }
      }
    }
    return sum;
  }, 0);
}

export const MetricsBar: React.FC<MetricsBarProps> = ({ emails }) => {
  const totalTriaged = emails.length;
  const criticalOrVipEmails = emails.filter(
    (e) => e.urgency_score === 'CRITICAL' || e.category === 'VIP_Client' || e.category === 'Billing'
  );
  const criticalVipCount = criticalOrVipEmails.length;
  const criticalCount = emails.filter((e) => e.urgency_score === 'CRITICAL').length;
  const pendingCount = emails.filter((e) => e.status === 'pending_approval').length;
  const approvedCount = emails.filter((e) => e.status === 'approved').length;
  const estTimeSavedMins = totalTriaged * 4;
  const protectedInr = getProtectedInrValue(emails);
  const formattedProtectedInr = new Intl.NumberFormat('en-IN').format(protectedInr);

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* 1. Total Emails Triaged */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Emails Triaged
          </p>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Inbox className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-2 mt-2.5">
          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {totalTriaged}
          </p>
          <span className="inline-flex items-center rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 tabular-nums">
            {approvedCount} executed
          </span>
        </div>
      </div>

      {/* 2. Critical VIP & Billing Alerts */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Critical VIP &amp; Billing Alerts
          </p>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-200/80 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <Flame className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-2 mt-2.5">
          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {criticalVipCount}
          </p>
          {criticalVipCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              {criticalCount} critical
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              All clear
            </span>
          )}
        </div>
      </div>

      {/* 3. Awaiting Human Approval */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Awaiting Human Approval
          </p>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-200/80 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Clock className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-2 mt-2.5">
          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {pendingCount}
          </p>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              pendingCount > 0
                ? 'bg-amber-500 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-medium'
            }`}
          >
            {pendingCount > 0 ? 'Needs review' : 'Queue clear'}
          </span>
        </div>
      </div>

      {/* 4. Est. Team Time Saved */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Est. Team Time Saved
          </p>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Timer className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-2 mt-2.5">
          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {estTimeSavedMins} mins
          </p>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
            <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ₹{formattedProtectedInr}
          </span>
        </div>
      </div>
    </section>
  );
};
