import React, { useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabaseClient';
import { TriagedEmail } from './types/email';
import { MOCK_EMAILS } from './data/mockEmails';
import { LoginScreen } from './components/LoginScreen';
import { MetricsBar } from './components/MetricsBar';
import { EmailQueue } from './components/EmailQueue';
import { ApprovalCard } from './components/ApprovalCard';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [emails, setEmails] = useState<TriagedEmail[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [safeFailMode, setSafeFailMode] = useState(false);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const fetchEmails = async () => {
    if (safeFailMode) {
      setEmails(MOCK_EMAILS);
      setSelectedId((prev) => prev ?? MOCK_EMAILS[0]?.id ?? null);
      return;
    }

    const { data, error } = await supabase
      .from('emails')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setEmails(data as TriagedEmail[]);
      setSelectedId((prev) => prev ?? data[0]?.id ?? null);
    }
  };

  useEffect(() => {
    if (!session && !safeFailMode) return;
    fetchEmails();

    if (safeFailMode) return;

    const channel = supabase
      .channel('realtime-emails')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'emails' },
        () => {
          fetchEmails();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, safeFailMode]);

  const handleSimulateBatch = async () => {
    setSimulating(true);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const sampleBatch = [
        {
          sender: 'billing@cloudinfra.in',
          subject: 'Overdue Invoice #INV-902 (₹1,45,000)',
          body: 'Invoice #INV-902 of ₹1,45,000 is past due. Please confirm payment today.',
        },
        {
          sender: 'ananya@vipenterprise.com',
          subject: 'Executive Partnership Call Tomorrow',
          body: 'Can we meet for 20 minutes tomorrow morning to finalize our enterprise rollout?',
        },
        {
          sender: 'updates@techdigest.io',
          subject: 'Weekly Engineering Roundup',
          body: 'Here are this week’s top developer articles and events.',
        },
      ];

      if (safeFailMode) {
        const localItems: TriagedEmail[] = sampleBatch.map((item, idx) => ({
          id: `sim-${Date.now()}-${idx}`,
          sender: item.sender,
          subject: item.subject,
          body: item.body,
          urgency_score: idx === 0 ? 'CRITICAL' : idx === 1 ? 'HIGH' : 'LOW',
          category: idx === 0 ? 'Billing' : idx === 1 ? 'VIP_Client' : 'Noise',
          action_tag: idx === 0 ? 'log_sheet' : idx === 1 ? 'flag_VIP' : 'ignore',
          summary: `Simulated triage for ${item.subject}`,
          suggested_reply: idx === 2 ? '' : 'Thanks for reaching out—our team is reviewing this right away.',
          extracted_entities: { subject: item.subject },
          status: idx === 2 ? 'auto_logged' : 'pending_approval',
          created_at: new Date().toISOString(),
        }));
        setEmails((prev) => [...localItems, ...prev]);
        return;
      }

      await fetch(`${supabaseUrl}/functions/v1/ingest-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emails: sampleBatch }),
      });
      await fetchEmails();
    } finally {
      setSimulating(false);
    }
  };

  const handleApprove = async (emailId: string, editedReply: string) => {
    if (safeFailMode) {
      setEmails((prev) =>
        prev.map((item) =>
          item.id === emailId ? { ...item, status: 'approved', suggested_reply: editedReply } : item
        )
      );
      return;
    }

    await supabase
      .from('emails')
      .update({ status: 'approved', suggested_reply: editedReply })
      .eq('id', emailId);
    await fetchEmails();
  };

  const handleReject = async (emailId: string) => {
    if (safeFailMode) {
      setEmails((prev) =>
        prev.map((item) => (item.id === emailId ? { ...item, status: 'rejected' } : item))
      );
      return;
    }

    await supabase.from('emails').update({ status: 'rejected' }).eq('id', emailId);
    await fetchEmails();
  };

  if (!session && !safeFailMode) {
    return <LoginScreen />;
  }

  const selectedEmail = emails.find((item) => item.id === selectedId) ?? null;

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: 24 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1>Smart Inbox Copilot</h1>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button type="button" onClick={handleSimulateBatch} disabled={simulating}>
            {simulating ? 'Simulating...' : 'Simulate Incoming Batch'}
          </button>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              type="checkbox"
              checked={safeFailMode}
              onChange={(e) => setSafeFailMode(e.target.checked)}
            />
            Safe-Fail Demo Mode
          </label>
          {session && (
            <button type="button" onClick={() => supabase.auth.signOut()}>
              Sign Out
            </button>
          )}
        </div>
      </header>

      <MetricsBar emails={emails} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 20 }}>
        <EmailQueue emails={emails} selectedId={selectedId} onSelect={(e) => setSelectedId(e.id)} />
        <ApprovalCard email={selectedEmail} onApprove={handleApprove} onReject={handleReject} />
      </div>
    </div>
  );
}
