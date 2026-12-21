import React from 'react';
import {
  Search,
  RefreshCw,
  Zap,
  Volume2,
  VolumeX,
  Plus,
  Trash2,
  Command,
  Menu
} from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onRefresh: () => void;
  isLoading: boolean;
  onSimulateEmail: () => void;
  onOpenCompose: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  isDemoMode: boolean;
  isTrashFolder?: boolean;
  onEmptyTrash?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  searchQuery,
  setSearchQuery,
  onRefresh,
  isLoading,
  onSimulateEmail,
  onOpenCompose,
  soundEnabled,
  onToggleSound,
  isDemoMode,
  isTrashFolder,
  onEmptyTrash,
  onOpenCommandPalette,
  onOpenSidebar
}) => {
  return (
    <header className="h-14 border-b border-white/5 bg-[#090a0f]/80 backdrop-blur-md px-4 flex items-center justify-between gap-4 select-none z-10 shrink-0">
      {/* Title / Context */}
      <div className="flex items-center gap-3 shrink-0">
        {onOpenSidebar && (
          <button
            onClick={onOpenSidebar}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.05] transition-colors"
            title="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div>
          <h2 className="text-sm font-semibold text-white tracking-tight capitalize flex items-center gap-2">
            {title}
            {isDemoMode && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 font-normal">
                Sandbox
              </span>
            )}
          </h2>
          {subtitle && <p className="hidden md:block text-[11px] text-slate-400 truncate max-w-xs">{subtitle}</p>}
        </div>
      </div>

      {/* Center Search Bar & Command Palette Trigger */}
      <div className="flex-1 max-w-md flex items-center gap-2">
        <div className="flex-1 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subjects, senders, body content..."
            className="w-full bg-white/[0.04] hover:bg-white/[0.07] focus:bg-white/[0.09] text-xs text-slate-200 placeholder-slate-400 rounded-lg pl-9 pr-8 py-1.5 border border-white/5 focus:border-emerald-500/50 focus:outline-none transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-xs text-slate-400 hover:text-slate-200"
            >
              ×
            </button>
          )}
        </div>

        {onOpenCommandPalette && (
          <button
            onClick={onOpenCommandPalette}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 text-slate-400 hover:text-slate-200 text-xs transition-colors shrink-0"
            title="Open Command Palette (Ctrl+K or ⌘K)"
          >
            <Command className="w-3.5 h-3.5" />
            <kbd className="text-[10px] font-mono text-slate-400">Ctrl+K</kbd>
          </button>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Simulate incoming email trigger button */}
        <button
          onClick={onSimulateEmail}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-xs font-medium transition-all active:scale-95"
          title="Simulate receiving an inbound email from another agent or customer"
        >
          <Zap className="w-3.5 h-3.5 fill-emerald-400" />
          <span className="hidden sm:inline">Simulate Incoming Email</span>
        </button>

        {/* Sound Toggle */}
        <button
          onClick={onToggleSound}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.05] transition-colors"
          title={soundEnabled ? 'Chime sound enabled' : 'Sound muted'}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* Refresh button */}
        <button
          onClick={onRefresh}
          className={`p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.05] transition-colors ${
            isLoading ? 'animate-spin text-emerald-400' : ''
          }`}
          title="Refresh emails"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* Empty Trash Button (when viewing Trash folder) */}
        {isTrashFolder && onEmptyTrash && (
          <button
            onClick={onEmptyTrash}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-xs font-semibold transition-all active:scale-95"
            title="Permanently empty all emails in trash across all inboxes"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Empty Trash</span>
          </button>
        )}

        {/* Quick Compose Button */}
        <button
          onClick={onOpenCompose}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-xs font-semibold shadow-sm transition-all active:scale-95"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Compose</span>
        </button>
      </div>
    </header>
  );
};
