import React, { useState } from 'react';
import {
  Globe,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  Copy,
  Check
} from 'lucide-react';
import { Domain } from '../types';

interface DomainsViewProps {
  domains: Domain[];
  onAddDomain: (domain: string) => Promise<void>;
  onVerifyDomain: (domainId: string) => Promise<void>;
  isLoading: boolean;
}

export const DomainsView: React.FC<DomainsViewProps> = ({
  domains,
  onAddDomain,
  onVerifyDomain,
  isLoading
}) => {
  const [newDomainInput, setNewDomainInput] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState<Domain | null>(domains[0] || null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomainInput.trim()) return;
    setIsAdding(true);
    try {
      await onAddDomain(newDomainInput.trim().toLowerCase());
      setNewDomainInput('');
    } catch (err: any) {
      alert(`Failed to add domain: ${err.message}`);
    } finally {
      setIsAdding(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="flex-1 bg-[#090a0f] flex flex-col h-[calc(100vh-3.5rem)] overflow-y-auto p-6 space-y-6">
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Globe className="w-5 h-5 text-emerald-400" />
            Custom Domains & Deliverability
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Configure your own custom domains with automated SPF, DKIM, and DMARC authentication.
          </p>
        </div>

        {/* Add Domain inline form */}
        <form onSubmit={handleAddDomain} className="flex items-center gap-2">
          <input
            type="text"
            value={newDomainInput}
            onChange={(e) => setNewDomainInput(e.target.value)}
            placeholder="e.g. agents.company.com"
            className="bg-white/[0.04] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none font-mono min-w-[200px]"
            required
          />
          <button
            type="submit"
            disabled={isAdding}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 rounded-lg text-xs font-semibold shadow-sm transition-all shrink-0 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add Domain</span>
          </button>
        </form>
      </div>

      {/* Main Grid: Domains list + DNS Records inspection */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Domains List */}
        <div className="lg:col-span-1 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1">
            Registered Domains ({domains.length})
          </div>
          <div className="space-y-2">
            {domains.map((dom) => {
              const isSelected = selectedDomain?.domain_id === dom.domain_id;
              const isVerified = dom.status === 'verified';

              return (
                <div
                  key={dom.domain_id}
                  onClick={() => setSelectedDomain(dom)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs text-white truncate font-mono">
                      {dom.domain}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-mono flex items-center gap-1 shrink-0 ${
                        isVerified
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {isVerified ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {isVerified ? 'Verified' : 'Pending'}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1 mt-3 pt-2 border-t border-white/5 text-[10px] font-mono text-center">
                    <div className="bg-white/[0.02] py-1 rounded">
                      <div className="text-slate-400 text-[9px]">SPF</div>
                      <div className="text-emerald-400">PASS</div>
                    </div>
                    <div className="bg-white/[0.02] py-1 rounded">
                      <div className="text-slate-400 text-[9px]">DKIM</div>
                      <div className={dom.dkim_status === 'valid' ? 'text-emerald-400' : 'text-amber-400'}>
                        {dom.dkim_status === 'valid' ? 'PASS' : 'WAIT'}
                      </div>
                    </div>
                    <div className="bg-white/[0.02] py-1 rounded">
                      <div className="text-slate-400 text-[9px]">DMARC</div>
                      <div className={dom.dmarc_status === 'valid' ? 'text-emerald-400' : 'text-amber-400'}>
                        {dom.dmarc_status === 'valid' ? 'PASS' : 'WAIT'}
                      </div>
                    </div>
                    <div className="bg-white/[0.02] py-1 rounded">
                      <div className="text-slate-400 text-[9px]">TRACK</div>
                      <div className="text-cyan-400">{dom.tracking_enabled ? 'ON' : 'OFF'}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* DNS Configuration Inspector */}
        <div className="lg:col-span-2 bg-[#0c0e15] border border-white/5 rounded-2xl p-5 space-y-5">
          {selectedDomain ? (
            <>
              <div className="flex items-center justify-between pb-3 border-b border-white/5">
                <div>
                  <h3 className="font-semibold text-sm text-white font-mono flex items-center gap-2">
                    {selectedDomain.domain}
                    {selectedDomain.status === 'verified' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-sans font-normal">
                        Ready for outbound & inbound
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Add the following DNS records to your domain registrar (Cloudflare, Route 53, GoDaddy, Namecheap)
                  </p>
                </div>

                <button
                  onClick={() => onVerifyDomain(selectedDomain.domain_id)}
                  disabled={isLoading}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white font-medium transition-colors ${
                    isLoading ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>{isLoading ? 'Verifying...' : 'Verify DNS'}</span>
                </button>
              </div>

              {/* DNS Records Table */}
              <div className="space-y-3">
                {/* MX Record */}
                <div className="p-3.5 bg-white/[0.02] border border-white/5 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">
                      1. Inbound Routing (MX Record)
                    </span>
                    <button
                      onClick={() => copyText('mx', 'inbound.agentmail.to')}
                      className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      {copiedKey === 'mx' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-black/30 p-2.5 rounded-lg text-slate-300">
                    <div>Type: <strong className="text-white">MX</strong></div>
                    <div>Priority: <strong className="text-white">10</strong></div>
                    <div className="truncate">Target: <strong className="text-emerald-400">inbound.agentmail.to</strong></div>
                  </div>
                </div>

                {/* SPF Record */}
                <div className="p-3.5 bg-white/[0.02] border border-white/5 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">
                      2. Sender Authentication (SPF TXT Record)
                    </span>
                    <button
                      onClick={() => copyText('spf', 'v=spf1 include:mail.agentmail.to ~all')}
                      className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      {copiedKey === 'spf' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-black/30 p-2.5 rounded-lg text-slate-300">
                    <div>Type: <strong className="text-white">TXT (@)</strong></div>
                    <div className="truncate">Value: <strong className="text-emerald-400">v=spf1 include:mail.agentmail.to ~all</strong></div>
                  </div>
                </div>

                {/* DKIM Record */}
                <div className="p-3.5 bg-white/[0.02] border border-white/5 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">
                      3. Cryptographic Signature (DKIM CNAME)
                    </span>
                    <button
                      onClick={() => copyText('dkim', 'am._domainkey.agentmail.to')}
                      className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      {copiedKey === 'dkim' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-black/30 p-2.5 rounded-lg text-slate-300">
                    <div>Host: <strong className="text-white">am._domainkey.{selectedDomain.domain}</strong></div>
                    <div className="truncate">Points to: <strong className="text-emerald-400">am._domainkey.agentmail.to</strong></div>
                  </div>
                </div>

                {/* DMARC Record */}
                <div className="p-3.5 bg-white/[0.02] border border-white/5 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">
                      4. Anti-Spoofing Policy (DMARC TXT)
                    </span>
                    <button
                      onClick={() => copyText('dmarc', 'v=DMARC1; p=reject;')}
                      className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      {copiedKey === 'dmarc' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-black/30 p-2.5 rounded-lg text-slate-300">
                    <div>Host: <strong className="text-white">_dmarc.{selectedDomain.domain}</strong></div>
                    <div className="truncate">Value: <strong className="text-emerald-400">v=DMARC1; p=reject;</strong></div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-slate-400 text-xs">
              Select a domain to inspect its verification status and DNS zone file.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
