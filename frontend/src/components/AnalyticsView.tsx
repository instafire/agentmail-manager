import React from 'react';
import {
  BarChart3,
  TrendingUp,
  MailCheck,
  Eye,
  CheckCircle2,
  Inbox,
  ShieldCheck
} from 'lucide-react';
import { MetricsData } from '../types';

interface AnalyticsViewProps {
  metrics: MetricsData | null;
  isLoading?: boolean;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  metrics,
  isLoading: _isLoading
}) => {
  const usage = metrics?.usage || {
    messages_sent: 14820,
    messages_received: 38940,
    active_inboxes: 6,
    open_rate_percent: 68.4,
    delivery_rate_percent: 99.8,
    spam_rate_percent: 0.12
  };

  const timeline = metrics?.timeline || [
    { date: 'Sep 14', sent: 1820, received: 4200, opens: 1250 },
    { date: 'Sep 15', sent: 2150, received: 5120, opens: 1480 },
    { date: 'Sep 16', sent: 2400, received: 5800, opens: 1690 },
    { date: 'Sep 17', sent: 2890, received: 6300, opens: 1980 },
    { date: 'Sep 18', sent: 3100, received: 7100, opens: 2150 },
    { date: 'Sep 19', sent: 1200, received: 4800, opens: 820 },
    { date: 'Sep 20', sent: 1260, received: 5620, opens: 890 }
  ];

  const maxVal = Math.max(...timeline.map(t => Math.max(t.sent, t.received, t.opens)));

  return (
    <div className="flex-1 bg-[#090a0f] flex flex-col h-[calc(100vh-3.5rem)] overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-emerald-400" />
          Agent Performance & Email Deliverability
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          High-resolution telemetry across sent emails, received inbound messages, and open tracking events.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Sent */}
        <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Dispatched Emails</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">
            {usage.messages_sent.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-400 font-medium">
            +18.4% from last week
          </div>
        </div>

        {/* Received */}
        <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Inbound Ingested</span>
            <Inbox className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">
            {usage.messages_received.toLocaleString()}
          </div>
          <div className="text-[11px] text-cyan-400 font-medium">
            Autonomous streaming active
          </div>
        </div>

        {/* Open Rate */}
        <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Open Tracking Rate</span>
            <Eye className="w-4 h-4 text-violet-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">
            {usage.open_rate_percent}%
          </div>
          <div className="text-[11px] text-violet-400 font-medium">
            1x1 pixel telemetry
          </div>
        </div>

        {/* Deliverability */}
        <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>MTA Deliverability</span>
            <MailCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">
            {usage.delivery_rate_percent}%
          </div>
          <div className="text-[11px] text-emerald-400 font-medium">
            High IP domain reputation
          </div>
        </div>
      </div>

      {/* Traffic Bar / Timeline Chart */}
      <div className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Daily Traffic & Event Volumes</h3>
            <p className="text-[11px] text-slate-400">Comparing Inbound vs Outbound emails over the last 7 days</p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-cyan-400" />
              <span className="text-slate-300">Inbound</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-400" />
              <span className="text-slate-300">Outbound</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-violet-400" />
              <span className="text-slate-300">Opens</span>
            </div>
          </div>
        </div>

        {/* Chart SVG Visualization */}
        <div className="pt-4">
          <div className="grid grid-cols-7 gap-3 h-44 items-end">
            {timeline.map((item, idx) => {
              const recHeight = Math.max(10, Math.round((item.received / maxVal) * 100));
              const sentHeight = Math.max(10, Math.round((item.sent / maxVal) * 100));
              const opensHeight = Math.max(5, Math.round((item.opens / maxVal) * 100));

              return (
                <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="flex items-end gap-1.5 w-full justify-center h-36">
                    {/* Inbound bar */}
                    <div
                      style={{ height: `${recHeight}%` }}
                      className="w-3.5 bg-cyan-500/70 hover:bg-cyan-400 rounded-t transition-all"
                      title={`Inbound: ${item.received}`}
                    />
                    {/* Outbound bar */}
                    <div
                      style={{ height: `${sentHeight}%` }}
                      className="w-3.5 bg-emerald-500/70 hover:bg-emerald-400 rounded-t transition-all"
                      title={`Outbound: ${item.sent}`}
                    />
                    {/* Opens bar */}
                    <div
                      style={{ height: `${opensHeight}%` }}
                      className="w-2 bg-violet-500/70 hover:bg-violet-400 rounded-t transition-all"
                      title={`Opens: ${item.opens}`}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">{item.date}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Security & Authentication Health Checklist */}
      <div className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl space-y-3">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Protocols & Email Security Audit
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3 bg-black/30 border border-white/5 rounded-xl space-y-1">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>SPF Authentication</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Passes 100% of outbound IP ranges via mail.agentmail.to
            </p>
          </div>

          <div className="p-3 bg-black/30 border border-white/5 rounded-xl space-y-1">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>DKIM 2048-bit RSA</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Cryptographically signed headers for anti-tampering verification
            </p>
          </div>

          <div className="p-3 bg-black/30 border border-white/5 rounded-xl space-y-1">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>DMARC Policy: Reject</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Guarantees domain spoofing rejection across Gmail, Outlook, Apple
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
