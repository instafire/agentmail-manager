import React, { useState } from 'react';
import {
  Inbox,
  Send,
  Star,
  Trash2,
  FileText,
  Globe,
  Webhook as WebhookIcon,
  ShieldAlert,
  BarChart3,
  Settings,
  Plus,
  Layers,
  Sparkles,
  ChevronDown,
  Mail,
  Bot,
  Copy,
  Check,
  Search,
  Flame,
  X
} from 'lucide-react';
import { Account, Inbox as InboxType } from '../types';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  currentFolder: string;
  setCurrentFolder: (folder: string) => void;
  accounts: Account[];
  activeAccountId: string;
  setActiveAccountId: (id: string) => void;
  inboxes: InboxType[];
  selectedInboxId: string | null;
  setSelectedInboxId: (id: string | null) => void;
  onOpenCompose: () => void;
  onOpenCreateInbox: () => void;
  onOpenAccountManager: () => void;
  onOpenSettings: () => void;
  isWsConnected: boolean;
  isDemoMode: boolean;
  onToggleDemoMode: () => void;
  unreadCount: number;
  onEmptyTrash?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  setCurrentView,
  currentFolder,
  setCurrentFolder,
  accounts,
  activeAccountId,
  setActiveAccountId: _setActiveAccountId,
  inboxes,
  selectedInboxId,
  setSelectedInboxId,
  onOpenCompose,
  onOpenCreateInbox,
  onOpenAccountManager,
  onOpenSettings,
  isWsConnected,
  isDemoMode,
  onToggleDemoMode,
  unreadCount,
  onEmptyTrash,
  mobileOpen,
  onCloseMobile
}) => {
  const [inboxSearch, setInboxSearch] = useState('');
  const [copiedInboxId, setCopiedInboxId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const activeAccount = accounts.find(a => a.id === activeAccountId);
  const isUnified = activeAccountId === 'all';

  const folderNavItems = [
    { id: 'inbox', label: 'Inbox', icon: Inbox, count: unreadCount },
    { id: 'sent', label: 'Sent', icon: Send },
    { id: 'starred', label: 'Starred', icon: Star },
    { id: 'drafts', label: 'Drafts', icon: FileText },
    { id: 'trash', label: 'Trash', icon: Trash2 },
  ];

  const adminNavItems = [
    { id: 'domains', label: 'Custom Domains', icon: Globe },
    { id: 'webhooks', label: 'Webhooks', icon: WebhookIcon },
    { id: 'lists', label: 'Routing Lists', icon: ShieldAlert },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  const handleCopyEmail = (email: string, id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(email);
    setCopiedInboxId(id);
    setTimeout(() => {
      setCopiedInboxId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  const handleCopyAllEmails = (e: React.MouseEvent) => {
    e.stopPropagation();
    const allEmails = inboxes.map(i => i.email).join(', ');
    navigator.clipboard.writeText(allEmails);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const filteredInboxes = inboxes.filter(i =>
    i.email.toLowerCase().includes(inboxSearch.toLowerCase()) ||
    (i.display_name && i.display_name.toLowerCase().includes(inboxSearch.toLowerCase()))
  );

  return (
    <aside
      className={`w-64 bg-[#0d0f17] border-r border-white/5 flex flex-col h-screen select-none fixed inset-y-0 left-0 z-40 transform transition-transform duration-200 lg:static lg:translate-x-0 ${
        mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      }`}
    >
      {/* Brand Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-lg shadow-sm">
            ⚡
          </div>
          <div>
            <h1 className="font-semibold text-sm tracking-tight text-white flex items-center gap-1.5">
              AgentMail <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">HUB</span>
            </h1>
            <p className="text-[11px] text-slate-400 whitespace-nowrap">Autonomous Email Fleet</p>
          </div>
        </div>

        {/* Close drawer (small screens only) */}
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.05] transition-colors"
          title="Close menu"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Live WS Status Indicator */}
        <div className="flex items-center gap-1.5" title={isWsConnected ? "Live WebSocket Connected" : "Connecting..."}>
          <span className="relative flex h-2 w-2">
            {isWsConnected && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isWsConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
          </span>
          <span className="hidden sm:inline text-[10px] font-mono text-slate-400">{isWsConnected ? 'LIVE' : 'SYNC'}</span>
        </div>
      </div>

      {/* Account Switcher Button */}
      <div className="p-3 border-b border-white/5">
        <button
          onClick={onOpenAccountManager}
          className="w-full text-left p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 transition-all flex items-center justify-between group"
        >
          <div className="flex items-center space-x-2.5 min-w-0">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-semibold shrink-0"
              style={{
                backgroundColor: isUnified ? '#3b82f625' : (activeAccount?.color || '#10b981') + '25',
                color: isUnified ? '#3b82f6' : (activeAccount?.color || '#10b981'),
                border: `1px solid ${isUnified ? '#3b82f6' : activeAccount?.color || '#10b981'}40`
              }}
            >
              {isUnified ? <Layers className="w-3.5 h-3.5" /> : (activeAccount?.avatar || '🤖')}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-200 truncate group-hover:text-white">
                {isUnified ? 'Unified (All Accounts)' : (activeAccount?.name || 'Select Account')}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {isUnified ? `${accounts.length} active agent accounts` : (activeAccount?.role || 'Agent Account')}
              </div>
            </div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-200 shrink-0 ml-1" />
        </button>
      </div>

      {/* Compose Button */}
      <div className="p-3 pb-1">
        <button
          onClick={onOpenCompose}
          className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-slate-950 font-semibold text-xs rounded-xl shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Compose Email</span>
        </button>
      </div>

      {/* Navigation Scroll Area */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        {/* Email Folders */}
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-2 mb-1.5">
            Mailbox
          </div>
          <div className="space-y-0.5">
            {folderNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === 'messages' && currentFolder === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentView('messages');
                    setCurrentFolder(item.id);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-white/10 text-white font-semibold'
                      : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.id === 'trash' && onEmptyTrash && isActive && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEmptyTrash();
                      }}
                      className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/30 flex items-center gap-1 transition-colors"
                      title="Empty Trash"
                    >
                      <Flame className="w-2.5 h-2.5 text-red-400" />
                      <span>Empty</span>
                    </button>
                  )}

                  {item.count !== undefined && item.count > 0 && item.id !== 'trash' && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Managed Inboxes for this Account */}
        <div>
          <div className="flex items-center justify-between px-2 mb-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Agent Inboxes ({inboxes.length})
            </span>
            <div className="flex items-center gap-1">
              {/* Copy all addresses button */}
              {inboxes.length > 0 && (
                <button
                  onClick={handleCopyAllEmails}
                  className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-emerald-400 transition-colors"
                  title={copiedAll ? "Copied all addresses!" : "Copy all inbox addresses"}
                >
                  {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                onClick={onOpenCreateInbox}
                className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-emerald-400 transition-colors"
                title="Create new Inbox"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Quick filter inboxes input */}
          {inboxes.length > 4 && (
            <div className="px-1 mb-1.5">
              <div className="relative">
                <Search className="w-3 h-3 text-slate-400 absolute left-2 top-2 pointer-events-none" />
                <input
                  type="text"
                  value={inboxSearch}
                  onChange={(e) => setInboxSearch(e.target.value)}
                  placeholder="Filter inboxes..."
                  className="w-full bg-white/[0.03] border border-white/5 rounded-md pl-6 pr-2 py-1 text-[11px] text-slate-200 placeholder-slate-400 focus:outline-none focus:border-emerald-500/40"
                />
              </div>
            </div>
          )}

          <div className="space-y-0.5 max-h-56 overflow-y-auto pr-0.5">
            {/* "All Inboxes" option */}
            <button
              onClick={() => {
                setSelectedInboxId(null);
                setCurrentView('messages');
              }}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                selectedInboxId === null && currentView === 'messages'
                  ? 'bg-emerald-500/15 text-emerald-300 font-medium'
                  : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span className="truncate">All Inboxes</span>
              <span className="ml-auto text-[10px] font-mono text-slate-400">{inboxes.length}</span>
            </button>

            {filteredInboxes.map((inbox) => {
              const isSelected = selectedInboxId === inbox.inbox_id && currentView === 'messages';
              const isCopied = copiedInboxId === inbox.inbox_id;

              return (
                <div
                  key={inbox.inbox_id}
                  onClick={() => {
                    setSelectedInboxId(inbox.inbox_id);
                    setCurrentView('messages');
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors group cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/20 text-emerald-200 font-medium'
                      : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                  }`}
                  title={inbox.email}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Bot className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-300'}`} />
                    <span className="truncate text-left font-mono text-[11px]">{inbox.email}</span>
                  </div>

                  {/* Copy Button for each email */}
                  <div className="flex items-center shrink-0 ml-1.5">
                    <button
                      type="button"
                      onClick={(e) => handleCopyEmail(inbox.email, inbox.inbox_id, e)}
                      className={`p-1 rounded transition-all flex items-center gap-1 ${
                        isCopied
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'text-slate-400 hover:text-emerald-400 hover:bg-white/10 opacity-60 group-hover:opacity-100'
                      }`}
                      title={isCopied ? "Copied!" : `Copy ${inbox.email}`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400 stroke-[2.5]" />
                          <span className="text-[9px] font-semibold text-emerald-400 font-sans">Copied!</span>
                        </>
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Administration & Configuration */}
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-2 mb-1.5">
            Configuration
          </div>
          <div className="space-y-0.5">
            {adminNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-white/10 text-white font-semibold'
                      : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer Controls */}
      <div className="p-3 border-t border-white/5 space-y-2">
        {/* Demo Mode Switch */}
        <div className="flex items-center justify-between px-2 py-1.5 bg-white/[0.02] border border-white/5 rounded-lg text-xs">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Sparkles className={`w-3.5 h-3.5 ${isDemoMode ? 'text-amber-400' : 'text-slate-400'}`} />
            <span className="text-[11px]">Demo Mode</span>
          </div>
          <button
            onClick={onToggleDemoMode}
            className={`w-8 h-4 rounded-full transition-colors relative p-0.5 ${
              isDemoMode ? 'bg-amber-500' : 'bg-slate-700'
            }`}
          >
            <div
              className={`w-3 h-3 rounded-full bg-white transition-transform ${
                isDemoMode ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Settings button */}
        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-slate-300 hover:bg-white/[0.04] hover:text-white transition-colors"
        >
          <Settings className="w-4 h-4 text-slate-400" />
          <span>App Settings</span>
        </button>
      </div>
    </aside>
  );
};
