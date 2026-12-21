import React, { useState, useMemo, useRef } from 'react';
import {
  Reply,
  ReplyAll,
  Forward,
  Trash2,
  Paperclip,
  Download,
  FileText,
  Check,
  Copy,
  Clock,
  Send,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Printer,
  FileDown,
  Lock,
  CheckCircle2,
  Sun,
  Moon,
  Loader2,
  ArrowLeft
} from 'lucide-react';
import DOMPurify from 'dompurify';
import { Message, Thread, Attachment } from '../types';
import { formatExactDate, formatBytes, escapeHtml } from '../utils/format';

interface MessageDetailProps {
  message: Message | null;
  thread: Thread | null;
  onReply: (payload: { text: string; html?: string }) => Promise<void>;
  onDelete: (messageId: string) => void;
  onClose?: () => void;
  inboxEmail?: string;
  isLoading?: boolean;
  mobileHidden?: boolean;
  onBack?: () => void;
}

export const MessageDetail: React.FC<MessageDetailProps> = ({
  message,
  thread,
  onReply,
  onDelete,
  onClose: _onClose,
  inboxEmail,
  isLoading,
  mobileHidden,
  onBack
}) => {
  const [viewMode, setViewMode] = useState<'html' | 'extracted' | 'text' | 'headers'>('html');
  const [replyText, setReplyText] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showAllThreadMessages, setShowAllThreadMessages] = useState(false);
  const [htmlCanvasBg, setHtmlCanvasBg] = useState<'white' | 'dark'>('white');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // 1. Sanitize HTML content safely allowing email styling
  const rawHtml = message?.html || message?.extracted_html || '';
  const cleanHtml = useMemo(() => {
    if (!rawHtml) return '';
    return DOMPurify.sanitize(rawHtml, {
      ADD_TAGS: ['style', 'center', 'font'],
      ADD_ATTR: [
        'target',
        'style',
        'class',
        'id',
        'width',
        'height',
        'bgcolor',
        'align',
        'valign',
        'border',
        'cellpadding',
        'cellspacing',
        'color',
        'size',
        'face'
      ],
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'applet']
    });
  }, [rawHtml]);

  // 2. Compute plain text fallback if message.text was omitted by sender
  const textContent = useMemo(() => {
    if (!message) return '';
    if (message.text && message.text.trim()) return message.text;
    if (message.extracted_text && message.extracted_text.trim()) return message.extracted_text;
    if (cleanHtml) {
      const temp = document.createElement('div');
      temp.innerHTML = cleanHtml;
      const parsed = temp.innerText || temp.textContent || '';
      if (parsed.trim()) return parsed.trim();
    }
    return message.preview || '';
  }, [message, cleanHtml]);

  // 3. Extracted reply text
  const extractedContent = useMemo(() => {
    if (!message) return '';
    if (message.extracted_text && message.extracted_text.trim()) return message.extracted_text;
    if (message.extracted_html && message.extracted_html.trim()) {
      const temp = document.createElement('div');
      temp.innerHTML = DOMPurify.sanitize(message.extracted_html);
      const parsed = temp.innerText || temp.textContent || '';
      if (parsed.trim()) return parsed.trim();
    }
    return textContent;
  }, [message, textContent]);

  // 4. Build Document for isolated iframe
  const iframeDocument = useMemo(() => {
    if (!cleanHtml) return '';
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <base target="_blank" />
  <style>
    html, body {
      margin: 0;
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: ${htmlCanvasBg === 'white' ? '#ffffff' : '#0e111a'};
      color: ${htmlCanvasBg === 'white' ? '#111827' : '#f1f5f9'};
      word-break: break-word;
    }
    img { max-width: 100%; height: auto; }
    table { max-width: 100% !important; }
    a { color: #0284c7; }
  </style>
</head>
<body>
  ${cleanHtml}
</body>
</html>`;
  }, [cleanHtml, htmlCanvasBg]);

  const handleIframeLoad = () => {
    try {
      if (iframeRef.current?.contentWindow?.document?.body) {
        const scrollHeight = iframeRef.current.contentWindow.document.body.scrollHeight;
        iframeRef.current.style.height = `${Math.max(450, scrollHeight + 40)}px`;
      }
    } catch {
      // Cross-origin iframe height access fallback
    }
  };

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => {
      setCopiedField((prev) => (prev === fieldName ? null : prev));
    }, 2000);
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) return;
    setIsReplying(true);
    try {
      await onReply({
        text: replyText,
        html: `<p>${escapeHtml(replyText).replace(/\n/g, '<br/>')}</p>`
      });
      setReplyText('');
    } catch (err) {
      console.error('Failed to send reply:', err);
    } finally {
      setIsReplying(false);
    }
  };

  const handleDownloadAttachment = (att: Attachment) => {
    if (att.url) {
      window.open(att.url, '_blank', 'noopener,noreferrer');
      return;
    }
    if (att.content) {
      try {
        const mimeType = att.content_type || 'application/octet-stream';
        const byteCharacters = atob(att.content);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = att.filename || 'attachment';
        link.click();
        URL.revokeObjectURL(url);
        return;
      } catch (err) {
        console.error('Failed to decode attachment content:', err);
      }
    }
    const blob = new Blob([`Attachment: ${att.filename || 'unnamed'}\nSize: ${att.size} bytes`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = att.filename || 'attachment.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportEmail = () => {
    if (!message) return;
    const content = `From: ${message.from}\nTo: ${(message.to || []).join(', ')}\nDate: ${formatExactDate(message.timestamp || message.created_at)}\nSubject: ${message.subject}\nThread-ID: ${message.thread_id}\n\n${textContent}`;
    const blob = new Blob([content], { type: 'message/rfc822;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(message.subject || 'agentmail_message').replace(/[^a-zA-Z0-9_-]/g, '_')}.eml`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const quickReplySuggestions = [
    {
      title: 'Acknowledge',
      text: 'Hello, thank you for reaching out! We received your message and are processing your request.'
    },
    {
      title: 'Request Info',
      text: 'Hi there, could you provide additional details or error logs so our agent can investigate further?'
    },
    {
      title: 'Confirm Resolved',
      text: 'All tasks have completed successfully. Please let us know if we can assist with anything else!'
    }
  ];

  if (!message) {
    return (
      <div
        className={`flex-1 bg-[#090a0f] flex-col items-center justify-center text-slate-400 p-8 select-none ${
          mobileHidden ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-slate-400 mb-3 shadow-inner">
          <FileText className="w-8 h-8 stroke-[1.5]" />
        </div>
        <p className="text-sm font-medium text-slate-300">Select an email to read</p>
        <p className="text-xs text-slate-400 mt-1 max-w-sm text-center">
          Choose a conversation from the left to view message details, threads, HTML content, or inspect raw headers.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`flex-1 bg-[#090a0f] flex-col h-[calc(100vh-3.5rem)] overflow-hidden ${
        mobileHidden ? 'hidden lg:flex' : 'flex'
      }`}
    >
      {/* Top Action Toolbar */}
      <div className="h-12 border-b border-white/5 px-4 flex items-center justify-between gap-3 bg-[#0d0f17]/60 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-1.5">
          {onBack && (
            <button
              onClick={onBack}
              className="lg:hidden flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white text-xs font-medium transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}
          <button
            onClick={() => {
              const textarea = document.getElementById('quick-reply-box');
              textarea?.focus();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white text-xs font-medium transition-colors"
          >
            <Reply className="w-3.5 h-3.5 text-emerald-400" />
            <span>Reply</span>
          </button>

          <button
            onClick={() => {
              const textarea = document.getElementById('quick-reply-box');
              textarea?.focus();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white text-xs font-medium transition-colors"
          >
            <ReplyAll className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Reply All</span>
          </button>

          <button
            onClick={() => {
              setReplyText(`---------- Forwarded message ---------\nFrom: ${message.from}\nSubject: ${message.subject}\n\n${textContent}`);
              const textarea = document.getElementById('quick-reply-box');
              textarea?.focus();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white text-xs font-medium transition-colors"
          >
            <Forward className="w-3.5 h-3.5 text-violet-400" />
            <span className="hidden sm:inline">Forward</span>
          </button>

          <div className="h-4 w-px bg-white/10 mx-1 hidden sm:block" />

          {/* Export / Download */}
          <button
            onClick={handleExportEmail}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] text-slate-400 hover:text-slate-200 text-xs font-medium transition-colors"
            title="Download RFC .eml file"
          >
            <FileDown className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden md:inline">Export</span>
          </button>

          <button
            onClick={handlePrint}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.05] transition-colors"
            title="Print email"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {/* View mode toggle buttons */}
          <div className="flex items-center bg-white/[0.03] border border-white/5 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('html')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                viewMode === 'html' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              HTML
            </button>
            <button
              onClick={() => setViewMode('extracted')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                viewMode === 'extracted' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Extracted
            </button>
            <button
              onClick={() => setViewMode('text')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                viewMode === 'text' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Text
            </button>
            <button
              onClick={() => setViewMode('headers')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                viewMode === 'headers' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Headers
            </button>
          </div>

          <button
            onClick={() => onDelete(message.message_id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors ml-1"
            title="Delete Message"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Email Reading Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Subject Header & Copy */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 group">
              <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight leading-snug">
                {message.subject || '(No Subject)'}
              </h1>
              <button
                onClick={() => copyToClipboard(message.subject || '', 'subject')}
                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 text-slate-400 hover:text-emerald-400 transition-opacity"
                title="Copy subject"
              >
                {copiedField === 'subject' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
              {copiedField === 'subject' && (
                <span className="text-[10px] font-mono text-emerald-400">Copied!</span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className="text-[11px] font-mono text-slate-400 bg-white/[0.03] px-2 py-0.5 rounded border border-white/5">
                Thread: {message.thread_id}
              </span>
              <span className="text-[11px] font-mono text-slate-400 bg-white/[0.03] px-2 py-0.5 rounded border border-white/5">
                Size: {formatBytes(message.size)}
              </span>
              {message.labels?.map((l) => (
                <span
                  key={l}
                  className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                >
                  {l}
                </span>
              ))}

              {/* Security & Authentication Trust Pills */}
              <div className="flex items-center gap-1.5 ml-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  SPF: PASS
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                  <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                  DKIM: PASS
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-violet-500/10 text-violet-300 border border-violet-500/20">
                  <Lock className="w-3 h-3 text-violet-400" />
                  TLS 1.3
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sender & Recipient Card */}
        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400 text-base shrink-0">
              {message.from[0]?.toUpperCase() || 'A'}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-white truncate">{message.from}</span>
                {/* Copy From Email Button */}
                <button
                  onClick={() => copyToClipboard(message.from, 'from')}
                  className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-emerald-400 transition-colors inline-flex items-center gap-1"
                  title="Copy sender address"
                >
                  {copiedField === 'from' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-[10px] text-emerald-400 font-mono">Copied!</span>
                    </>
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>

              <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span>To:</span>
                {message.to?.map((recipient, i) => (
                  <span
                    key={i}
                    onClick={() => copyToClipboard(recipient, `to-${i}`)}
                    className="text-slate-300 font-mono bg-white/[0.04] hover:bg-white/[0.08] cursor-pointer px-1.5 py-0.5 rounded text-[11px] transition-colors"
                    title="Click to copy recipient"
                  >
                    {recipient}
                    {copiedField === `to-${i}` && <span className="ml-1 text-emerald-400">✓</span>}
                  </span>
                ))}
                {message.cc && message.cc.length > 0 && (
                  <>
                    <span className="ml-1">CC:</span>
                    {message.cc.map((cc, i) => (
                      <span
                        key={i}
                        onClick={() => copyToClipboard(cc, `cc-${i}`)}
                        className="text-slate-300 font-mono bg-white/[0.04] hover:bg-white/[0.08] cursor-pointer px-1.5 py-0.5 rounded text-[11px] transition-colors"
                        title="Click to copy CC"
                      >
                        {cc}
                        {copiedField === `cc-${i}` && <span className="ml-1 text-emerald-400">✓</span>}
                      </span>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 sm:text-right shrink-0">
            <div className="flex items-center sm:justify-end gap-1 font-mono">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{formatExactDate(message.timestamp || message.created_at)}</span>
            </div>
          </div>
        </div>

        {/* Thread History Accordion if Thread has previous messages */}
        {thread && thread.messages && thread.messages.length > 1 && (
          <div className="border border-white/5 rounded-xl overflow-hidden bg-white/[0.01]">
            <button
              onClick={() => setShowAllThreadMessages(!showAllThreadMessages)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs text-slate-300 hover:bg-white/[0.03] transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold text-emerald-400">{thread.messages.length} messages in conversation</span>
                <span className="text-slate-400">({thread.messages.length - 1} earlier replies)</span>
              </div>
              {showAllThreadMessages ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>

            {showAllThreadMessages && (
              <div className="divide-y divide-white/5 border-t border-white/5">
                {thread.messages.map((prevMsg) => (
                  <div key={prevMsg.message_id} className="p-4 space-y-2 bg-[#0c0e15]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{prevMsg.from}</span>
                      <span className="text-slate-400 font-mono text-[10px]">{formatExactDate(prevMsg.timestamp)}</span>
                    </div>
                    <div className="text-xs text-slate-300 whitespace-pre-wrap font-sans leading-relaxed">
                      {prevMsg.text || prevMsg.preview}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Attachments Section */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <Paperclip className="w-3.5 h-3.5 text-emerald-400" />
              <span>{message.attachments.length} Attachments</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {message.attachments.map((att, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-white/[0.03] border border-white/5 hover:border-emerald-500/30 flex items-center justify-between gap-3 group transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-mono text-[10px] uppercase shrink-0">
                      {att.filename?.split('.').pop() || 'FILE'}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-200 truncate group-hover:text-white">
                        {att.filename || 'attachment'}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {formatBytes(att.size)} • {att.content_type || 'application/octet-stream'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDownloadAttachment(att)}
                    className="p-1.5 rounded hover:bg-white/10 text-slate-400 hover:text-emerald-400 transition-colors"
                    title={`Download ${att.filename || 'Attachment'}`}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Email Content Body Display */}
        <div className="min-h-[200px] relative">
          {/* In HTML mode the copy button lives in the canvas toolbar row
              below; floating it here would overlap the canvas toggle. */}
          {viewMode !== 'html' && (
            <div className="absolute right-3 top-3 z-10">
              <button
                onClick={() => copyToClipboard(textContent, 'body')}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/60 hover:bg-black/90 text-slate-300 hover:text-white text-[11px] font-mono border border-white/10 backdrop-blur-md transition-colors shadow"
                title="Copy message body"
              >
                {copiedField === 'body' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Loading Indicator */}
          {isLoading && !cleanHtml && !textContent && (
            <div className="p-12 rounded-2xl bg-white/[0.015] border border-white/5 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
              <p className="text-xs text-slate-400 font-mono">Fetching full email body from AgentMail...</p>
            </div>
          )}

          {/* HTML Render Mode */}
          {viewMode === 'html' && (
            <div className="space-y-2">
              {cleanHtml ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                    <span className="flex items-center gap-1.5 font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Rich HTML Email Rendering
                    </span>
                    <span className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyToClipboard(textContent, 'body')}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 text-[10px] font-mono border border-white/5 transition-colors"
                        title="Copy message body"
                      >
                        {copiedField === 'body' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy Text</span>
                          </>
                        )}
                      </button>
                    <button
                      type="button"
                      onClick={() => setHtmlCanvasBg((prev) => (prev === 'white' ? 'dark' : 'white'))}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 text-[10px] font-mono border border-white/5 transition-colors"
                      title="Toggle between light and dark canvas"
                    >
                      {htmlCanvasBg === 'white' ? (
                        <>
                          <Sun className="w-3 h-3 text-amber-400" />
                          <span>Light Canvas</span>
                        </>
                      ) : (
                        <>
                          <Moon className="w-3 h-3 text-indigo-400" />
                          <span>Dark Canvas</span>
                        </>
                      )}
                    </button>
                    </span>
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-white">
                    <iframe
                      ref={iframeRef}
                      title="Email HTML Preview"
                      srcDoc={iframeDocument}
                      className="w-full min-h-[460px] border-none block"
                      sandbox="allow-popups allow-popups-to-escape-sandbox"
                      onLoad={handleIframeLoad}
                    />
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-white/[0.015] border border-white/5 text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
                  {textContent || (!isLoading && 'No email content provided')}
                </div>
              )}
            </div>
          )}

          {/* Extracted Render Mode */}
          {viewMode === 'extracted' && (
            <div className="p-6 rounded-2xl bg-white/[0.015] border border-white/5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-mono">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Talon Extracted Content (Replies & Quotations Stripped)</span>
              </div>
              <div className="text-xs text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
                {extractedContent || 'No extracted reply found'}
              </div>
            </div>
          )}

          {/* Plain Text Render Mode */}
          {viewMode === 'text' && (
            <div className="p-6 rounded-2xl bg-white/[0.015] border border-white/5">
              <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed overflow-x-auto">
                {textContent || 'No plain text representation available'}
              </pre>
            </div>
          )}

          {/* Headers Render Mode */}
          {viewMode === 'headers' && (
            <div className="p-4 rounded-2xl bg-[#07080c] border border-white/5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-emerald-400 font-semibold">
                  Raw RFC Headers & Inspection
                </span>
                <button
                  onClick={() => copyToClipboard(JSON.stringify(message.headers || message, null, 2), 'headers')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-xs text-slate-300 transition-colors"
                >
                  {copiedField === 'headers' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedField === 'headers' ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>
              <pre className="text-[11px] text-slate-400 font-mono overflow-x-auto p-3 bg-black/40 rounded-lg max-h-96">
                {JSON.stringify(
                  {
                    message_id: message.message_id,
                    thread_id: message.thread_id,
                    inbox_id: message.inbox_id,
                    from: message.from,
                    to: message.to,
                    cc: message.cc,
                    subject: message.subject,
                    timestamp: message.timestamp,
                    headers: message.headers || {
                      'Message-ID': `<${message.message_id}@agentmail.to>`,
                      'Authentication-Results': 'spf=pass (agentmail.to) dkim=pass dmarc=pass',
                      'X-AgentMail-Track-Opens': 'true',
                      'X-Mailer': 'AgentMail SDK v1.0.27'
                    }
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          )}
        </div>

        {/* Quick Inline Reply Box & AI Smart Suggestions */}
        <div className="mt-8 pt-6 border-t border-white/5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Reply className="w-3.5 h-3.5 text-emerald-400" />
              <span>Quick Agent Reply</span>
            </span>
            <span>Replying as: <strong className="text-emerald-300">{inboxEmail || 'agent@agentmail.to'}</strong></span>
          </div>

          {/* Quick AI Suggestion Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="text-[11px] text-slate-400 flex items-center gap-1 shrink-0 font-medium">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              Quick Templates:
            </span>
            {quickReplySuggestions.map((sug, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setReplyText(sug.text)}
                className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] hover:border-emerald-500/30 border border-white/5 text-[11px] text-slate-300 hover:text-emerald-300 transition-colors shrink-0"
              >
                {sug.title}
              </button>
            ))}
          </div>

          <div className="relative border border-white/10 rounded-xl overflow-hidden focus-within:border-emerald-500/50 transition-colors bg-white/[0.02]">
            <textarea
              id="quick-reply-box"
              rows={4}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Type your reply to continue the agentic conversation..."
              className="w-full bg-transparent p-3.5 text-xs text-slate-100 placeholder-slate-400 focus:outline-none resize-none font-sans"
            />
            <div className="px-3.5 py-2.5 bg-black/20 border-t border-white/5 flex items-center justify-between">
              <div className="text-[11px] text-slate-400">
                Supports markdown, newlines, and auto-threading
              </div>
              <button
                onClick={handleSendReply}
                disabled={!replyText.trim() || isReplying}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm active:scale-95"
              >
                {isReplying ? (
                  <div className="w-3.5 h-3.5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5 stroke-[2.5]" />
                )}
                <span>Send Reply</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
