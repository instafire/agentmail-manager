import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle,
  Ban
} from 'lucide-react';
import { ListEntry } from '../types';

interface ListsViewProps {
  lists: ListEntry[];
  onCreateEntry: (data: { type: 'allowlist' | 'blocklist'; pattern: string; notes?: string }) => Promise<void>;
  isLoading?: boolean;
}

export const ListsView: React.FC<ListsViewProps> = ({
  lists,
  onCreateEntry,
  isLoading: _isLoading
}) => {
  const [activeTab, setActiveTab] = useState<'allowlist' | 'blocklist'>('allowlist');
  const [pattern, setPattern] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filtered = lists.filter(l => l.type === activeTab);

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pattern.trim()) return;
    setIsSubmitting(true);
    try {
      await onCreateEntry({
        type: activeTab,
        pattern: pattern.trim(),
        notes: notes.trim()
      });
      setPattern('');
      setNotes('');
    } catch (err: any) {
      alert(`Error creating list entry: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-[#090a0f] flex flex-col h-[calc(100vh-3.5rem)] overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-emerald-400" />
          Access Control & Address Lists
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Restrict which email addresses and domains your autonomous agents are permitted to send to or accept mail from.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-white/5 pb-2">
        <button
          onClick={() => setActiveTab('allowlist')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            activeTab === 'allowlist'
              ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Allowlist (Whitelisted Senders & Domains)</span>
        </button>

        <button
          onClick={() => setActiveTab('blocklist')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            activeTab === 'blocklist'
              ? 'bg-red-500/20 text-red-300 font-semibold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Ban className="w-4 h-4 text-red-400" />
          <span>Blocklist (Spam & Suppressed Addresses)</span>
        </button>
      </div>

      {/* Inline Form to Add New Rule */}
      <form onSubmit={handleAddRule} className="p-4 bg-white/[0.02] border border-white/5 rounded-xl flex flex-col sm:flex-row items-center gap-3">
        <div className="flex-1 w-full space-y-1">
          <label className="text-[11px] text-slate-400 font-medium">Address Pattern (wildcards supported)</label>
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder={activeTab === 'allowlist' ? '*@trusted-partner.com or ceo@acme.com' : '*@bad-spammer.xyz'}
            className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none font-mono"
            required
          />
        </div>

        <div className="flex-1 w-full space-y-1">
          <label className="text-[11px] text-slate-400 font-medium">Rule Purpose / Notes</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Approved Enterprise Partner / Lead"
            className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none"
          />
        </div>

        <div className="sm:self-end pt-2 sm:pt-0">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-lg shadow-sm transition-all active:scale-95 shrink-0"
          >
            + Add Rule
          </button>
        </div>
      </form>

      {/* Rules List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400 bg-white/[0.01] border border-white/5 rounded-xl">
            No entries in {activeTab}. Add a wildcard or specific email address above.
          </div>
        ) : (
          filtered.map((entry) => (
            <div
              key={entry.list_id}
              className="p-3.5 bg-white/[0.02] border border-white/5 rounded-xl flex items-center justify-between gap-3 hover:border-white/10 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    entry.type === 'allowlist'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-red-500/10 text-red-400 border border-red-500/30'
                  }`}
                >
                  {entry.type === 'allowlist' ? <CheckCircle className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                </div>
                <div>
                  <div className="font-mono text-xs font-semibold text-white">{entry.pattern}</div>
                  {entry.notes && <div className="text-[11px] text-slate-400">{entry.notes}</div>}
                </div>
              </div>

              <div className="text-[11px] text-slate-400 font-mono">
                {entry.created_at ? new Date(entry.created_at).toLocaleDateString() : 'Active'}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
