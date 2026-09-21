import React, { useState } from 'react';
import {
  X,
  Layers,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Account } from '../types';
import { api } from '../services/api';

interface AccountManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  activeAccountId: string;
  onSelectAccount: (id: string) => void;
  onAddAccount: (account: { name: string; apiKey: string; color?: string; role?: string }) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
  isDemoMode?: boolean;
  onToggleDemoMode?: () => void;
}

export const AccountManagerModal: React.FC<AccountManagerModalProps> = ({
  isOpen,
  onClose,
  accounts,
  activeAccountId,
  onSelectAccount,
  onAddAccount,
  onDeleteAccount,
  isDemoMode: _isDemoMode,
  onToggleDemoMode: _onToggleDemoMode
}) => {
  const [tab, setTab] = useState<'list' | 'add' | 'signup'>('list');

  // Add existing key state
  const [name, setName] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [color, setColor] = useState('#10b981');
  const [role, setRole] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState<{ valid?: boolean; error?: string; scope?: string } | null>(null);
  const [showKeyMap, setShowKeyMap] = useState<Record<string, boolean>>({});

  // Sign up agent state
  const [signupEmail, setSignupEmail] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupStep, setSignupStep] = useState<1 | 2>(1);
  const [signupApiKey, setSignupApiKey] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [signupError, setSignupError] = useState('');

  if (!isOpen) return null;

  const colorPresets = ['#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4'];

  const handleVerifyKey = async () => {
    if (!apiKey.trim()) return;
    setIsVerifying(true);
    setVerifyStatus(null);
    try {
      const res = await api.verifyKey(apiKey.trim());
      setVerifyStatus({ valid: true, scope: res.scope_type || 'organization' });
    } catch (err: any) {
      setVerifyStatus({ valid: false, error: err.message });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !apiKey.trim()) return;

    try {
      await onAddAccount({
        name: name.trim(),
        apiKey: apiKey.trim(),
        color,
        role: role.trim() || 'AI Agent Account'
      });
      setName('');
      setApiKey('');
      setVerifyStatus(null);
      setTab('list');
    } catch (err: any) {
      alert(`Failed to add account: ${err.message}`);
    }
  };

  const handleStartSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupEmail.trim() || !signupUsername.trim()) return;
    setIsSigningUp(true);
    setSignupError('');

    try {
      const res = await api.agentSignUp(signupEmail.trim(), signupUsername.trim());
      setSignupApiKey(res.api_key);
      setSignupStep(2);
    } catch (err: any) {
      setSignupError(err.message || 'Agent registration failed');
    } finally {
      setIsSigningUp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim() || !signupApiKey) return;
    setIsSigningUp(true);
    setSignupError('');

    try {
      await api.agentVerify(signupApiKey, otpCode.trim());
      // Account is verified! Add it directly to accounts
      await onAddAccount({
        name: `${signupUsername} (Autonomous)`,
        apiKey: signupApiKey,
        color: '#10b981',
        role: 'Verified Autonomous Agent'
      });
      setTab('list');
      setSignupStep(1);
      setSignupEmail('');
      setSignupUsername('');
      setOtpCode('');
    } catch (err: any) {
      setSignupError(err.message || 'OTP verification failed');
    } finally {
      setIsSigningUp(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0f1118] border border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-white/5 flex items-center justify-between bg-[#141722]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-white">AgentMail Accounts Manager</h3>
              <p className="text-[11px] text-slate-400">Control and aggregate multi-tenant agent credentials</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-5 pt-3 border-b border-white/5 flex items-center gap-2 bg-white/[0.01]">
          <button
            onClick={() => setTab('list')}
            className={`pb-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
              tab === 'list'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Configured Accounts ({accounts.length})
          </button>
          <button
            onClick={() => setTab('add')}
            className={`pb-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
              tab === 'add'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            + Add Existing API Key
          </button>
          <button
            onClick={() => setTab('signup')}
            className={`pb-2.5 px-3 text-xs font-medium border-b-2 transition-colors ${
              tab === 'signup'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            🤖 Register New Agent (OTP)
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: ACCOUNTS LIST */}
          {tab === 'list' && (
            <div className="space-y-4">
              {/* Unified View Option */}
              <div
                onClick={() => {
                  onSelectAccount('all');
                  onClose();
                }}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                  activeAccountId === 'all'
                    ? 'bg-blue-500/10 border-blue-500/40 glow-cyan'
                    : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-white">Unified Multi-Account View</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono">
                        Aggregate
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Stream inboxes, threads, and notifications across all {accounts.length} agent credentials
                    </p>
                  </div>
                </div>
                {activeAccountId === 'all' && (
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                )}
              </div>

              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 pt-2">
                Managed Accounts
              </div>

              {/* Accounts Cards */}
              <div className="space-y-2.5">
                {accounts.map((acc) => {
                  const isActive = activeAccountId === acc.id;
                  const showKey = showKeyMap[acc.id];
                  const maskedKey = acc.apiKey.substring(0, 8) + '••••••••••••••••' + acc.apiKey.slice(-4);

                  return (
                    <div
                      key={acc.id}
                      className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        isActive
                          ? 'bg-white/[0.05] border-emerald-500/50'
                          : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                      }`}
                    >
                      <div
                        onClick={() => {
                          onSelectAccount(acc.id);
                          onClose();
                        }}
                        className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold shrink-0 shadow-sm"
                          style={{
                            backgroundColor: acc.color + '20',
                            color: acc.color,
                            border: `1px solid ${acc.color}40`
                          }}
                        >
                          {acc.avatar || '🤖'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-white truncate">{acc.name}</span>
                            {acc.isDemo && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">
                                Sandbox
                              </span>
                            )}
                            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white/[0.05] text-slate-300">
                              {acc.scopeType || 'Org'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-mono">
                            <span>{showKey ? acc.apiKey : maskedKey}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowKeyMap({ ...showKeyMap, [acc.id]: !showKey });
                              }}
                              className="text-slate-400 hover:text-slate-200"
                            >
                              {showKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </button>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 truncate">{acc.role}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isActive && (
                          <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Active
                          </span>
                        )}

                        {!acc.isDemo && (
                          <button
                            onClick={() => onDeleteAccount(acc.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title="Remove Account"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: ADD EXISTING API KEY */}
          {tab === 'add' && (
            <form onSubmit={handleSaveAccount} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Account / Agent Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Production Support Bot"
                  className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">AgentMail API Key</label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="am_..."
                    className="flex-1 bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={handleVerifyKey}
                    disabled={isVerifying || !apiKey.trim()}
                    className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-medium text-white transition-colors"
                  >
                    {isVerifying ? 'Checking...' : 'Test Key'}
                  </button>
                </div>

                {verifyStatus && (
                  <div
                    className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                      verifyStatus.valid
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}
                  >
                    {verifyStatus.valid ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Valid API Key! Scope: <strong>{verifyStatus.scope}</strong></span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{verifyStatus.error}</span>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Agent Role / Purpose</label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Autonomous Customer Triage Assistant"
                  className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Badge Color Accent</label>
                <div className="flex items-center gap-2">
                  {colorPresets.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-7 h-7 rounded-full transition-transform ${
                        color === c ? 'scale-110 ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-white/5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTab('list')}
                  className="px-4 py-2 rounded-lg hover:bg-white/5 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-all shadow-md shadow-emerald-500/10 active:scale-95"
                >
                  Save Account
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: REGISTER NEW AGENT WITH OTP */}
          {tab === 'signup' && (
            <div className="space-y-4">
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-300 flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                <p>
                  Register a fresh AgentMail agent without leaving this dashboard. AgentMail will send a 6-digit OTP to your human email to activate the account.
                </p>
              </div>

              {signupStep === 1 ? (
                <form onSubmit={handleStartSignUp} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Your Email Address</label>
                    <input
                      type="email"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="human@example.com"
                      className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none"
                      required
                    />
                    <p className="text-[10px] text-slate-400">
                      The OTP code will be sent to this email for verification.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Agent Username</label>
                    <input
                      type="text"
                      value={signupUsername}
                      onChange={(e) => setSignupUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                      placeholder="my-agent"
                      className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-emerald-500/50 focus:outline-none font-mono"
                      required
                    />
                  </div>

                  {signupError && (
                    <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{signupError}</span>
                    </div>
                  )}

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSigningUp}
                      className="flex items-center gap-1.5 px-5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-lg transition-all active:scale-95"
                    >
                      {isSigningUp ? (
                        'Requesting OTP...'
                      ) : (
                        <>
                          <span>Request Registration OTP</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="p-3 bg-white/[0.03] border border-white/5 rounded-xl space-y-1 text-xs">
                    <div className="text-slate-300">
                      OTP Sent to: <strong className="text-white">{signupEmail}</strong>
                    </div>
                    <div className="text-slate-400 font-mono text-[11px] truncate">
                      API Key: {signupApiKey.substring(0, 10)}...
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">6-Digit Verification Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.trim())}
                      placeholder="123456"
                      className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-center text-lg tracking-widest text-emerald-400 font-mono focus:border-emerald-500/50 focus:outline-none"
                      required
                    />
                  </div>

                  {signupError && (
                    <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{signupError}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setSignupStep(1)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      disabled={isSigningUp || otpCode.length < 6}
                      className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-lg transition-all active:scale-95"
                    >
                      {isSigningUp ? 'Verifying...' : 'Complete & Unlock Agent'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
