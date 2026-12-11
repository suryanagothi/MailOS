import React, { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, Sparkles, Braces, Send } from 'lucide-react';
import { TriagedEmail } from '../types/email';

interface ApprovalCardProps {
  email: TriagedEmail | null;
  onApprove: (emailId: string, editedReply: string) => Promise<void> | void;
  onReject: (emailId: string) => Promise<void> | void;
}

export const ApprovalCard: React.FC<ApprovalCardProps> = ({ email, onApprove, onReject }) => {
  const [draftReply, setDraftReply] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setDraftReply(email?.suggested_reply ?? '');
  }, [email]);

  if (!email) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-8 text-center text-sm text-slate-400 h-full flex items-center justify-center">
        Select an email from the triage queue to inspect AI entities and approve actions.
      </div>
    );
  }

  const handleApproveClick = async () => {
    setSubmitting(true);
    await onApprove(email.id, draftReply);
    setSubmitting(false);
  };

  const handleRejectClick = async () => {
    setSubmitting(true);
    await onReject(email.id);
    setSubmitting(false);
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-5">
      <div className="border-b border-slate-800 pb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>From:</span>
            <span className="font-medium text-slate-200">{email.sender}</span>
          </div>
          <h2 className="text-lg font-semibold text-white">{email.subject}</h2>
        </div>
        <span className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200">
          Status: {email.status.replace('_', ' ')}
        </span>
      </div>

      <div className="rounded-lg bg-slate-950/70 border border-slate-800/90 p-3.5 text-xs leading-relaxed text-slate-300">
        {email.body}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            AI Decision Breakdown
          </span>
          <span className="rounded-md bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 text-[11px] font-mono text-indigo-200">
            action_tag: {email.action_tag}
          </span>
        </div>
        <p className="text-sm text-slate-200 bg-slate-950/50 rounded-lg border border-slate-800 p-3">
          {email.summary}
        </p>
      </div>

      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <Braces className="h-4 w-4 text-emerald-400" />
          Extracted Entities
        </span>
        <pre className="rounded-lg bg-slate-950 border border-slate-800 p-3 text-xs font-mono text-emerald-300 overflow-x-auto">
          {JSON.stringify(email.extracted_entities, null, 2)}
        </pre>
      </div>

      <div className="space-y-2">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <Send className="h-3.5 w-3.5 text-sky-400" />
          Editable Draft Reply
        </label>
        <textarea
          rows={4}
          value={draftReply}
          onChange={(e) => setDraftReply(e.target.value)}
          placeholder="No reply drafted for this item..."
          className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-800">
        <button
          type="button"
          onClick={handleRejectClick}
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-50 px-4 py-2.5 text-sm font-medium text-rose-200 transition"
        >
          <XCircle className="h-4 w-4" />
          Reject
        </button>
        <button
          type="button"
          onClick={handleApproveClick}
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white transition"
        >
          <CheckCircle2 className="h-4 w-4" />
          {submitting ? 'Executing...' : 'Approve & Execute'}
        </button>
      </div>
    </div>
  );
};
