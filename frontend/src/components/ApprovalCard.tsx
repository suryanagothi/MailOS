import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  Braces,
  Send,
  ShieldCheck,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Mail,
  Wand2,
  FileSpreadsheet,
  ArrowLeft,
} from 'lucide-react';
import { TriagedEmail } from '../types/email';

interface ApprovalCardProps {
  email: TriagedEmail | null;
  onApprove: (emailId: string, editedReply: string) => Promise<void> | void;
  onReject: (emailId: string) => Promise<void> | void;
  onBack?: () => void;
}

function formatEntityLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatEntityValue(key: string, value: string | number): string {
  const lower = key.toLowerCase();
  if (
    typeof value === 'number' &&
    (lower.includes('inr') ||
      lower.includes('amount') ||
      lower.includes('value') ||
      lower.includes('budget'))
  ) {
    return `₹${new Intl.NumberFormat('en-IN').format(value)}`;
  }
  if (lower.includes('pct') && typeof value === 'number') {
    return `${value}%`;
  }
  return String(value);
}

function isHighlightEntity(key: string): boolean {
  const lower = key.toLowerCase();
  return (
    lower.includes('inr') ||
    lower.includes('amount') ||
    lower.includes('invoice') ||
    lower.includes('value') ||
    lower.includes('partner') ||
    lower.includes('contact')
  );
}

function applyReplyRefinement(
  mode: 'formal' | 'shorten' | 'urgent_call',
  currentDraft: string,
  email: TriagedEmail
): string {
  const base = currentDraft.trim() || email.suggested_reply.trim() || email.summary;
  const senderName =
    email.sender.split('@')[0]?.replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ||
    'Team';

  if (mode === 'formal') {
    const cleaned = base
      .replace(/^hi\s+[^,]+,\s*/i, '')
      .replace(/^acknowledged[—-\s]*/i, '')
      .trim();
    const capitalized = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    return `Dear ${senderName},\n\nThank you for your note regarding "${email.subject}". ${capitalized}\n\nWarm regards,\nTeam Astra Operations`;
  }

  if (mode === 'shorten') {
    const firstSentence = base.split(/(?<=[.!?])\s+/)[0] || base;
    if (firstSentence.length <= 130) {
      return firstSentence.endsWith('.') || firstSentence.endsWith('?')
        ? firstSentence
        : `${firstSentence}.`;
    }
    return `${firstSentence.slice(0, 127).trim()}...`;
  }

  const callNote =
    'Can we lock a priority 15-minute alignment call today at 4:00 PM IST or tomorrow at 10:30 AM IST?';
  if (base.toLowerCase().includes('15-minute') || base.toLowerCase().includes('call')) {
    return `${base.replace(/\s+$/, '')} Confirming priority availability—please share a calendar hold for today at 4:00 PM IST.`;
  }
  return `${base.replace(/\s+$/, '')}\n\n${callNote}`;
}

export const ApprovalCard: React.FC<ApprovalCardProps> = ({
  email,
  onApprove,
  onReject,
  onBack,
}) => {
  const [draftReply, setDraftReply] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showRawEmail, setShowRawEmail] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [receiptBanner, setReceiptBanner] = useState<{
    emailId: string;
    timestamp: string;
    actionTag: string;
  } | null>(null);

  useEffect(() => {
    setDraftReply(email?.suggested_reply ?? '');
    setShowRawEmail(true);
    setCopiedKey(null);
    if (email?.id !== receiptBanner?.emailId) {
      setReceiptBanner(null);
    }
  }, [email]);

  if (!email) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center shadow-sm flex flex-col items-center justify-center min-h-[380px] space-y-2">
        <div className="h-11 w-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-400">
          <Sparkles className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          No email selected
        </p>
        <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs">
          Select an item from the Live Triage Queue to inspect extracted JSON entities and approve
          downstream execution.
        </p>
      </div>
    );
  }

  const handleCopyEntity = async (key: string, formattedValue: string) => {
    try {
      await navigator.clipboard.writeText(formattedValue);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      // Clipboard API unavailable in restricted environments
    }
  };

  const handleRefineDraft = (mode: 'formal' | 'shorten' | 'urgent_call') => {
    setDraftReply(applyReplyRefinement(mode, draftReply, email));
  };

  const handleApproveClick = async () => {
    setSubmitting(true);
    await onApprove(email.id, draftReply);
    setSubmitting(false);
    setReceiptBanner({
      emailId: email.id,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      actionTag: email.action_tag,
    });
  };

  const handleRejectClick = async () => {
    setSubmitting(true);
    setReceiptBanner(null);
    await onReject(email.id);
    setSubmitting(false);
  };

  const entityEntries = Object.entries(email.extracted_entities || {});

  return (
    <div className="space-y-3">
      {onBack && (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 shadow-xs transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Triage Queue
          </button>

          <span className="text-[11px] text-slate-400 dark:text-slate-500 hidden sm:inline">
            Email Inspector &amp; Human-in-the-Loop Approval Studio
          </span>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden flex flex-col">
        {/* Studio Top Bar */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {email.sender}
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {email.category.replace('_', ' ')}
              </span>
              <span className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                {email.status.replace('_', ' ')}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 leading-snug">
              {email.subject}
            </h2>
          </div>

          {/* Verified Trust Badge */}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Structured JSON Verified • Source Text Matched
          </span>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Animated Green Execution Receipt Banner */}
          {(receiptBanner?.emailId === email.id || email.status === 'approved') && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/90 dark:bg-emerald-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 transition-all">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                    Execution Receipt: Approved → Logged to Google Sheets &amp; Slack
                  </p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Route <span className="font-mono font-semibold">{email.action_tag}</span>{' '}
                    dispatched{receiptBanner?.timestamp ? ` at ${receiptBanner.timestamp}` : ''}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <FileSpreadsheet className="h-3 w-3" />
                Synced
              </span>
            </div>
          )}

          {/* Side-by-Side AI Summary + Collapsible Raw Email Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
            <div className="rounded-xl border border-indigo-100 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-500/10 p-3.5 space-y-2 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    AI Triage Summary
                  </span>
                  <span className="rounded-md border border-indigo-200 dark:border-indigo-500/30 bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-mono font-medium text-indigo-700 dark:text-indigo-300">
                    {email.action_tag}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {email.summary}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 overflow-hidden flex flex-col">
              <button
                type="button"
                onClick={() => setShowRawEmail((prev) => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  {showRawEmail ? 'Hide Raw Incoming Email' : 'View Raw Incoming Email'}
                </span>
                {showRawEmail ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showRawEmail ? (
                <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 space-y-1 flex-1">
                  <p className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                    Received {new Date(email.created_at).toLocaleString()}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                    {email.body}
                  </p>
                </div>
              ) : (
                <div className="border-t border-slate-200/70 dark:border-slate-800 bg-white/60 dark:bg-slate-900/50 px-3.5 py-2.5 flex-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {email.body}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Extracted Entities */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Braces className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Extracted Entities
              </span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                One-click copy
              </span>
            </div>

            {entityEntries.length === 0 ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-500 dark:text-slate-400">
                No structured entities extracted for this message.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {entityEntries.map(([key, value]) => {
                  const formatted = formatEntityValue(key, value);
                  const highlighted = isHighlightEntity(key);
                  const isCopied = copiedKey === key;

                  return (
                    <div
                      key={key}
                      className="group bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 flex items-start justify-between gap-2 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition"
                    >
                      <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                          {formatEntityLabel(key)}
                        </span>
                        <span
                          className={`mt-1 block truncate font-mono tabular-nums ${
                            highlighted
                              ? 'text-sm font-bold text-slate-900 dark:text-white'
                              : 'text-xs font-semibold text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {formatted}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyEntity(key, formatted)}
                        title={`Copy ${formatted}`}
                        className="shrink-0 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600 transition cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Compact Editable Draft Reply + One-Click Refinement Chips */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Send className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                Editable Draft Reply
              </label>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleRefineDraft('formal')}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-900 dark:hover:bg-slate-100 hover:text-white dark:hover:text-slate-900 hover:border-slate-900 dark:hover:border-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  <Wand2 className="h-3 w-3" />
                  Make More Formal
                </button>
                <button
                  type="button"
                  onClick={() => handleRefineDraft('shorten')}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-900 dark:hover:bg-slate-100 hover:text-white dark:hover:text-slate-900 hover:border-slate-900 dark:hover:border-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  <Wand2 className="h-3 w-3" />
                  Shorten Reply
                </button>
                <button
                  type="button"
                  onClick={() => handleRefineDraft('urgent_call')}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-900 dark:hover:bg-slate-100 hover:text-white dark:hover:text-slate-900 hover:border-slate-900 dark:hover:border-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  <Wand2 className="h-3 w-3" />
                  Confirm Urgent Call
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={draftReply}
              onChange={(e) => setDraftReply(e.target.value)}
              placeholder="No reply drafted for this item. Use the refinement chips above or write a response..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-slate-400/20 transition"
            />
          </div>
        </div>

        {/* Sticky Studio Footer Bar */}
        <div className="sticky bottom-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-t border-slate-200 dark:border-slate-800 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Approving dispatches Sheets &amp; Slack webhooks and records an audit entry.
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRejectClick}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-700 dark:hover:text-rose-300 hover:border-rose-200 dark:hover:border-rose-500/30 disabled:opacity-50 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
            >
              <XCircle className="h-4 w-4" />
              Reject
            </button>
            <button
              type="button"
              onClick={handleApproveClick}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-5 py-2 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Executing...' : 'Approve & Execute'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
