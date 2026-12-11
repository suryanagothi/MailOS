import React, { useState, useEffect, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  LogOut,
  Play,
  ShieldAlert,
  WifiOff,
  Wifi,
  Sparkles,
} from 'lucide-react';
import { supabase } from './lib/supabaseClient';
import { TriagedEmail } from './types/email';
import { mockEmails } from './data/mockEmails';
import { LoginScreen } from './components/LoginScreen';
import { MetricsBar } from './components/MetricsBar';
import { EmailQueue } from './components/EmailQueue';
import { ApprovalCard } from './components/ApprovalCard';

const INGEST_URL = import.meta.env.VITE_INGEST_FUNCTION_URL;

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [emails, setEmails] = useState<TriagedEmail[]>([]);
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [isSafeFailMode, setIsSafeFailMode] = useState(false);
  const [simulatingBatch, setSimulatingBatch] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const loadLiveEmails = useCallback(async () => {
    const { data, error } = await supabase
      .from('emails')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const typed = data as TriagedEmail[];
      setEmails(typed);
      setSelectedEmailId((prev) => prev ?? typed[0]?.id ?? null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setAuthChecking(false);
      if (data.session && !isSafeFailMode) {
        loadLiveEmails();
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setAuthChecking(false);
        if (nextSession && !isSafeFailMode) {
          loadLiveEmails();
        }
      }
    );

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [isSafeFailMode, loadLiveEmails]);

  const handleToggleSafeFailMode = (nextSafeFail: boolean) => {
    setIsSafeFailMode(nextSafeFail);
    setStatusBanner(null);
    if (nextSafeFail) {
      setEmails(mockEmails);
      setSelectedEmailId(mockEmails[0]?.id ?? null);
    } else if (session) {
      loadLiveEmails();
    }
  };

  const handleEnableOfflineDemoFromLogin = () => {
    setIsSafeFailMode(true);
    setEmails(mockEmails);
    setSelectedEmailId(mockEmails[0]?.id ?? null);
    setStatusBanner('Safe-Fail Demo Mode active (offline local dataset).');
  };

  const handleSimulateIncomingBatch = async () => {
    if (isSafeFailMode) {
      const simulatedBatch: TriagedEmail[] = [
        {
          id: `sim-${Date.now()}-1`,
          sender: 'finance@tridentlogistics.in',
          subject: 'Overdue Vendor Invoice #INV-9042 — ₹1,45,000 Due',
          body: 'Final reminder for overdue invoice #INV-9042 totaling ₹1,45,000.',
          urgency_score: 'CRITICAL',
          category: 'Billing',
          action_tag: 'log_sheet',
          summary: 'Critical overdue invoice of ₹1,45,000 (#INV-9042) flagged for immediate logging.',
          suggested_reply: 'Hi Trident Finance, we have queued Invoice #INV-9042 (₹1,45,000) for priority approval today.',
          extracted_entities: { invoice_id: 'INV-9042', amount_inr: 145000, status: 'overdue' },
          status: 'pending_approval',
          created_at: new Date().toISOString(),
        },
        {
          id: `sim-${Date.now()}-2`,
          sender: 'vikram.nair@horizonventures.vc',
          subject: 'VIP Partner Intro & Live Demo Request',
          body: 'Would love a 15-minute walkthrough with our partner team this week.',
          urgency_score: 'HIGH',
          category: 'VIP_Client',
          action_tag: 'flag_VIP',
          summary: 'High-priority VIP partner requesting a 15-minute product demo.',
          suggested_reply: 'Hi Vikram, delighted to set up a 15-minute walkthrough—what time slots suit your partners?',
          extracted_entities: { partner: 'Horizon Ventures', meeting_mins: 15 },
          status: 'pending_approval',
          created_at: new Date().toISOString(),
        },
        {
          id: `sim-${Date.now()}-3`,
          sender: 'updates@cloudpulse-digest.io',
          subject: 'Monthly Infrastructure Digest — December Edition',
          body: 'Release notes and community roundups for December.',
          urgency_score: 'LOW',
          category: 'Noise',
          action_tag: 'ignore',
          summary: 'Low-priority monthly digest automatically categorized as noise.',
          suggested_reply: '',
          extracted_entities: { edition: 'December' },
          status: 'auto_logged',
          created_at: new Date().toISOString(),
        },
      ];

      setEmails((prev) => [...simulatedBatch, ...prev]);
      setSelectedEmailId(simulatedBatch[0].id);
      setStatusBanner('Simulated 3 incoming emails in Safe-Fail Demo Mode.');
      return;
    }

    if (!INGEST_URL) {
      setStatusBanner('Missing VITE_INGEST_FUNCTION_URL in .env.local.');
      return;
    }

    setSimulatingBatch(true);
    setStatusBanner(null);

    const samplePayload = {
      emails: [
        {
          sender: 'finance@tridentlogistics.in',
          subject: 'Overdue Vendor Invoice #INV-9042 — ₹1,45,000 Due',
          body: 'Final reminder for overdue invoice #INV-9042 totaling ₹1,45,000.',
        },
        {
          sender: 'vikram.nair@horizonventures.vc',
          subject: 'VIP Partner Intro & Live Demo Request',
          body: 'Would love a 15-minute walkthrough with our partner team this week.',
        },
        {
          sender: 'updates@cloudpulse-digest.io',
          subject: 'Monthly Infrastructure Digest — December Edition',
          body: 'Release notes and community roundups for December.',
        },
      ],
    };

    try {
      const res = await fetch(INGEST_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(import.meta.env.VITE_SUPABASE_ANON_KEY
            ? { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY }
            : {}),
        },
        body: JSON.stringify(samplePayload),
      });

      if (!res.ok) {
        throw new Error(`Ingest returned ${res.status}`);
      }

      setStatusBanner('Dispatched 3 sample emails to ingest-email—Realtime feed updating...');
      await loadLiveEmails();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Batch simulation failed';
      setStatusBanner(`${msg}. Tip: Toggle Safe-Fail Demo Mode if offline or rate-limited.`);
    } finally {
      setSimulatingBatch(false);
    }
  };

  const handleApprove = async (emailId: string, editedReply: string) => {
    if (isSafeFailMode) {
      setEmails((prev) =>
        prev.map((item) =>
          item.id === emailId
            ? { ...item, status: 'approved', suggested_reply: editedReply }
            : item
        )
      );
      setStatusBanner('Approved & executed locally in Safe-Fail Demo Mode.');
      return;
    }

    const { error } = await supabase
      .from('emails')
      .update({
        status: 'approved',
        suggested_reply: editedReply,
      })
      .eq('id', emailId);

    if (error) {
      setStatusBanner(`Approve failed: ${error.message}`);
      return;
    }

    setEmails((prev) =>
      prev.map((item) =>
        item.id === emailId
          ? { ...item, status: 'approved', suggested_reply: editedReply }
          : item
      )
    );
    setStatusBanner('Approved in Postgres—downstream webhook triggered.');
  };

  const handleReject = async (emailId: string) => {
    if (isSafeFailMode) {
      setEmails((prev) =>
        prev.map((item) =>
          item.id === emailId ? { ...item, status: 'rejected' } : item
        )
      );
      setStatusBanner('Marked as rejected in Safe-Fail Demo Mode.');
      return;
    }

    const { error } = await supabase
      .from('emails')
      .update({ status: 'rejected' })
      .eq('id', emailId);

    if (error) {
      setStatusBanner(`Reject failed: ${error.message}`);
      return;
    }

    setEmails((prev) =>
      prev.map((item) =>
        item.id === emailId ? { ...item, status: 'rejected' } : item
      )
    );
    setStatusBanner('Marked as rejected.');
  };

  const handleSignOut = async () => {
    setIsSafeFailMode(false);
    await supabase.auth.signOut();
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Checking session...
      </div>
    );
  }

  if (!session && !isSafeFailMode) {
    return <LoginScreen onEnableOfflineDemo={handleEnableOfflineDemoFromLogin} />;
  }

  const selectedEmail =
    emails.find((item) => item.id === selectedEmailId) ?? emails[0] ?? null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-white leading-tight">
                Smart Inbox Copilot
              </h1>
              <p className="text-[11px] text-slate-400">
                {session?.user?.email ?? 'Offline Judge Demo'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSimulateIncomingBatch}
              disabled={simulatingBatch}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white transition"
            >
              <Play className="h-3.5 w-3.5" />
              {simulatingBatch ? 'Simulating...' : 'Simulate Incoming Batch'}
            </button>

            <button
              type="button"
              onClick={() => handleToggleSafeFailMode(!isSafeFailMode)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                isSafeFailMode
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                  : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {isSafeFailMode ? (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-amber-300" />
                  Safe-Fail Demo Mode: ON
                </>
              ) : (
                <>
                  <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                  Safe-Fail Demo Mode: OFF
                </>
              )}
            </button>

            {session && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {statusBanner && (
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-xs text-indigo-200 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-indigo-400 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}

        <MetricsBar emails={emails} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <EmailQueue
              emails={emails}
              setEmails={setEmails}
              selectedEmailId={selectedEmail?.id ?? null}
              onSelectEmail={(item) => setSelectedEmailId(item.id)}
              isSafeFailMode={isSafeFailMode}
            />
          </div>

          <div className="lg:col-span-7">
            <ApprovalCard
              email={selectedEmail}
              onApprove={handleApprove}
              onReject={handleReject}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
