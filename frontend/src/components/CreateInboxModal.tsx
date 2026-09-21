import React, { useState } from 'react';
import { X, Plus, Bot } from 'lucide-react';
import { Account, Domain } from '../types';

interface CreateInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  activeAccountId: string;
  domains: Domain[];
  onCreate: (payload: {
    accountId: string;
    username?: string;
    domain?: string;
    display_name?: string;
    client_id?: string;
    metadata?: Record<string, any>;
  }) => Promise<void>;
}

export const CreateInboxModal: React.FC<CreateInboxModalProps> = ({
  isOpen,
  onClose,
  accounts,
  activeAccountId,
  domains,
  onCreate
}) => {
  const [targetAccountId, setTargetAccountId] = useState(
    activeAccountId === 'all' ? accounts[0]?.id || '' : activeAccountId
  );
  const [username, setUsername] = useState('');
  const [domain, setDomain] = useState('agentmail.to');
  const [displayName, setDisplayName] = useState('');
  const [clientId, setClientId] = useState('');
  const [metaKey, setMetaKey] = useState('');
  const [metaVal, setMetaVal] = useState('');
  const [metadata, setMetadata] = useState<Record<string, string>>({
    purpose: 'AI Agent Triage'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleAddMeta = () => {
    if (!metaKey.trim()) return;
    setMetadata({ ...metadata, [metaKey.trim()]: metaVal.trim() });
    setMetaKey('');
    setMetaVal('');
  };

  const handleRemoveMeta = (key: string) => {
    const updated = { ...metadata };
    delete updated[key];
    setMetadata(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onCreate({
        accountId: targetAccountId,
        username: username.trim() || undefined,
        domain: domain || 'agentmail.to',
        display_name: displayName.trim() || undefined,
        client_id: clientId.trim() || undefined,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined
      });
      onClose();
    } catch (err: any) {
      alert(`Error creating inbox: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0f1118] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between bg-[#141722]">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-xs font-bold">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <h3 className="font-semibold text-sm text-white">Create New Agent Inbox</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Target Account */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Assign To Account</label>
            <select
              value={targetAccountId}
              onChange={(e) => setTargetAccountId(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500/50 focus:outline-none"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id} className="bg-[#141722] text-white">
                  {acc.name} ({acc.scopeType || 'Org'})
                </option>
              ))}
            </select>
          </div>

          {/* Email Address Prefix & Domain */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Email Address <span className="text-slate-400 font-normal">(Leave blank to auto-generate)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
                placeholder="agent-support"
                className="flex-1 bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none font-mono"
              />
              <span className="text-slate-400 font-mono text-xs">@</span>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-44 bg-white/[0.04] border border-white/10 rounded-lg px-2.5 py-2 text-xs text-white focus:border-emerald-500/50 focus:outline-none font-mono"
              >
                <option value="agentmail.to" className="bg-[#141722]">agentmail.to</option>
                {domains.filter(d => d.domain !== 'agentmail.to').map(d => (
                  <option key={d.domain_id} value={d.domain} className="bg-[#141722]">
                    {d.domain}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Display Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Display Name <span className="text-slate-400 font-normal">(e.g. Nova Triage Agent)</span>
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nova Triage Agent"
              className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none"
            />
          </div>

          {/* Client ID */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Client ID <span className="text-slate-400 font-normal">(Idempotent deduplication key)</span>
            </label>
            <input
              type="text"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="my-agent-inbox-v1"
              className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none font-mono text-[11px]"
            />
          </div>

          {/* Custom Metadata Tags */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Custom Metadata</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={metaKey}
                onChange={(e) => setMetaKey(e.target.value)}
                placeholder="Key (e.g. model)"
                className="w-1/3 bg-white/[0.04] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-400 font-mono"
              />
              <input
                type="text"
                value={metaVal}
                onChange={(e) => setMetaVal(e.target.value)}
                placeholder="Value (e.g. gpt-4o)"
                className="flex-1 bg-white/[0.04] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-400 font-mono"
              />
              <button
                type="button"
                onClick={handleAddMeta}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white font-medium"
              >
                Add
              </button>
            </div>

            {Object.keys(metadata).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {Object.entries(metadata).map(([k, v]) => (
                  <span
                    key={k}
                    className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.03] border border-white/10 text-slate-300 flex items-center gap-1.5"
                  >
                    <span className="text-emerald-400">{k}:</span>
                    <span>{String(v)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMeta(k)}
                      className="text-slate-400 hover:text-red-400"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Submit Buttons */}
          <div className="pt-3 border-t border-white/5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg hover:bg-white/5 text-xs text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 rounded-lg text-xs font-semibold shadow-md shadow-emerald-500/10 transition-all active:scale-95"
            >
              {isSubmitting ? (
                <div className="w-3.5 h-3.5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              )}
              <span>Create Inbox</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
