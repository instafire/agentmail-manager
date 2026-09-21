import React from 'react';
import {
  X,
  Settings,
  Bell,
  Volume2,
  Eye,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (updates: Partial<AppSettings>) => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0f1118] border border-white/10 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between bg-[#141722]">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-emerald-400" />
            <h3 className="font-semibold text-sm text-white">Application Settings</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          {/* Real-time Notifications */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5 pr-4">
              <div className="font-medium text-white flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-emerald-400" />
                <span>In-App Toast Notifications</span>
              </div>
              <p className="text-slate-400 text-[11px]">
                Display banners when an inbound email arrives for any agent
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.notificationsEnabled}
              onChange={(e) => onUpdateSettings({ notificationsEnabled: e.target.checked })}
              className="w-4 h-4 rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-0 cursor-pointer"
            />
          </div>

          {/* Sound Chime */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5 pr-4">
              <div className="font-medium text-white flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Audio Alert Chime</span>
              </div>
              <p className="text-slate-400 text-[11px]">
                Play a subtle chime on incoming message events
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
              className="w-4 h-4 rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-0 cursor-pointer"
            />
          </div>

          {/* Auto Open Tracking */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5 pr-4">
              <div className="font-medium text-white flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                <span>Default Open Tracking</span>
              </div>
              <p className="text-slate-400 text-[11px]">
                Inject 1x1 tracking pixel by default when composing emails
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoOpenTracking}
              onChange={(e) => onUpdateSettings({ autoOpenTracking: e.target.checked })}
              className="w-4 h-4 rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-0 cursor-pointer"
            />
          </div>

          {/* Background Polling Sync */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5 pr-4">
              <div className="font-medium text-white flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                <span>Background Sync Frequency</span>
              </div>
              <p className="text-slate-400 text-[11px]">
                Fallback poll interval alongside WebSocket connection
              </p>
            </div>
            <select
              value={settings.pollIntervalSeconds}
              onChange={(e) => onUpdateSettings({ pollIntervalSeconds: Number(e.target.value) })}
              className="bg-white/[0.04] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
            >
              <option value={10} className="bg-[#141722]">10s (Rapid)</option>
              <option value={20} className="bg-[#141722]">20s (Standard)</option>
              <option value={60} className="bg-[#141722]">60s (Slow)</option>
            </select>
          </div>

          {/* Demo Mode Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="space-y-0.5 pr-4">
              <div className="font-medium text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Sandbox / Demo Mode</span>
              </div>
              <p className="text-slate-400 text-[11px]">
                Preload 3 realistic agent mailboxes for testing
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.demoMode}
              onChange={(e) => onUpdateSettings({ demoMode: e.target.checked })}
              className="w-4 h-4 rounded border-white/20 bg-white/5 text-amber-500 focus:ring-0 cursor-pointer"
            />
          </div>
        </div>

        <div className="px-5 py-3 border-t border-white/5 flex justify-end bg-white/[0.01]">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
