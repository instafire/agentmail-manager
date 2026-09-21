import React, { useState, useRef } from 'react';
import {
  X,
  Send,
  Paperclip,
  Sparkles
} from 'lucide-react';
import { Inbox, Attachment } from '../types';
import { formatBytes, escapeHtml } from '../utils/format';

interface ComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  inboxes: Inbox[];
  defaultInboxId?: string;
  onSend: (payload: {
    inboxId: string;
    to: string[];
    cc?: string[];
    bcc?: string[];
    subject: string;
    text: string;
    html?: string;
    attachments?: Attachment[];
    track_opens?: boolean;
    headers?: Record<string, string>;
  }) => Promise<void>;
}

export const ComposerModal: React.FC<ComposerModalProps> = ({
  isOpen,
  onClose,
  inboxes,
  defaultInboxId,
  onSend
}) => {
  const [selectedInboxId, setSelectedInboxId] = useState<string>(
    defaultInboxId || inboxes[0]?.inbox_id || ''
  );
  const [toInput, setToInput] = useState('');
  const [toChips, setToChips] = useState<string[]>([]);
  const [ccChips, setCcChips] = useState<string[]>([]);
  const [showCc, setShowCc] = useState(false);
  const [subject, setSubject] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [trackOpens, setTrackOpens] = useState(true);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isSending, setIsSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleAddRecipient = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = toInput.trim().replace(/,$/, '');
      if (val && !toChips.includes(val)) {
        setToChips([...toChips, val]);
        setToInput('');
      }
    }
  };

  const removeRecipient = (index: number) => {
    setToChips(toChips.filter((_, i) => i !== index));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64Data = (reader.result as string).split(',')[1];
        const newAtt: Attachment = {
          filename: file.name,
          content_type: file.type || 'application/octet-stream',
          size: file.size,
          content_disposition: 'attachment',
          content: base64Data
        };
        setAttachments((prev) => [...prev, newAtt]);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleApplyTemplate = (type: 'support' | 'sales' | 'devops') => {
    if (type === 'support') {
      setSubject('Support Resolution: Resolving your agent configuration query');
      setBodyText(
        `Hi,\n\nThanks for reaching out to our agent support channel. We have reviewed your request and verified your custom DNS records.\n\nEverything is properly configured and healthy.\n\nPlease let us know if you need anything else!\n\nBest,\nAutonomous Support Fleet`
      );
    } else if (type === 'sales') {
      setSubject('Autonomous Email Infrastructure for AI Agents');
      setBodyText(
        `Hi there,\n\nI noticed your team is deploying LLM agents and might need programmatic email inboxes with WebSocket event streaming.\n\nAgentMail provides isolated pods, custom DKIM/SPF verification, and instant webhook dispatch.\n\nWould you be open to a quick 10-minute demo this week?\n\nBest regards,\nAlex Vance`
      );
    } else if (type === 'devops') {
      setSubject('[ALERT RESOLVED] Kubernetes Pod Memory Limit Expanded');
      setBodyText(
        `System Notification:\n\nThe automatic remediation agent successfully scaled cluster worker memory allocation to 80GiB.\n\nMetric returned to nominal range (42% utilized).\n\nNo human intervention needed.`
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTo = [...toChips];
    if (toInput.trim() && !finalTo.includes(toInput.trim())) {
      finalTo.push(toInput.trim());
    }

    if (finalTo.length === 0) {
      alert('Please specify at least one recipient in "To"');
      return;
    }

    setIsSending(true);
    try {
      await onSend({
        inboxId: selectedInboxId || inboxes[0]?.inbox_id,
        to: finalTo,
        cc: ccChips.length > 0 ? ccChips : undefined,
        subject,
        text: bodyText,
        html: `<div style="font-family: sans-serif; line-height: 1.6;">${escapeHtml(bodyText).replace(/\n/g, '<br/>')}</div>`,
        attachments: attachments.length > 0 ? attachments : undefined,
        track_opens: trackOpens
      });
      onClose();
    } catch (err: any) {
      alert(`Error sending message: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0f1118] border border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-white/5 flex items-center justify-between bg-[#141722]">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-xs font-bold">
              ✉
            </div>
            <h3 className="font-semibold text-sm text-white">New Message</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Templates Bar */}
        <div className="px-5 py-2 bg-white/[0.02] border-b border-white/5 flex items-center gap-2 overflow-x-auto text-[11px]">
          <span className="text-slate-400 flex items-center gap-1 shrink-0">
            <Sparkles className="w-3 h-3 text-emerald-400" />
            Quick Presets:
          </span>
          <button
            type="button"
            onClick={() => handleApplyTemplate('support')}
            className="px-2 py-0.5 rounded bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 transition-colors shrink-0"
          >
            Customer Support
          </button>
          <button
            type="button"
            onClick={() => handleApplyTemplate('sales')}
            className="px-2 py-0.5 rounded bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 transition-colors shrink-0"
          >
            Sales Outreach
          </button>
          <button
            type="button"
            onClick={() => handleApplyTemplate('devops')}
            className="px-2 py-0.5 rounded bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 transition-colors shrink-0"
          >
            DevOps Alert
          </button>
        </div>

        {/* Composer Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* From Inbox Selector */}
          <div className="flex items-center gap-3">
            <label className="text-xs text-slate-400 w-12 shrink-0">From:</label>
            <select
              value={selectedInboxId}
              onChange={(e) => setSelectedInboxId(e.target.value)}
              className="flex-1 bg-white/[0.04] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:border-emerald-500/50 focus:outline-none"
            >
              {inboxes.map((inb) => (
                <option key={inb.inbox_id} value={inb.inbox_id} className="bg-[#141722] text-white">
                  {inb.display_name || inb.email}
                </option>
              ))}
            </select>
          </div>

          {/* To Field */}
          <div className="flex items-start gap-3">
            <label className="text-xs text-slate-400 w-12 pt-2 shrink-0">To:</label>
            <div className="flex-1 flex flex-wrap items-center gap-1.5 p-2 bg-white/[0.04] border border-white/10 rounded-lg focus-within:border-emerald-500/50 transition-colors">
              {toChips.map((chip, index) => (
                <span
                  key={index}
                  className="bg-emerald-500/20 text-emerald-300 text-xs px-2 py-0.5 rounded flex items-center gap-1 font-mono"
                >
                  {chip}
                  <button
                    type="button"
                    onClick={() => removeRecipient(index)}
                    className="hover:text-white"
                  >
                    ×
                  </button>
                </span>
              ))}
              <input
                type="email"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                onKeyDown={handleAddRecipient}
                placeholder={toChips.length === 0 ? "recipient@example.com (press Enter to add)" : ""}
                className="flex-1 min-w-[160px] bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCc(!showCc)}
                className="text-[11px] text-slate-400 hover:text-slate-200 ml-auto"
              >
                {showCc ? 'Hide CC' : 'CC'}
              </button>
            </div>
          </div>

          {/* CC Field if active */}
          {showCc && (
            <div className="flex items-center gap-3">
              <label className="text-xs text-slate-400 w-12 shrink-0">CC:</label>
              <input
                type="text"
                placeholder="cc@example.com (comma separated)"
                onChange={(e) => {
                  setCcChips(e.target.value.split(',').map(s => s.trim()).filter(Boolean));
                }}
                className="flex-1 bg-white/[0.04] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:border-emerald-500/50 focus:outline-none font-mono"
              />
            </div>
          )}

          {/* Subject Field */}
          <div className="flex items-center gap-3">
            <label className="text-xs text-slate-400 w-12 shrink-0">Subject:</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject..."
              className="flex-1 bg-white/[0.04] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none font-medium"
            />
          </div>

          {/* Body Textarea */}
          <div className="space-y-1">
            <textarea
              rows={10}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder="Write your email content here (supports Markdown)..."
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl p-4 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none resize-none font-sans leading-relaxed"
            />
          </div>

          {/* Attachments Display */}
          {attachments.length > 0 && (
            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl space-y-2">
              <span className="text-[11px] font-semibold text-slate-300">
                Attached Files ({attachments.length})
              </span>
              <div className="flex flex-wrap gap-2">
                {attachments.map((att, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 bg-white/[0.04] border border-white/10 px-2.5 py-1 rounded-lg text-xs"
                  >
                    <Paperclip className="w-3 h-3 text-emerald-400" />
                    <span className="text-slate-200 truncate max-w-[150px]">{att.filename}</span>
                    <span className="text-[10px] text-slate-400 font-mono">({formatBytes(att.size)})</span>
                    <button
                      type="button"
                      onClick={() => setAttachments(attachments.filter((_, idx) => idx !== i))}
                      className="text-slate-400 hover:text-red-400 ml-1"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Options: Open Tracking & File Upload */}
          <div className="pt-2 flex items-center justify-between border-t border-white/5 text-xs">
            <div className="flex items-center gap-4">
              <input
                type="file"
                multiple
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors"
              >
                <Paperclip className="w-3.5 h-3.5 text-emerald-400" />
                <span>Attach File</span>
              </button>

              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={trackOpens}
                  onChange={(e) => setTrackOpens(e.target.checked)}
                  className="rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-0"
                />
                <span className="text-[11px]">Track email opens (1x1 pixel)</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSending}
                className="flex items-center gap-2 px-5 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 rounded-lg font-semibold shadow-md shadow-emerald-500/10 transition-all active:scale-95"
              >
                {isSending ? (
                  <div className="w-3.5 h-3.5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5 stroke-[2.5]" />
                )}
                <span>Send Message</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
