import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Inbox,
  CheckCircle2,
  Clock,
  XCircle,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { TriagedEmail } from '../types/email';

export type QueueFilterTab = 'all' | 'pending' | 'critical_vip' | 'approved' | 'noise';

interface EmailQueueProps {
  emails: TriagedEmail[];
  selectedId: string | null;
  onSelect: (email: TriagedEmail) => void;
  activeTab?: QueueFilterTab;
  onTabChange?: (tab: QueueFilterTab) => void;
}

function getInitials(sender: string): string {
  const local = sender.split('@')[0] || sender;
  const parts = local
    .replace(/[^a-zA-Z0-9.\s_-]/g, '')
    .split(/[._-\s]+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return local.slice(0, 2).toUpperCase() || 'EM';
}

function getAvatarTint(urgency: TriagedEmail['urgency_score']): string {
  switch (urgency) {
    case 'CRITICAL':
      return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
    case 'HIGH':
      return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
    case 'MEDIUM':
      return 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30';
    default:
      return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  }
}

function getLeftAccentBorder(urgency: TriagedEmail['urgency_score']): string {
  switch (urgency) {
    case 'CRITICAL':
      return 'border-l-rose-500';
    case 'HIGH':
      return 'border-l-amber-500';
    case 'MEDIUM':
      return 'border-l-sky-500';
    default:
      return 'border-l-slate-300 dark:border-l-slate-700';
  }
}

function getUrgencyBadge(urgency: TriagedEmail['urgency_score']): string {
  switch (urgency) {
    case 'CRITICAL':
      return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
    case 'HIGH':
      return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
    case 'MEDIUM':
      return 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30';
    default:
      return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  }
}

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const EmailQueue: React.FC<EmailQueueProps> = ({
  emails,
  selectedId,
  onSelect,
  activeTab: controlledTab,
  onTabChange,
}) => {
  const [query, setQuery] = useState('');
  const [internalTab, setInternalTab] = useState<QueueFilterTab>('all');
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (next: QueueFilterTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const counts = useMemo(() => {
    return {
      all: emails.length,
      pending: emails.filter((e) => e.status === 'pending_approval').length,
      critical_vip: emails.filter(
        (e) => e.urgency_score === 'CRITICAL' || e.category === 'VIP_Client'
      ).length,
      approved: emails.filter((e) => e.status === 'approved').length,
      noise: emails.filter((e) => e.category === 'Noise' || e.action_tag === 'ignore').length,
    };
  }, [emails]);

  const filteredEmails = useMemo(() => {
    const q = query.trim().toLowerCase();
    return emails.filter((email) => {
      if (activeTab === 'pending' && email.status !== 'pending_approval') return false;
      if (
        activeTab === 'critical_vip' &&
        email.urgency_score !== 'CRITICAL' &&
        email.category !== 'VIP_Client'
      ) {
        return false;
      }
      if (activeTab === 'approved' && email.status !== 'approved') return false;
      if (
        activeTab === 'noise' &&
        email.category !== 'Noise' &&
        email.action_tag !== 'ignore'
      ) {
        return false;
      }

      if (!q) return true;
      return (
        email.sender.toLowerCase().includes(q) ||
        email.subject.toLowerCase().includes(q) ||
        email.summary.toLowerCase().includes(q)
      );
    });
  }, [emails, activeTab, query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Enter') return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'INPUT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (filteredEmails.length === 0) return;

      if (e.key === 'Enter' && focusedIndex >= 0 && filteredEmails[focusedIndex]) {
        e.preventDefault();
        onSelect(filteredEmails[focusedIndex]);
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const baseIdx =
          focusedIndex >= 0
            ? focusedIndex
            : filteredEmails.findIndex((item) => item.id === selectedId);
        const nextIndex =
          e.key === 'ArrowDown'
            ? baseIdx < 0
              ? 0
              : Math.min(baseIdx + 1, filteredEmails.length - 1)
            : baseIdx <= 0
              ? 0
              : baseIdx - 1;

        setFocusedIndex(nextIndex);
        const targetEmail = filteredEmails[nextIndex];
        if (targetEmail) {
          cardRefs.current[targetEmail.id]?.scrollIntoView({
            block: 'nearest',
            behavior: 'smooth',
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredEmails, selectedId, focusedIndex, onSelect]);

  const tabs: { id: QueueFilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'pending', label: 'Pending Review', count: counts.pending },
    { id: 'critical_vip', label: 'Critical & VIP', count: counts.critical_vip },
    { id: 'approved', label: 'Approved', count: counts.approved },
    { id: 'noise', label: 'Noise', count: counts.noise },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden flex flex-col">
      {/* Full-Width Queue Header + Search + Filter Pills */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Live Triage Queue
            </h2>
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              {filteredEmails.length}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Click any row to inspect &amp; approve
            </span>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sender, subject, or summary..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 pl-9 pr-8 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-slate-400/20 transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Pill Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                    isActive
                      ? 'bg-white/20 dark:bg-slate-900/15 text-white dark:text-slate-900'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Width Email Rows */}
      <div className="p-3 sm:p-4 space-y-2.5 bg-slate-50/60 dark:bg-slate-950/40">
        {filteredEmails.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
            <Inbox className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No triaged emails match this filter
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Try clearing your search or switching back to All.
            </p>
          </div>
        ) : (
          filteredEmails.map((email, index) => {
            const isSelected = email.id === selectedId || index === focusedIndex;
            return (
              <button
                key={email.id}
                ref={(el) => {
                  cardRefs.current[email.id] = el;
                }}
                type="button"
                onClick={() => onSelect(email)}
                className={`group w-full text-left rounded-xl border border-l-4 ${getLeftAccentBorder(
                  email.urgency_score
                )} p-4 transition-all cursor-pointer ${
                  isSelected
                    ? 'ring-2 ring-slate-900 dark:ring-indigo-400 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-md'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {/* Sender Initials Avatar */}
                    <div
                      className={`h-10 w-10 shrink-0 rounded-full border flex items-center justify-center text-xs font-semibold tracking-tight ${getAvatarTint(
                        email.urgency_score
                      )}`}
                    >
                      {getInitials(email.sender)}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
                          {email.sender}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">•</span>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {formatShortTime(email.created_at)}
                        </span>
                      </div>

                      <p className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {email.subject}
                      </p>

                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-1">
                        {email.summary}
                      </p>
                    </div>
                  </div>

                  {/* Right-Side Metadata Pills & Inspect Arrow */}
                  <div className="flex flex-wrap md:flex-nowrap items-center gap-2 shrink-0 pl-13 md:pl-0">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${getUrgencyBadge(
                        email.urgency_score
                      )}`}
                    >
                      {email.urgency_score}
                    </span>
                    <span className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      {email.category.replace('_', ' ')}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 px-2 py-0.5 text-[11px] font-mono text-indigo-700 dark:text-indigo-300">
                      <Sparkles className="h-3 w-3" />
                      {email.action_tag}
                    </span>

                    {email.status === 'approved' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Approved
                      </span>
                    )}
                    {email.status === 'pending_approval' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        <Clock className="h-3 w-3" />
                        Pending
                      </span>
                    )}
                    {email.status === 'rejected' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        <XCircle className="h-3 w-3" />
                        Rejected
                      </span>
                    )}

                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition pl-1">
                      Inspect
                      <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
};
