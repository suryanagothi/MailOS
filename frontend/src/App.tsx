import React, { useState, useEffect, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Play,
  ShieldAlert,
  WifiOff,
  Wifi,
  History,
  Loader2,
  X,
  CheckCircle2,
  XCircle,
  Zap,
  FileSpreadsheet,
  Menu,
  Plug,
  SlidersHorizontal,
  Mail,
  Sparkles,
  MessageSquare,
  ShieldCheck,
  Sun,
  Moon,
} from 'lucide-react';
import { supabase } from './lib/supabaseClient';
import { TriagedEmail } from './types/email';
import { mockEmails } from './data/mockEmails';
import { LoginScreen } from './components/LoginScreen';
import { MetricsBar } from './components/MetricsBar';
import { EmailQueue, QueueFilterTab } from './components/EmailQueue';
import { ApprovalCard } from './components/ApprovalCard';
import { Sidebar, WorkspaceNavId } from './components/Sidebar';

const INGEST_URL = import.meta.env.VITE_INGEST_FUNCTION_URL;

interface AuditTrailEntry {
  id: string;
  action: string;
  detail: string;
  subject: string;
  sender: string;
  timestamp: string;
  kind: 'approved' | 'rejected' | 'ingested' | 'system';
  mode: 'Realtime' | 'Safe-Fail Demo';
}

interface IntegrationItem {
  id: 'gmail' | 'gemini' | 'sheets' | 'slack';
  name: string;
  description: string;
  statusText: string;
  enabled: boolean;
}

type IndustryPresetId = 'tech_agency' | 'logistics_billing' | 'saas_support';

const INDUSTRY_PRESETS: Record<
  IndustryPresetId,
  {
    label: string;
    sheetName: string;
    slackChannel: string;
    urgencyThreshold: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  }
> = {
  tech_agency: {
    label: 'Tech Agency',
    sheetName: 'Astra_Client_Retainers_Ledger',
    slackChannel: '#vip-client-retainers',
    urgencyThreshold: 'HIGH',
  },
  logistics_billing: {
    label: 'Logistics & Billing',
    sheetName: 'Vendor_Invoices_Overdue_2026',
    slackChannel: '#finance-ap-escalations',
    urgencyThreshold: 'CRITICAL',
  },
  saas_support: {
    label: 'SaaS Support',
    sheetName: 'Enterprise_SLA_Incidents',
    slackChannel: '#sla-oncall-alerts',
    urgencyThreshold: 'HIGH',
  },
};

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [emails, setEmails] = useState<TriagedEmail[]>([]);
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [inspectedEmailId, setInspectedEmailId] = useState<string | null>(null);
  const [isSafeFailMode, setIsSafeFailMode] = useState(false);
  const [simulatingBatch, setSimulatingBatch] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Theme State (Light default, synced with .dark root class)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('mailos-theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    try {
      window.localStorage.setItem('mailos-theme', isDarkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDarkMode]);

  // Collapsible Sidebar & Drawers (collapsed by default)
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<WorkspaceNavId>('inbox');
  const [queueTab, setQueueTab] = useState<QueueFilterTab>('all');
  const [auditDrawerOpen, setAuditDrawerOpen] = useState(false);
  const [integrationsOpen, setIntegrationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Integrations State
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([
    {
      id: 'gmail',
      name: 'Gmail Poller',
      description: 'Ingests unread threads and strips signature noise before triage.',
      statusText: 'Healthy • Webhook active',
      enabled: true,
    },
    {
      id: 'gemini',
      name: 'Gemini 2.5 Flash',
      description: 'Structured JSON entity extraction and urgency scoring engine.',
      statusText: 'Connected • Schema locked',
      enabled: true,
    },
    {
      id: 'sheets',
      name: 'Google Sheets Ledger',
      description: 'Appends approved billing and VIP escalation records automatically.',
      statusText: 'Synced • Row append ready',
      enabled: true,
    },
    {
      id: 'slack',
      name: 'Slack VIP Alerts',
      description: 'Dispatches instant block-kit alerts for CRITICAL & VIP_Client threads.',
      statusText: 'Online • Instant webhook',
      enabled: true,
    },
  ]);

  // Copilot Rules & Settings State
  const [industryPreset, setIndustryPreset] =
    useState<IndustryPresetId>('logistics_billing');
  const [urgencyThreshold, setUrgencyThreshold] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM'>(
    'HIGH'
  );
  const [pollingInterval, setPollingInterval] = useState<'1m' | '5m'>('1m');
  const [humanGuardrail, setHumanGuardrail] = useState(true);
  const [targetSheet, setTargetSheet] = useState(
    INDUSTRY_PRESETS.logistics_billing.sheetName
  );
  const [targetSlackChannel, setTargetSlackChannel] = useState(
    INDUSTRY_PRESETS.logistics_billing.slackChannel
  );

  const [auditLogs, setAuditLogs] = useState<AuditTrailEntry[]>([
    {
      id: 'audit-init',
      action: 'Copilot Pipeline Initialized',
      detail: 'MindEngine structured triage & downstream webhook connectors ready.',
      subject: 'System Health Check',
      sender: 'mindengine@team-astra.ai',
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      kind: 'system',
      mode: 'Realtime',
    },
  ]);

  const appendAuditLog = useCallback(
    (entry: Omit<AuditTrailEntry, 'id' | 'timestamp'>) => {
      setAuditLogs((prev) => [
        {
          ...entry,
          id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        },
        ...prev,
      ]);
    },
    []
  );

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

  useEffect(() => {
    if (!session || isSafeFailMode) return;

    const channel = supabase
      .channel('emails-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'emails' },
        () => {
          loadLiveEmails();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, isSafeFailMode, loadLiveEmails]);

  useEffect(() => {
    if (!inspectedEmailId) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) {
        return;
      }
      setInspectedEmailId(null);
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [inspectedEmailId]);

  const handleSelectNav = (nav: WorkspaceNavId) => {
    if (nav === 'inbox') {
      setActiveNav('inbox');
      setQueueTab('all');
      setInspectedEmailId(null);
      setAuditDrawerOpen(false);
      setIntegrationsOpen(false);
      setSettingsOpen(false);
      return;
    }
    if (nav === 'escalations') {
      setActiveNav('escalations');
      setQueueTab('critical_vip');
      setInspectedEmailId(null);
      setAuditDrawerOpen(false);
      setIntegrationsOpen(false);
      setSettingsOpen(false);
      return;
    }
    if (nav === 'audit') {
      setAuditDrawerOpen(true);
      return;
    }
    if (nav === 'integrations') {
      setIntegrationsOpen(true);
      return;
    }
    if (nav === 'settings') {
      setSettingsOpen(true);
    }
  };

  const handleQueueTabChange = (tab: QueueFilterTab) => {
    setQueueTab(tab);
    setActiveNav(tab === 'critical_vip' ? 'escalations' : 'inbox');
  };

  const handleToggleIntegration = (id: IntegrationItem['id']) => {
    setIntegrations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))
    );
  };

  const handleApplyIndustryPreset = (presetId: IndustryPresetId) => {
    const preset = INDUSTRY_PRESETS[presetId];
    setIndustryPreset(presetId);
    setTargetSheet(preset.sheetName);
    setTargetSlackChannel(preset.slackChannel);
    setUrgencyThreshold(preset.urgencyThreshold);
  };

  const handleToggleSafeFailMode = (nextSafeFail: boolean) => {
    setIsSafeFailMode(nextSafeFail);
    setStatusBanner(null);
    setInspectedEmailId(null);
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
    setInspectedEmailId(null);
    setStatusBanner('Safe-Fail Demo Mode active (offline local dataset).');
  };

  const handleSimulateIncomingBatch = async () => {
    if (isSafeFailMode) {
      setSimulatingBatch(true);
      await new Promise((resolve) => window.setTimeout(resolve, 350));

      const simulatedBatch: TriagedEmail[] = [
        {
          id: `sim-${Date.now()}-1`,
          sender: 'finance@tridentlogistics.in',
          subject: 'Overdue Vendor Invoice #INV-9042 — ₹1,45,000 Due',
          body: 'Final reminder for overdue invoice #INV-9042 totaling ₹1,45,000.',
          urgency_score: 'CRITICAL',
          category: 'Billing',
          action_tag: 'log_sheet',
          summary:
            'Critical overdue invoice of ₹1,45,000 (#INV-9042) flagged for immediate logging.',
          suggested_reply:
            'Hi Trident Finance, we have queued Invoice #INV-9042 (₹1,45,000) for priority approval today.',
          extracted_entities: {
            invoice_id: 'INV-9042',
            amount_inr: 145000,
            status: 'overdue',
          },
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
          suggested_reply:
            'Hi Vikram, delighted to set up a 15-minute walkthrough—what time slots suit your partners?',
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
      setSimulatingBatch(false);
      setStatusBanner('Simulated 3 incoming emails in Safe-Fail Demo Mode.');
      appendAuditLog({
        action: 'Batch Ingested → 3 Emails Triaged',
        detail: 'Classified CRITICAL Billing, HIGH VIP_Client, and LOW Noise items.',
        subject: 'Simulated Incoming Batch (3 messages)',
        sender: 'ingest-simulator@team-astra.ai',
        kind: 'ingested',
        mode: 'Safe-Fail Demo',
      });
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
      appendAuditLog({
        action: 'Batch Dispatched → Edge Function Triage',
        detail: 'Sent 3 incoming emails to ingest-email for live AI classification.',
        subject: 'Live Incoming Batch (3 messages)',
        sender: 'ingest-email@supabase.edge',
        kind: 'ingested',
        mode: 'Realtime',
      });
      await loadLiveEmails();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Batch simulation failed';
      setStatusBanner(`${msg}. Tip: Toggle Safe-Fail Demo Mode if offline or rate-limited.`);
    } finally {
      setSimulatingBatch(false);
    }
  };

  const handleApprove = async (emailId: string, editedReply: string) => {
    const targetEmail = emails.find((item) => item.id === emailId);

    if (isSafeFailMode) {
      setEmails((prev) =>
        prev.map((item) =>
          item.id === emailId
            ? { ...item, status: 'approved', suggested_reply: editedReply }
            : item
        )
      );
      setStatusBanner(
        `Approved & logged to ${targetSheet} + ${targetSlackChannel} (Safe-Fail Demo Mode).`
      );
      appendAuditLog({
        action: 'Approved → Logged to Google Sheets & Slack',
        detail: `Appended row to ${targetSheet} & alerted ${targetSlackChannel} via "${targetEmail?.action_tag ?? 'execute'}".`,
        subject: targetEmail?.subject ?? 'Triaged Email',
        sender: targetEmail?.sender ?? 'unknown',
        kind: 'approved',
        mode: 'Safe-Fail Demo',
      });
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
    appendAuditLog({
      action: 'Approved → Logged to Google Sheets & Slack',
      detail: `Committed to Postgres & triggered ${targetSheet} / ${targetSlackChannel} webhook.`,
      subject: targetEmail?.subject ?? 'Triaged Email',
      sender: targetEmail?.sender ?? 'unknown',
      kind: 'approved',
      mode: 'Realtime',
    });
  };

  const handleReject = async (emailId: string) => {
    const targetEmail = emails.find((item) => item.id === emailId);

    if (isSafeFailMode) {
      setEmails((prev) =>
        prev.map((item) =>
          item.id === emailId ? { ...item, status: 'rejected' } : item
        )
      );
      setStatusBanner('Marked as rejected in Safe-Fail Demo Mode.');
      appendAuditLog({
        action: 'Rejected → Halted Downstream Execution',
        detail: 'Human reviewer rejected suggested reply and suppressed outbound action.',
        subject: targetEmail?.subject ?? 'Triaged Email',
        sender: targetEmail?.sender ?? 'unknown',
        kind: 'rejected',
        mode: 'Safe-Fail Demo',
      });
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
    appendAuditLog({
      action: 'Rejected → Halted Downstream Execution',
      detail: 'Status updated to rejected in Postgres.',
      subject: targetEmail?.subject ?? 'Triaged Email',
      sender: targetEmail?.sender ?? 'unknown',
      kind: 'rejected',
      mode: 'Realtime',
    });
  };

  const handleSignOut = async () => {
    setIsSafeFailMode(false);
    setInspectedEmailId(null);
    await supabase.auth.signOut();
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-sans antialiased flex items-center justify-center text-sm gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
        <span>Verifying workspace session...</span>
      </div>
    );
  }

  if (!session && !isSafeFailMode) {
    return <LoginScreen onEnableOfflineDemo={handleEnableOfflineDemoFromLogin} />;
  }

  const inspectedEmail = inspectedEmailId
    ? emails.find((item) => item.id === inspectedEmailId) ?? null
    : null;

  const escalationCount = emails.filter(
    (e) => e.urgency_score === 'CRITICAL' || e.category === 'VIP_Client'
  ).length;
  const activeIntegrationsCount = integrations.filter((i) => i.enabled).length;
  const userEmail = session?.user?.email ?? 'demo@inboxcopilot.app';
  const viewTitle = inspectedEmail
    ? 'Email Inspector'
    : activeNav === 'escalations'
      ? 'VIP & Billing Escalations'
      : 'Inbox Command Center';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased transition-colors">
      {/* Collapsible Hover-and-Drag Left Workspace Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onOpen={() => setSidebarOpen(true)}
        onClose={() => setSidebarOpen(false)}
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        totalCount={emails.length}
        escalationCount={escalationCount}
        auditCount={auditLogs.length}
        activeIntegrationsCount={activeIntegrationsCount}
        userEmail={userEmail}
        isSafeFailMode={isSafeFailMode}
        hasSession={Boolean(session)}
        onSignOut={handleSignOut}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
      />

      {/* Full-Width Top Utility Bar */}
      <header className="h-14 px-4 sm:px-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle workspace sidebar"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <h1 className="text-sm sm:text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">
            {viewTitle}
          </h1>

          <span className="hidden lg:inline-flex items-center rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            {INDUSTRY_PRESETS[industryPreset].label} • {pollingInterval} poll
          </span>

          {/* Blue Connected Indicator / Safe-Fail Badge */}
          {isSafeFailMode ? (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
              </span>
              Safe-Fail Demo
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
              </span>
              Connected
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Dark / Light Mode Switcher */}
          <button
            type="button"
            onClick={() => setIsDarkMode((prev) => !prev)}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 p-1.5 text-slate-600 dark:text-slate-200 transition cursor-pointer"
          >
            {isDarkMode ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-600" />
            )}
          </button>

          <button
            type="button"
            onClick={handleSimulateIncomingBatch}
            disabled={simulatingBatch}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-900 shadow-xs transition cursor-pointer"
          >
            {simulatingBatch ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-300 dark:text-indigo-600" />
            ) : (
              <Play className="h-3.5 w-3.5 text-indigo-300 dark:text-indigo-600" />
            )}
            <span className="hidden sm:inline">
              {simulatingBatch ? 'Simulating Batch...' : 'Simulate Incoming Batch'}
            </span>
            <span className="sm:hidden">{simulatingBatch ? 'Running...' : 'Simulate'}</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={isSafeFailMode}
            onClick={() => handleToggleSafeFailMode(!isSafeFailMode)}
            className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              isSafeFailMode
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            {isSafeFailMode ? (
              <WifiOff className="h-3.5 w-3.5 text-amber-500" />
            ) : (
              <Wifi className="h-3.5 w-3.5 text-blue-500" />
            )}
            <span className="hidden sm:inline">Demo Switch</span>
            <span
              className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                isSafeFailMode ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-700'
              }`}
            >
              <span
                className={`h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
                  isSafeFailMode ? 'translate-x-3' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>
      </header>

      {/* Main 100%-Width Workspace Canvas */}
      <main className="flex-1 px-4 sm:px-6 py-5 space-y-5 w-full max-w-[1600px] mx-auto">
        {statusBanner && (
          <div className="rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-500/10 px-4 py-2 text-xs text-indigo-900 dark:text-indigo-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="font-medium">{statusBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              aria-label="Dismiss notification"
              className="text-indigo-500 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-white p-0.5 rounded cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Full-Width View: Either Triage Queue (with KPI strip) OR Dedicated Email Inspector */}
        {inspectedEmail ? (
          <ApprovalCard
            email={inspectedEmail}
            onApprove={handleApprove}
            onReject={handleReject}
            onBack={() => setInspectedEmailId(null)}
          />
        ) : (
          <>
            <MetricsBar emails={emails} />
            <EmailQueue
              emails={emails}
              selectedId={selectedEmailId}
              onSelect={(item: TriagedEmail) => {
                setSelectedEmailId(item.id);
                setInspectedEmailId(item.id);
              }}
              activeTab={queueTab}
              onTabChange={handleQueueTabChange}
            />
          </>
        )}
      </main>

      {/* Execution Audit Trail Slide-Over Drawer */}
      {auditDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setAuditDrawerOpen(false)}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
          />

          <aside className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center">
                  <History className="h-4 w-4 text-indigo-300" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Execution Audit Trail
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Google Sheets &amp; Slack dispatch history
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAuditDrawerOpen(false)}
                aria-label="Close audit trail"
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/50 dark:bg-slate-950/60">
              {auditLogs.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        entry.kind === 'approved'
                          ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : entry.kind === 'rejected'
                            ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300'
                            : entry.kind === 'ingested'
                              ? 'border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {entry.kind === 'approved' && <CheckCircle2 className="h-3 w-3" />}
                      {entry.kind === 'rejected' && <XCircle className="h-3 w-3" />}
                      {entry.kind === 'ingested' && <Zap className="h-3 w-3" />}
                      {entry.kind === 'system' && <FileSpreadsheet className="h-3 w-3" />}
                      {entry.action}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                      {entry.timestamp}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {entry.subject}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {entry.detail}
                  </p>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 dark:text-slate-500">
                    <span className="truncate max-w-[220px]">{entry.sender}</span>
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      {entry.mode}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Connected Integrations Modal Drawer */}
      {integrationsOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setIntegrationsOpen(false)}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
          />

          <aside className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center">
                  <Plug className="h-4 w-4 text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Connected Integrations
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Live health &amp; pipeline connector switches
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIntegrationsOpen(false)}
                aria-label="Close integrations"
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/50 dark:bg-slate-950/60">
              {integrations.map((item) => {
                const Icon =
                  item.id === 'gmail'
                    ? Mail
                    : item.id === 'gemini'
                      ? Sparkles
                      : item.id === 'sheets'
                        ? FileSpreadsheet
                        : MessageSquare;

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {item.name}
                            </h3>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                item.enabled
                                  ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  item.enabled ? 'bg-emerald-500' : 'bg-slate-400'
                                }`}
                              />
                              {item.enabled ? 'Active' : 'Paused'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.enabled}
                        onClick={() => handleToggleIntegration(item.id)}
                        className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                          item.enabled ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                            item.enabled ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{item.statusText}</span>
                      <span className="font-mono text-slate-400 dark:text-slate-500">v2.5</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* Copilot Rules & Settings Drawer */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setSettingsOpen(false)}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
          />

          <aside className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center">
                  <SlidersHorizontal className="h-4 w-4 text-indigo-300" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Copilot Rules &amp; Settings
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Industry routing presets &amp; approval guardrails
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50/50 dark:bg-slate-950/60">
              {/* Business Industry Presets */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 shadow-xs">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Business Industry Preset
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Auto-configures target ledger, Slack channel &amp; escalation threshold.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {(Object.keys(INDUSTRY_PRESETS) as IndustryPresetId[]).map((presetKey) => {
                    const preset = INDUSTRY_PRESETS[presetKey];
                    const selected = industryPreset === presetKey;
                    return (
                      <button
                        key={presetKey}
                        type="button"
                        onClick={() => handleApplyIndustryPreset(presetKey)}
                        className={`w-full text-left rounded-lg border px-3 py-2.5 transition cursor-pointer flex items-center justify-between ${
                          selected
                            ? 'border-slate-900 dark:border-indigo-500 bg-slate-900 dark:bg-indigo-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold">{preset.label}</p>
                          <p
                            className={`text-[10px] font-mono mt-0.5 ${
                              selected ? 'text-slate-300 dark:text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {preset.sheetName} • {preset.slackChannel}
                          </p>
                        </div>
                        {selected && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Auto-Urgency Threshold & Polling Interval */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 shadow-xs">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Auto-Urgency Escalation Threshold
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['CRITICAL', 'HIGH', 'MEDIUM'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setUrgencyThreshold(level)}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                          urgencyThreshold === level
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Gmail Polling Interval
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: '1m' as const, label: 'Every 1 min (Realtime)' },
                      { id: '5m' as const, label: 'Every 5 min (Batch)' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPollingInterval(opt.id)}
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                          pollingInterval === opt.id
                            ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Human-Approval Guardrail & Targets */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      Human-Approval Guardrail
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Require explicit review before sending replies or logging financial rows.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={humanGuardrail}
                    onClick={() => setHumanGuardrail((prev) => !prev)}
                    className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                      humanGuardrail ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                        humanGuardrail ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Target Google Sheet Ledger
                    </label>
                    <input
                      type="text"
                      value={targetSheet}
                      onChange={(e) => setTargetSheet(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Target Slack Alert Channel
                    </label>
                    <input
                      type="text"
                      value={targetSlackChannel}
                      onChange={(e) => setTargetSlackChannel(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default App;
