import React, { useRef } from 'react';
import {
  Inbox,
  Flame,
  History,
  Plug,
  SlidersHorizontal,
  Sparkles,
  LogOut,
  Wifi,
  WifiOff,
  X,
  Sun,
  Moon,
} from 'lucide-react';

export type WorkspaceNavId =
  | 'inbox'
  | 'escalations'
  | 'audit'
  | 'integrations'
  | 'settings';

interface SidebarProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  activeNav: WorkspaceNavId;
  onSelectNav: (nav: WorkspaceNavId) => void;
  totalCount: number;
  escalationCount: number;
  auditCount: number;
  activeIntegrationsCount: number;
  userEmail: string;
  isSafeFailMode: boolean;
  hasSession: boolean;
  onSignOut: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onOpen,
  onClose,
  activeNav,
  onSelectNav,
  totalCount,
  escalationCount,
  auditCount,
  activeIntegrationsCount,
  userEmail,
  isSafeFailMode,
  hasSession,
  onSignOut,
  isDarkMode,
  onToggleDarkMode,
}) => {
  const edgeDragStartX = useRef<number | null>(null);
  const drawerDragStartX = useRef<number | null>(null);

  const handleEdgePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    edgeDragStartX.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleEdgePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (edgeDragStartX.current === null) return;
    const deltaX = e.clientX - edgeDragStartX.current;
    if (deltaX > 30) {
      edgeDragStartX.current = null;
      onOpen();
    }
  };

  const handleEdgePointerUp = () => {
    edgeDragStartX.current = null;
  };

  const handleDrawerPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    drawerDragStartX.current = e.clientX;
  };

  const handleDrawerPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (drawerDragStartX.current === null) return;
    const deltaX = e.clientX - drawerDragStartX.current;
    if (deltaX < -30) {
      drawerDragStartX.current = null;
      onClose();
    }
  };

  const handleDrawerPointerUp = () => {
    drawerDragStartX.current = null;
  };

  const navItems: {
    id: WorkspaceNavId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeTone?: 'slate' | 'rose' | 'indigo' | 'emerald';
  }[] = [
    {
      id: 'inbox',
      label: 'Inbox Command Center',
      icon: Inbox,
      badge: totalCount,
      badgeTone: 'indigo',
    },
    {
      id: 'escalations',
      label: 'VIP & Billing Escalations',
      icon: Flame,
      badge: escalationCount,
      badgeTone: escalationCount > 0 ? 'rose' : 'slate',
    },
    {
      id: 'audit',
      label: 'Execution Audit Trail',
      icon: History,
      badge: auditCount,
      badgeTone: 'slate',
    },
    {
      id: 'integrations',
      label: 'Connected Integrations',
      icon: Plug,
      badge: `${activeIntegrationsCount}/4`,
      badgeTone: 'emerald',
    },
    {
      id: 'settings',
      label: 'Copilot Rules & Settings',
      icon: SlidersHorizontal,
    },
  ];

  const getBadgeClasses = (
    tone: 'slate' | 'rose' | 'indigo' | 'emerald' = 'slate',
    isActive: boolean
  ) => {
    if (isActive) {
      return 'bg-white/20 text-white border-white/20';
    }
    switch (tone) {
      case 'rose':
        return 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30';
      case 'indigo':
        return 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30';
      case 'emerald':
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <>
      {/* Slim Left-Edge Hover/Drag Trigger Strip when collapsed */}
      {!isOpen && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Open workspace sidebar"
          onMouseEnter={onOpen}
          onClick={onOpen}
          onPointerDown={handleEdgePointerDown}
          onPointerMove={handleEdgePointerMove}
          onPointerUp={handleEdgePointerUp}
          onPointerCancel={handleEdgePointerUp}
          className="fixed inset-y-0 left-0 w-3 z-40 group cursor-e-resize flex items-center justify-center touch-none"
        >
          <div className="h-16 w-1 rounded-full bg-slate-300/70 dark:bg-slate-700/70 group-hover:bg-blue-500 group-hover:w-1.5 transition-all" />
        </div>
      )}

      {/* Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/25 dark:bg-slate-950/60 backdrop-blur-[1px] transition-opacity"
        />
      )}

      {/* Off-Canvas Sliding Drawer */}
      <aside
        onMouseLeave={() => {
          if (drawerDragStartX.current === null) {
            onClose();
          }
        }}
        onPointerDown={handleDrawerPointerDown}
        onPointerMove={handleDrawerPointerMove}
        onPointerUp={handleDrawerPointerUp}
        onPointerCancel={handleDrawerPointerUp}
        className={`fixed inset-y-0 left-0 z-50 w-60 flex flex-col bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-r border-slate-200 dark:border-slate-800 shadow-2xl transition-transform duration-200 ease-out touch-pan-y ${
          isOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
      >
        {/* Top Brand Header */}
        <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-800/90 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-indigo-500/15 dark:bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-300 shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white truncate">
                  MindEngine
                </span>
                <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-1.5 py-0.2 text-[9px] font-semibold text-indigo-600 dark:text-indigo-300 shrink-0">
                  Team Astra
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                Smart Inbox Copilot
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Workflow Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div className="space-y-1">
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Workspace
            </p>
            {navItems.slice(0, 3).map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectNav(item.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full border px-1.5 py-0.2 text-[10px] font-semibold tabular-nums shrink-0 ${getBadgeClasses(
                        item.badgeTone,
                        isActive
                      )}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Automation &amp; Config
            </p>
            {navItems.slice(3).map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectNav(item.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full border px-1.5 py-0.2 text-[10px] font-semibold tabular-nums shrink-0 ${getBadgeClasses(
                        item.badgeTone,
                        isActive
                      )}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Theme Switcher inside Sidebar */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800/90">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                {isDarkMode ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-500" />
                )}
                <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </span>
              <span className="text-[10px] font-semibold rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-1.5 py-0.5 text-slate-500 dark:text-slate-400">
                {isDarkMode ? 'Dark' : 'Light'}
              </span>
            </button>
          </div>
        </div>

        {/* Bottom Profile & Connection Card */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-slate-900/50">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-full bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 shrink-0">
                {userEmail.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-slate-900 dark:text-white truncate">
                  {userEmail}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {isSafeFailMode ? (
                    <>
                      <WifiOff className="h-3 w-3 text-amber-500 shrink-0" />
                      <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300 truncate">
                        Safe-Fail Demo Mode
                      </span>
                    </>
                  ) : (
                    <>
                      <Wifi className="h-3 w-3 text-blue-500 shrink-0" />
                      <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400 truncate">
                        Connected
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {hasSession && (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
              >
                <LogOut className="h-3 w-3" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
