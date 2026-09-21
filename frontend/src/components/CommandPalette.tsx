import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Mail,
  Send,
  Trash2,
  Globe,
  Webhook as WebhookIcon,
  ShieldAlert,
  BarChart3,
  Plus,
  Sparkles,
  Bot,
  Flame,
  ArrowRight
} from 'lucide-react';
import { Account, Inbox } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  inboxes: Inbox[];
  onSelectAccount: (id: string) => void;
  onSelectInbox: (id: string | null) => void;
  onSelectFolder: (folder: string) => void;
  onSelectView: (view: string) => void;
  onOpenCompose: () => void;
  onEmptyTrash: () => void;
  onToggleDemoMode: () => void;
}

interface PaletteItem {
  id: string;
  title: string;
  category: string;
  icon: any;
  subtitle?: string;
  run: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  accounts,
  inboxes,
  onSelectAccount,
  onSelectInbox,
  onSelectFolder,
  onSelectView,
  onOpenCompose,
  onEmptyTrash,
  onToggleDemoMode
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const inputRef = useRef<HTMLInputElement>(null);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Build items list
  const actions: PaletteItem[] = [
    { id: 'compose', title: 'Compose New Email', category: 'Actions', icon: Plus, run: onOpenCompose },
    { id: 'empty-trash', title: 'Empty Trash Across Fleet', category: 'Actions', icon: Flame, run: onEmptyTrash },
    { id: 'toggle-demo', title: 'Toggle Demo / Sandbox Mode', category: 'Actions', icon: Sparkles, run: onToggleDemoMode },
    { id: 'nav-inbox', title: 'Go to Inbox', category: 'Navigation', icon: Mail, run: () => { onSelectView('messages'); onSelectFolder('inbox'); } },
    { id: 'nav-sent', title: 'Go to Sent', category: 'Navigation', icon: Send, run: () => { onSelectView('messages'); onSelectFolder('sent'); } },
    { id: 'nav-trash', title: 'Go to Trash', category: 'Navigation', icon: Trash2, run: () => { onSelectView('messages'); onSelectFolder('trash'); } },
    { id: 'nav-domains', title: 'Manage Custom Domains', category: 'Navigation', icon: Globe, run: () => onSelectView('domains') },
    { id: 'nav-webhooks', title: 'Manage Webhooks', category: 'Navigation', icon: WebhookIcon, run: () => onSelectView('webhooks') },
    { id: 'nav-lists', title: 'Manage Routing Lists', category: 'Navigation', icon: ShieldAlert, run: () => onSelectView('lists') },
    { id: 'nav-analytics', title: 'View Telemetry & Analytics', category: 'Navigation', icon: BarChart3, run: () => onSelectView('analytics') },
  ];

  const accountItems: PaletteItem[] = accounts.map((acc) => ({
    id: `acc-${acc.id}`,
    title: `Switch to ${acc.name}`,
    category: 'Accounts',
    icon: Bot,
    subtitle: acc.role || acc.scopeType,
    run: () => { onSelectAccount(acc.id); onSelectInbox(null); }
  }));

  const inboxItems: PaletteItem[] = inboxes.map((inb) => ({
    id: `inb-${inb.inbox_id}`,
    title: `Filter by ${inb.email}`,
    category: 'Inboxes',
    icon: Mail,
    subtitle: inb.display_name,
    run: () => { onSelectView('messages'); onSelectInbox(inb.inbox_id); }
  }));

  const allItems: PaletteItem[] = [...actions, ...accountItems, ...inboxItems];

  const filteredItems = allItems.filter((item) => {
    const q = query.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
      item.category.toLowerCase().includes(q)
    );
  }).slice(0, 10);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = filteredItems[selectedIndex];
      if (item) {
        item.run();
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center pt-24 p-4">
      <div className="bg-[#12141d] border border-white/10 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="p-3.5 border-b border-white/5 flex items-center gap-3">
          <Search className="w-4 h-4 text-emerald-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command, search accounts, jump to inboxes..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 shrink-0">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No matching commands or inboxes found.
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = selectedIndex === idx;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`px-3 py-2 rounded-xl text-xs flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected ? 'bg-emerald-500/15 text-white' : 'text-slate-300 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/[0.04] text-slate-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium truncate">{item.title}</div>
                      {item.subtitle && (
                        <div className="text-[10px] text-slate-400 font-mono truncate">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] uppercase font-mono tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-slate-400">
                      {item.category}
                    </span>
                    {isSelected && <ArrowRight className="w-3 h-3 text-emerald-400" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 border-t border-white/5 bg-white/[0.01] flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>esc Dismiss</span>
          </div>
          <span className="text-emerald-400">AgentMail Hub Quick Command</span>
        </div>
      </div>
    </div>
  );
};
