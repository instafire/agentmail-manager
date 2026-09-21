import React, { useState } from 'react';
import {
  Webhook as WebhookIcon,
  Plus,
  Play
} from 'lucide-react';
import { Webhook } from '../types';

interface WebhooksViewProps {
  webhooks: Webhook[];
  onCreateWebhook: (data: { url: string; event_types: string[] }) => Promise<void>;
  isLoading?: boolean;
}

export const WebhooksView: React.FC<WebhooksViewProps> = ({
  webhooks,
  onCreateWebhook,
  isLoading: _isLoading
}) => {
  const [url, setUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    'message.received',
    'message.opened'
  ]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableEvents = [
    { id: 'message.received', label: 'Message Received', desc: 'Fires when a new inbound email reaches any agent inbox' },
    { id: 'message.sent', label: 'Message Sent', desc: 'Fires when an agent successfully dispatches an email' },
    { id: 'message.delivered', label: 'Message Delivered', desc: 'Fires when the destination MTA acknowledges receipt' },
    { id: 'message.bounced', label: 'Message Bounced', desc: 'Fires when delivery fails permanently or bounces' },
    { id: 'message.opened', label: 'Message Opened', desc: 'Fires when the recipient opens an email with tracking pixel' }
  ];

  const handleToggleEvent = (eventId: string) => {
    if (selectedEvents.includes(eventId)) {
      setSelectedEvents(selectedEvents.filter(e => e !== eventId));
    } else {
      setSelectedEvents([...selectedEvents, eventId]);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || selectedEvents.length === 0) return;
    setIsSubmitting(true);
    try {
      await onCreateWebhook({ url: url.trim(), event_types: selectedEvents });
      setUrl('');
      setShowAddModal(false);
    } catch (err: any) {
      alert(`Error creating webhook: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-[#090a0f] flex flex-col h-[calc(100vh-3.5rem)] overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <WebhookIcon className="w-5 h-5 text-emerald-400" />
            Agent Webhooks & Real-Time Ingestion
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Dispatch HTTP POST webhooks to your agent backend whenever emails arrive, bounce, or get opened.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-xs font-semibold shadow-sm transition-all active:scale-95"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>New Webhook</span>
        </button>
      </div>

      {/* Webhooks List */}
      <div className="space-y-3">
        {webhooks.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs bg-white/[0.01] border border-white/5 rounded-2xl">
            No webhooks configured yet. Create a webhook endpoint to receive real-time JSON payloads.
          </div>
        ) : (
          webhooks.map((wh) => (
            <div
              key={wh.webhook_id}
              className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-white/10 transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                  <span className="font-mono text-xs font-semibold text-white truncate">
                    {wh.url}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-slate-300">
                    {wh.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {wh.event_types.map((ev) => (
                    <span
                      key={ev}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                    >
                      {ev}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400 shrink-0">
                <span className="text-[11px] font-mono">
                  {wh.last_triggered_at ? `Last fired: ${wh.last_triggered_at.split('T')[1]?.substring(0, 5)}` : 'Never triggered'}
                </span>
                <button
                  onClick={() => alert(`Simulated test ping sent to ${wh.url}`)}
                  className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 text-xs flex items-center gap-1 font-medium transition-colors"
                  title="Send Test Ping"
                >
                  <Play className="w-3 h-3 fill-slate-300" />
                  Test Ping
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal to add new Webhook */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f1118] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between bg-[#141722]">
              <h3 className="font-semibold text-sm text-white">Create New Webhook</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Endpoint URL (HTTPS)</label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://api.yourdomain.com/webhooks/agentmail"
                  className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none font-mono"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-300">Subscribed Event Types</label>
                <div className="space-y-1.5">
                  {availableEvents.map((ev) => {
                    const isChecked = selectedEvents.includes(ev.id);
                    return (
                      <div
                        key={ev.id}
                        onClick={() => handleToggleEvent(ev.id)}
                        className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-colors flex items-start gap-2.5 ${
                          isChecked
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                            : 'bg-white/[0.02] border-white/5 text-slate-300 hover:bg-white/[0.04]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="mt-0.5 rounded border-white/20 bg-white/5 text-emerald-500"
                        />
                        <div>
                          <div className="font-medium font-mono text-[11px]">{ev.id}</div>
                          <div className="text-[11px] text-slate-400">{ev.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-white/5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-lg transition-all"
                >
                  {isSubmitting ? 'Creating...' : 'Register Webhook'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
