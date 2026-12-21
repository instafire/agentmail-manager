import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { MessageList } from './components/MessageList';
import { MessageDetail } from './components/MessageDetail';
import { ComposerModal } from './components/ComposerModal';
import { CreateInboxModal } from './components/CreateInboxModal';
import { AccountManagerModal } from './components/AccountManagerModal';
import { DomainsView } from './components/DomainsView';
import { WebhooksView } from './components/WebhooksView';
import { ListsView } from './components/ListsView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsModal } from './components/SettingsModal';
import { CommandPalette } from './components/CommandPalette';
import { SimulateEmailModal } from './components/SimulateEmailModal';
import { ToastContainer, ToastMessage } from './components/ToastContainer';
import { api } from './services/api';
import { playNotificationChime } from './utils/format';
import {
  Account,
  Inbox,
  Message,
  Thread,
  Domain,
  Webhook,
  ListEntry,
  AppSettings,
  MetricsData
} from './types';

export function App() {
  // Global App State
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string>('all');
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'dark',
    pollIntervalSeconds: 20,
    notificationsEnabled: true,
    soundEnabled: true,
    autoOpenTracking: true,
    demoMode: true,
    activeAccountId: 'all'
  });
  const [isDemoMode, setIsDemoMode] = useState(true);

  // Inboxes & Mailbox
  const [inboxes, setInboxes] = useState<Inbox[]>([]);
  const [selectedInboxId, setSelectedInboxId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [fullMessage, setFullMessage] = useState<Message | null>(null);
  const [isLoadingMessageDetail, setIsLoadingMessageDetail] = useState(false);
  const [selectedThread, setSelectedThread] = useState<Thread | null>(null);

  // Configuration views data
  const [domains, setDomains] = useState<Domain[]>([]);
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [lists, setLists] = useState<ListEntry[]>([]);
  const [metrics, setMetrics] = useState<MetricsData | null>(null);

  // UI state
  const [currentView, setCurrentView] = useState<string>('messages');
  const [currentFolder, setCurrentFolder] = useState<string>('inbox');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isWsConnected, setIsWsConnected] = useState(false);
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Modals & Panels
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isCreateInboxOpen, setIsCreateInboxOpen] = useState(false);
  const [isAccountManagerOpen, setIsAccountManagerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  // Small-screen layout: the sidebar becomes a drawer and the message
  // panes show one at a time (list -> detail with a back button).
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<'list' | 'detail'>('list');

  // Navigating (view, folder, account, inbox) returns small screens to the
  // list pane and closes the drawer.
  const handleNavigate = <T,>(apply: (value: T) => void) => (value: T) => {
    apply(value);
    setMobilePane('list');
    setIsSidebarOpen(false);
  };
  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);

  const addToast = (toast: Omit<ToastMessage, 'id' | 'timestamp'>) => {
    const newToast: ToastMessage = {
      ...toast,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now()
    };
    setToasts((prev) => [newToast, ...prev.slice(0, 4)]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
    }, 6000);
  };

  // 1. Initial Load: Fetch Accounts, Settings, and Message State
  const loadAccountsAndSettings = useCallback(async () => {
    try {
      const data = await api.getAccounts();
      setAccounts(data.accounts || []);
      setSettings(data.settings);
      setIsDemoMode(data.isDemoMode);
      if (data.settings.activeAccountId) {
        setActiveAccountId(data.settings.activeAccountId);
      } else if (data.accounts.length > 0) {
        setActiveAccountId(data.accounts[0].id);
      }
      try {
        const state = await api.getMessageState();
        if (state.starredIds) setStarredIds(state.starredIds);
        if (state.readIds) setReadIds(state.readIds);
      } catch {
        // Fallback to local state if state endpoint is not supported
      }
    } catch (err) {
      console.error('Failed to load accounts:', err);
    }
  }, []);

  // 2. Fetch Inboxes for Active Account
  const loadInboxes = useCallback(async () => {
    try {
      const data = await api.getInboxes(activeAccountId);
      setInboxes(data.inboxes || []);
    } catch (err) {
      console.error('Failed to load inboxes:', err);
    }
  }, [activeAccountId]);

  // 3. Fetch Messages for Current View / Folder / Inbox
  const loadMessages = useCallback(async () => {
    setIsLoading(true);
    try {
      if (selectedInboxId) {
        const data = await api.getMessages(selectedInboxId, {
          accountId: activeAccountId === 'all' ? undefined : activeAccountId,
          labels: currentFolder === 'inbox' ? undefined : currentFolder,
          search: searchQuery || undefined
        });
        setMessages(data.messages || []);
      } else {
        // Unified / Account-wide
        const data = await api.getUnifiedMessages({
          label: currentFolder === 'inbox' ? undefined : currentFolder,
          search: searchQuery || undefined
        });
        // If not 'all', filter by accountId
        let list = data.messages || [];
        if (activeAccountId !== 'all') {
          list = list.filter((m) => m.accountId === activeAccountId);
        }
        setMessages(list);
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedInboxId, activeAccountId, currentFolder, searchQuery]);

  // 4. Fetch Secondary Views Data
  const loadAuxData = useCallback(async () => {
    try {
      const [domData, whData, lstData, metData] = await Promise.all([
        api.getDomains(activeAccountId === 'all' ? undefined : activeAccountId),
        api.getWebhooks(activeAccountId === 'all' ? undefined : activeAccountId),
        api.getLists(activeAccountId === 'all' ? undefined : activeAccountId),
        api.getMetrics(activeAccountId === 'all' ? undefined : activeAccountId)
      ]);
      setDomains(domData.domains || []);
      setWebhooks(whData.webhooks || []);
      setLists(lstData.lists || []);
      setMetrics(metData);
    } catch (err) {
      console.error('Failed to load aux data:', err);
    }
  }, [activeAccountId]);

  // Message selection handler
  const handleSelectMessage = useCallback((id: string) => {
    setSelectedMessageId(id);
    setMobilePane('detail');
    setReadIds((prev) => {
      if (!prev.includes(id)) {
        api.markRead(id, true).catch(() => {});
        return [...prev, id];
      }
      return prev;
    });
  }, []);

  const handleToggleStar = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    api.toggleStar(id)
      .then((res) => {
        setStarredIds(res.starredIds);
      })
      .catch(() => {
        setStarredIds((prev) =>
          prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
        );
      });
  }, []);

  // Initial mount
  useEffect(() => {
    loadAccountsAndSettings();
  }, [loadAccountsAndSettings]);

  // When account, inbox, or folder changes, refresh data
  useEffect(() => {
    setSelectedMessageIds([]);
    loadInboxes();
    loadMessages();
    loadAuxData();
  }, [activeAccountId, selectedInboxId, currentFolder, loadInboxes, loadMessages, loadAuxData]);

  // Auto-select first message if current selection is invalid
  useEffect(() => {
    if (messages.length > 0) {
      const hasSelected = messages.some((m) => m.message_id === selectedMessageId);
      if (!selectedMessageId || !hasSelected) {
        setSelectedMessageId(messages[0].message_id);
      }
    }
  }, [messages, selectedMessageId]);

  // Fetch full message details and thread when message selection changes
  useEffect(() => {
    if (!selectedMessageId) {
      setFullMessage(null);
      setSelectedThread(null);
      return;
    }

    const selectedMsg = messages.find((m) => m.message_id === selectedMessageId);
    if (!selectedMsg) {
      setFullMessage(null);
      setSelectedThread(null);
      return;
    }

    // Set immediate summary so user sees title/from without delay
    setFullMessage(selectedMsg);

    // Fetch thread if thread_id exists
    if (selectedMsg.thread_id) {
      const threadAccId = selectedMsg.accountId || (activeAccountId === 'all' ? undefined : activeAccountId);
      api.getThread(selectedMsg.inbox_id, selectedMsg.thread_id, threadAccId)
        .then((t) => setSelectedThread(t))
        .catch(() => setSelectedThread(null));
    } else {
      setSelectedThread(null);
    }

    let isCancelled = false;
    setIsLoadingMessageDetail(true);

    const accId = selectedMsg.accountId || (activeAccountId === 'all' ? undefined : activeAccountId);
    api.getMessage(selectedMsg.inbox_id, selectedMsg.message_id, accId)
      .then((detailed) => {
        if (isCancelled) return;
        const merged = { ...selectedMsg, ...detailed };
        setFullMessage(merged);
        // Cache detailed message into messages array
        setMessages((prev) =>
          prev.map((m) => (m.message_id === detailed.message_id ? { ...m, ...detailed } : m))
        );
      })
      .catch((err) => {
        console.error('Failed to load full message details:', err);
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingMessageDetail(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [selectedMessageId, activeAccountId, messages]);

  // 5. Global Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeElement = document.activeElement;
      const isInput =
        activeElement?.tagName === 'INPUT' ||
        activeElement?.tagName === 'TEXTAREA' ||
        (activeElement as HTMLElement)?.isContentEditable;

      // Ctrl+K or Cmd+K: Toggle Command Palette
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (isInput) return;

      // 'c' to Compose
      if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setIsComposeOpen(true);
      }

      // 'j' to navigate down / next message
      if (e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (messages.length === 0) return;
        const currentIndex = messages.findIndex((m) => m.message_id === selectedMessageId);
        const nextIndex = Math.min(messages.length - 1, currentIndex + 1);
        handleSelectMessage(messages[nextIndex].message_id);
      }

      // 'k' to navigate up / prev message
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (messages.length === 0) return;
        const currentIndex = messages.findIndex((m) => m.message_id === selectedMessageId);
        const prevIndex = Math.max(0, currentIndex - 1);
        handleSelectMessage(messages[prevIndex].message_id);
      }

      // 'Escape' closes modals
      if (e.key === 'Escape') {
        setIsCommandPaletteOpen(false);
        setIsSimulateModalOpen(false);
        setIsComposeOpen(false);
        setIsCreateInboxOpen(false);
        setIsAccountManagerOpen(false);
        setIsSettingsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [messages, selectedMessageId, handleSelectMessage]);

  // 6. Setup Live WebSocket Connection
  useEffect(() => {
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let isDisposed = false;

    function connect() {
      if (isDisposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/ws`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!isDisposed) {
          setIsWsConnected(true);
        }
      };

      ws.onmessage = (event) => {
        if (isDisposed) return;
        try {
          const data = JSON.parse(event.data);

          if (data.type === 'message_received') {
            const newMsg: Message = data.message;
            setMessages((prev) => [newMsg, ...prev]);

            if (settings.soundEnabled) {
              playNotificationChime();
            }

            if (settings.notificationsEnabled) {
              addToast({
                type: 'info',
                title: data.notification?.title || `New email received`,
                body: data.notification?.body || newMsg.subject,
                messageId: newMsg.message_id
              });
            }
          } else if (data.type === 'message_sent') {
            loadMessages();
          } else if (data.type === 'inbox_created' || data.type === 'inbox_deleted') {
            loadInboxes();
          } else if (data.type === 'account_added' || data.type === 'account_deleted') {
            loadAccountsAndSettings();
          } else if (data.type === 'message_star_toggled') {
            setStarredIds((prev) =>
              data.isStarred
                ? (prev.includes(data.messageId) ? prev : [...prev, data.messageId])
                : prev.filter((id) => id !== data.messageId)
            );
          } else if (data.type === 'message_read_toggled') {
            setReadIds((prev) =>
              data.isRead
                ? (prev.includes(data.messageId) ? prev : [...prev, data.messageId])
                : prev.filter((id) => id !== data.messageId)
            );
          }
        } catch {
          // ignore non-json
        }
      };

      ws.onclose = () => {
        if (!isDisposed) {
          setIsWsConnected(false);
          reconnectTimer = setTimeout(connect, 3000);
        }
      };

      ws.onerror = () => {
        try {
          ws.close();
        } catch {}
      };
    }

    connect();

    return () => {
      isDisposed = true;
      clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [settings.soundEnabled, settings.notificationsEnabled, loadMessages, loadInboxes, loadAccountsAndSettings]);

  const handleDeleteMessage = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const msg = messages.find((m) => m.message_id === id);
    if (!msg) return;

    try {
      await api.deleteMessage(msg.inbox_id, id, activeAccountId === 'all' ? undefined : activeAccountId);
      setMessages((prev) => prev.filter((m) => m.message_id !== id));
      if (selectedMessageId === id) {
        const remaining = messages.filter((m) => m.message_id !== id);
        setSelectedMessageId(remaining[0]?.message_id || null);
      }
      addToast({ type: 'success', title: 'Message moved to Trash' });
    } catch (err: any) {
      alert(`Error deleting message: ${err.message}`);
    }
  };

  // Mass Selection & Batch Operation Handlers
  const handleToggleSelect = (id: string) => {
    setSelectedMessageIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAllVisible = () => {
    setSelectedMessageIds(messages.map((m) => m.message_id));
  };

  const handleSelectAllAcrossAllInboxes = async () => {
    try {
      const data = await api.getUnifiedMessages({
        label: currentFolder === 'inbox' ? undefined : currentFolder,
        search: searchQuery || undefined
      });
      const allIds = (data.messages || []).map((m) => m.message_id);
      setSelectedMessageIds(allIds);
      addToast({
        type: 'info',
        title: `Selected all ${allIds.length} emails across all inboxes`
      });
    } catch {
      setSelectedMessageIds(messages.map((m) => m.message_id));
    }
  };

  const handleClearSelection = () => {
    setSelectedMessageIds([]);
  };

  const handleBatchDelete = async (permanent: boolean) => {
    const targetItems = messages
      .filter((m) => selectedMessageIds.includes(m.message_id))
      .map((m) => ({
        inboxId: m.inbox_id,
        messageId: m.message_id,
        accountId: m.accountId || activeAccountId
      }));

    if (targetItems.length === 0) return;

    if (permanent || currentFolder === 'trash') {
      const res = await api.batchDeleteMessages(targetItems);
      setMessages((prev) => prev.filter((m) => !selectedMessageIds.includes(m.message_id)));
      addToast({
        type: 'success',
        title: `Permanently deleted ${res.count || targetItems.length} emails`
      });
    } else {
      const res = await api.batchTrashMessages(targetItems);
      setMessages((prev) => prev.filter((m) => !selectedMessageIds.includes(m.message_id)));
      addToast({
        type: 'success',
        title: `Moved ${res.count || targetItems.length} emails to Trash`
      });
    }

    if (selectedMessageId && selectedMessageIds.includes(selectedMessageId)) {
      const remaining = messages.filter((m) => !selectedMessageIds.includes(m.message_id));
      setSelectedMessageId(remaining[0]?.message_id || null);
    }
    setSelectedMessageIds([]);
  };

  const handleBatchMarkRead = (isRead: boolean) => {
    setReadIds((prev) => {
      const set = new Set(prev);
      selectedMessageIds.forEach((id) => {
        if (isRead) set.add(id);
        else set.delete(id);
      });
      return Array.from(set);
    });
    addToast({
      type: 'info',
      title: `Marked ${selectedMessageIds.length} emails as ${isRead ? 'read' : 'unread'}`
    });
  };

  const handleEmptyTrash = async () => {
    try {
      const res = await api.emptyTrash();
      if (currentFolder === 'trash') {
        setMessages([]);
        setSelectedMessageId(null);
      } else {
        loadMessages();
      }
      setSelectedMessageIds([]);
      addToast({
        type: 'success',
        title: 'Trash Emptied',
        body: `Permanently purged ${res.count} messages across all accounts & inboxes.`
      });
    } catch (err: any) {
      alert(`Error emptying trash: ${err.message}`);
    }
  };

  const handleSendEmail = async (payload: any) => {
    await api.sendMessage(payload.inboxId, {
      ...payload,
      accountId: activeAccountId === 'all' ? undefined : activeAccountId
    });
    addToast({ type: 'success', title: 'Message sent successfully' });
    loadMessages();
  };

  const handleReplyEmail = async (payload: { text: string; html?: string }) => {
    if (!selectedMessage) return;
    await api.replyMessage(selectedMessage.inbox_id, selectedMessage.message_id, {
      ...payload,
      accountId: activeAccountId === 'all' ? undefined : activeAccountId
    });
    addToast({ type: 'success', title: 'Reply dispatched' });
    loadMessages();
  };

  const handleCreateInbox = async (payload: any) => {
    await api.createInbox(payload);
    addToast({ type: 'success', title: 'New inbox provisioned' });
    loadInboxes();
  };

  const handleAddAccount = async (payload: any) => {
    await api.createAccount(payload);
    addToast({ type: 'success', title: `Account "${payload.name}" connected!` });
    loadAccountsAndSettings();
  };

  const handleDeleteAccount = async (id: string) => {
    await api.deleteAccount(id);
    addToast({ type: 'info', title: 'Account removed' });
    loadAccountsAndSettings();
  };

  const handleSimulateEmail = async (payload?: { inboxId: string; from: string; subject: string; text: string }) => {
    try {
      const targetInboxId = payload?.inboxId || selectedInboxId || inboxes[0]?.inbox_id;
      await api.simulateInbound({
        inboxId: targetInboxId,
        from: payload?.from || 'Dr. Sophia Lang <sophia@neuro-agents.ai>',
        subject: payload?.subject || 'Autonomous Agent Fleet Inquiry & API Test',
        text: payload?.text || 'Hello! I am testing the AgentMail real-time WebSocket ingestion.\n\nAre your agent mailboxes ready for production throughput?'
      });
      addToast({ type: 'success', title: 'Simulated email dispatched into inbox' });
    } catch (err: any) {
      console.error(err);
      addToast({ type: 'error', title: 'Simulation failed', body: err.message });
    }
  };

  const handleToggleDemoMode = async () => {
    const updated = !isDemoMode;
    await api.updateSettings({ demoMode: updated });
    setIsDemoMode(updated);
    loadAccountsAndSettings();
    loadInboxes();
    loadMessages();
  };

  const handleUpdateSettings = async (updates: Partial<AppSettings>) => {
    const res = await api.updateSettings(updates);
    setSettings(res);
  };

  // Selected message resolution
  const selectedMessage = messages.find((m) => m.message_id === selectedMessageId) || null;
  const unreadCount = messages.filter((m) => m.labels?.includes('unread') && !readIds.includes(m.message_id)).length;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#090a0f] text-slate-100 antialiased font-sans">
      {/* Toast Notification Layer */}
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        onSelectMessage={(msgId) => {
          setCurrentView('messages');
          handleSelectMessage(msgId);
        }}
      />

      {/* Mobile drawer backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-30 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Primary Sidebar */}
      <Sidebar
        mobileOpen={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
        currentView={currentView}
        setCurrentView={handleNavigate(setCurrentView)}
        currentFolder={currentFolder}
        setCurrentFolder={handleNavigate(setCurrentFolder)}
        accounts={accounts}
        activeAccountId={activeAccountId}
        setActiveAccountId={(id) => {
          setActiveAccountId(id);
          setSelectedInboxId(null);
          setMobilePane('list');
          setIsSidebarOpen(false);
        }}
        inboxes={inboxes}
        selectedInboxId={selectedInboxId}
        setSelectedInboxId={handleNavigate(setSelectedInboxId)}
        onOpenCompose={() => { setIsSidebarOpen(false); setIsComposeOpen(true); }}
        onOpenCreateInbox={() => { setIsSidebarOpen(false); setIsCreateInboxOpen(true); }}
        onOpenAccountManager={() => { setIsSidebarOpen(false); setIsAccountManagerOpen(true); }}
        onOpenSettings={() => { setIsSidebarOpen(false); setIsSettingsOpen(true); }}
        isWsConnected={isWsConnected}
        isDemoMode={isDemoMode}
        onToggleDemoMode={handleToggleDemoMode}
        unreadCount={unreadCount}
      />

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header Bar */}
        <Header
          onOpenSidebar={() => setIsSidebarOpen(true)}
          title={
            currentView === 'messages'
              ? currentFolder
              : currentView === 'domains'
              ? 'Custom Domains'
              : currentView === 'webhooks'
              ? 'Webhooks'
              : currentView === 'lists'
              ? 'Routing Lists'
              : 'Analytics'
          }
          subtitle={
            selectedInboxId
              ? inboxes.find((i) => i.inbox_id === selectedInboxId)?.email
              : activeAccountId === 'all'
              ? 'Aggregated across all agent accounts'
              : accounts.find((a) => a.id === activeAccountId)?.name
          }
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onRefresh={loadMessages}
          isLoading={isLoading}
          onSimulateEmail={() => setIsSimulateModalOpen(true)}
          onOpenCompose={() => setIsComposeOpen(true)}
          soundEnabled={settings.soundEnabled}
          onToggleSound={() => handleUpdateSettings({ soundEnabled: !settings.soundEnabled })}
          isDemoMode={isDemoMode}
          isTrashFolder={currentFolder === 'trash'}
          onEmptyTrash={handleEmptyTrash}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        />

        {/* Dynamic Views */}
        <div className="flex-1 flex overflow-hidden">
          {currentView === 'messages' && (
            <>
              <MessageList
                mobileHidden={mobilePane === 'detail'}
                messages={messages}
                selectedMessageId={selectedMessageId}
                onSelectMessage={handleSelectMessage}
                onToggleStar={handleToggleStar}
                onDeleteMessage={handleDeleteMessage}
                starredIds={starredIds}
                readIds={readIds}
                isUnified={activeAccountId === 'all'}
                isLoading={isLoading}
                currentFolder={currentFolder}
                selectedIds={selectedMessageIds}
                onToggleSelect={handleToggleSelect}
                onSelectAllVisible={handleSelectAllVisible}
                onSelectAllAcrossAllInboxes={handleSelectAllAcrossAllInboxes}
                onClearSelection={handleClearSelection}
                onBatchDelete={handleBatchDelete}
                onBatchMarkRead={handleBatchMarkRead}
                onEmptyTrash={handleEmptyTrash}
              />
              <MessageDetail
                mobileHidden={mobilePane === 'list'}
                onBack={() => setMobilePane('list')}
                message={fullMessage || selectedMessage}
                thread={selectedThread}
                onReply={handleReplyEmail}
                onDelete={handleDeleteMessage}
                inboxEmail={inboxes.find((i) => i.inbox_id === (fullMessage || selectedMessage)?.inbox_id)?.email}
                isLoading={isLoadingMessageDetail}
              />
            </>
          )}

          {currentView === 'domains' && (
            <DomainsView
              domains={domains}
              onAddDomain={async (domain) => {
                await api.createDomain(domain, activeAccountId === 'all' ? undefined : activeAccountId);
                loadAuxData();
              }}
              onVerifyDomain={async (domainId) => {
                await api.verifyDomain(domainId, activeAccountId === 'all' ? undefined : activeAccountId);
                addToast({ type: 'success', title: 'Domain records verified!' });
                loadAuxData();
              }}
              isLoading={isLoading}
            />
          )}

          {currentView === 'webhooks' && (
            <WebhooksView
              webhooks={webhooks}
              onCreateWebhook={async (payload) => {
                await api.createWebhook({
                  ...payload,
                  accountId: activeAccountId === 'all' ? undefined : activeAccountId
                });
                addToast({ type: 'success', title: 'Webhook registered!' });
                loadAuxData();
              }}
              isLoading={isLoading}
            />
          )}

          {currentView === 'lists' && (
            <ListsView
              lists={lists}
              onCreateEntry={async (payload) => {
                await api.createListEntry({
                  ...payload,
                  accountId: activeAccountId === 'all' ? undefined : activeAccountId
                });
                addToast({ type: 'success', title: 'Access control rule saved' });
                loadAuxData();
              }}
              isLoading={isLoading}
            />
          )}

          {currentView === 'analytics' && (
            <AnalyticsView
              metrics={metrics}
              isLoading={isLoading}
            />
          )}
        </div>
      </div>

      {/* Global Command Palette (Ctrl+K / ⌘K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        accounts={accounts}
        inboxes={inboxes}
        onSelectAccount={(id) => {
          setActiveAccountId(id);
          setSelectedInboxId(null);
        }}
        onSelectInbox={(id) => {
          setSelectedInboxId(id);
        }}
        onSelectFolder={(folder) => {
          setCurrentFolder(folder);
        }}
        onSelectView={(view) => {
          setCurrentView(view);
        }}
        onOpenCompose={() => setIsComposeOpen(true)}
        onEmptyTrash={handleEmptyTrash}
        onToggleDemoMode={handleToggleDemoMode}
      />

      {/* Interactive Simulation Modal */}
      <SimulateEmailModal
        isOpen={isSimulateModalOpen}
        onClose={() => setIsSimulateModalOpen(false)}
        inboxes={inboxes}
        onSimulate={handleSimulateEmail}
      />

      {/* Composer Modal */}
      <ComposerModal
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        inboxes={inboxes}
        defaultInboxId={selectedInboxId || inboxes[0]?.inbox_id}
        onSend={handleSendEmail}
      />

      {/* Provision Inbox Modal */}
      <CreateInboxModal
        isOpen={isCreateInboxOpen}
        onClose={() => setIsCreateInboxOpen(false)}
        accounts={accounts}
        activeAccountId={activeAccountId}
        domains={domains}
        onCreate={handleCreateInbox}
      />

      {/* Fleet & API Key Account Manager Modal */}
      <AccountManagerModal
        isOpen={isAccountManagerOpen}
        onClose={() => setIsAccountManagerOpen(false)}
        accounts={accounts}
        activeAccountId={activeAccountId}
        onSelectAccount={(id) => {
          setActiveAccountId(id);
          setSelectedInboxId(null);
        }}
        onAddAccount={handleAddAccount}
        onDeleteAccount={handleDeleteAccount}
        isDemoMode={isDemoMode}
        onToggleDemoMode={handleToggleDemoMode}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
      />
    </div>
  );
}

export default App;
