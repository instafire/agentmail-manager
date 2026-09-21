import React, { useState } from 'react';
import { X, Zap, Sparkles, Send } from 'lucide-react';
import { Inbox } from '../types';

interface SimulateEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  inboxes: Inbox[];
  onSimulate: (payload: { inboxId: string; from: string; subject: string; text: string }) => Promise<void>;
}

export const SimulateEmailModal: React.FC<SimulateEmailModalProps> = ({
  isOpen,
  onClose,
  inboxes,
  onSimulate
}) => {
  const [targetInboxId, setTargetInboxId] = useState(inboxes[0]?.inbox_id || '');
  const [from, setFrom] = useState('Dr. Elena Vance <elena@quantum-agents.ai>');
  const [subject, setSubject] = useState('Autonomous Email Workflow Integration Test');
  const [bodyText, setBodyText] = useState(
    'Hello!\n\nWe are testing AgentMail live WebSocket streaming across your 21 connected agent inboxes.\nPlease acknowledge if this test payload arrived with low latency.\n\nBest regards,\nDr. Elena Vance\nPrincipal AI Architect'
  );
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const presets = [
    {
      title: 'Customer Triage',
      from: 'Marcus Sterling <m.sterling@globex-corp.com>',
      subject: 'Enterprise Plan SLA & Dedicated GPU Inquiry',
      text: 'Hi Team,\n\nWe need confirmation on custom 99.99% SLA and dedicated pods for our autonomous agents.\nCan you send over the compliance sheet?\n\nRegards,\nMarcus Sterling'
    },
    {
      title: 'DevOps Alert',
      from: 'Prometheus Alertmanager <alerts@sentinel.internal>',
      subject: '[CRITICAL] MemoryPressureHigh on node-cluster-04',
      text: 'ALERT: Container memory working set reached 94.8% limit.\nTriggering automated horizontal autoscaling.\n\nRunbook: https://runbooks.internal/remediate'
    },
    {
      title: 'B2B Sales Lead',
      from: 'Sarah Connor <sarah@skynet-ventures.io>',
      subject: 'Demo request: Programmatic Agent Inboxes for 200+ agents',
      text: 'Hey there,\n\nSaw your AgentMail demo! We have 200+ autonomous SDRs that need programmatic email routing with DKIM verification.\nAre you open for a quick demo this week?\n\nSarah'
    }
  ];

  const applyPreset = (preset: typeof presets[0]) => {
    setFrom(preset.from);
    setSubject(preset.subject);
    setBodyText(preset.text);
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    try {
      await onSimulate({
        inboxId: targetInboxId || inboxes[0]?.inbox_id,
        from,
        subject,
        text: bodyText
      });
      onClose();
    } catch (err: any) {
      alert(`Simulation failed: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#12141d] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between bg-[#171a26]">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-xs">
              <Zap className="w-3.5 h-3.5 fill-emerald-400" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-white">Simulate Live Inbound Email</h3>
              <p className="text-[11px] text-slate-400">Stream a real-time message into any agent mailbox</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="px-5 py-2 bg-white/[0.02] border-b border-white/5 flex items-center gap-2 overflow-x-auto text-[11px]">
          <span className="text-slate-400 flex items-center gap-1 shrink-0">
            <Sparkles className="w-3 h-3 text-emerald-400" />
            Presets:
          </span>
          {presets.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => applyPreset(p)}
              className="px-2 py-0.5 rounded bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors shrink-0"
            >
              {p.title}
            </button>
          ))}
        </div>

        <form onSubmit={handleDispatch} className="p-5 space-y-4">
          {/* Target Inbox */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Deliver To Agent Inbox</label>
            <select
              value={targetInboxId}
              onChange={(e) => setTargetInboxId(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500/50 focus:outline-none font-mono"
            >
              {inboxes.map((inb) => (
                <option key={inb.inbox_id} value={inb.inbox_id} className="bg-[#171a26]">
                  {inb.email} ({inb.display_name || 'Agent'})
                </option>
              ))}
            </select>
          </div>

          {/* From */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Sender (From)</label>
            <input
              type="text"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500/50 focus:outline-none"
              required
            />
          </div>

          {/* Subject */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500/50 focus:outline-none font-medium"
              required
            />
          </div>

          {/* Body */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Message Body</label>
            <textarea
              rows={4}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 rounded-lg p-3 text-xs text-white focus:border-emerald-500/50 focus:outline-none resize-none"
              required
            />
          </div>

          <div className="pt-2 border-t border-white/5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSending}
              className="flex items-center gap-1.5 px-5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-lg shadow-md transition-all active:scale-95"
            >
              <Send className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{isSending ? 'Dispatching...' : 'Dispatch Inbound Email'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
