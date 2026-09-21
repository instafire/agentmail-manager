import React from 'react';
import { Mail, CheckCircle2, AlertCircle, X, ExternalLink } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  body?: string;
  messageId?: string;
  timestamp: number;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  onSelectMessage?: (messageId: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
  onSelectMessage
}) => {
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map((toast) => {
        return (
          <div
            key={toast.id}
            className="pointer-events-auto bg-[#141722]/95 border border-white/10 backdrop-blur-md p-3.5 rounded-xl shadow-2xl flex items-start gap-3 animate-in slide-in-from-top-3 duration-200 group hover:border-emerald-500/30"
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
              toast.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : toast.type === 'error'
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                : toast.type === 'warning'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
            }`}>
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : toast.type === 'error' || toast.type === 'warning' ? (
                <AlertCircle className="w-4 h-4" />
              ) : (
                <Mail className="w-4 h-4" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-white tracking-tight">
                {toast.title}
              </div>
              {toast.body && (
                <div className="text-[11px] text-slate-300 mt-0.5 line-clamp-2 leading-relaxed">
                  {toast.body}
                </div>
              )}

              {toast.messageId && onSelectMessage && (
                <button
                  onClick={() => {
                    onSelectMessage(toast.messageId!);
                    onDismiss(toast.id);
                  }}
                  className="mt-1.5 text-[10px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                >
                  <span>Open Message</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              onClick={() => onDismiss(toast.id)}
              className="text-slate-400 hover:text-white p-1 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
