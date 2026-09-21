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
} from '../types';

const BASE_URL = '/api';

async function fetchJson<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = data.message || `Request failed with status ${res.status}`;
    const error: any = new Error(message);
    error.status = res.status;
    error.fix = data.fix;
    error.data = data;
    throw error;
  }

  return data as T;
}

export const api = {
  // Accounts & Settings
  getAccounts: () => fetchJson<{ accounts: Account[]; settings: AppSettings; isDemoMode: boolean }>('/accounts'),
  verifyKey: (apiKey: string) => fetchJson<any>('/accounts/verify-key', {
    method: 'POST',
    body: JSON.stringify({ apiKey }),
  }),
  createAccount: (data: { name: string; apiKey: string; color?: string; role?: string }) =>
    fetchJson<Account>('/accounts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateAccount: (id: string, updates: Partial<Account>) =>
    fetchJson<Account>(`/accounts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),
  deleteAccount: (id: string) =>
    fetchJson<{ success: boolean }>(`/accounts/${id}`, { method: 'DELETE' }),

  getSettings: () => fetchJson<AppSettings>('/settings'),
  updateSettings: (updates: Partial<AppSettings>) =>
    fetchJson<AppSettings>('/settings', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  // Inboxes
  getInboxes: (accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<{ count: number; inboxes: Inbox[] }>(`/inboxes${q}`);
  },
  createInbox: (data: {
    accountId?: string;
    username?: string;
    domain?: string;
    display_name?: string;
    client_id?: string;
    metadata?: Record<string, any>;
  }) => fetchJson<Inbox>('/inboxes', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  deleteInbox: (inboxId: string, accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<{ success: boolean }>(`/inboxes/${encodeURIComponent(inboxId)}${q}`, { method: 'DELETE' });
  },

  // Messages
  getMessages: (inboxId: string, params?: { accountId?: string; labels?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.accountId) qs.append('accountId', params.accountId);
    if (params?.labels) qs.append('labels', params.labels);
    if (params?.search) qs.append('search', params.search);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson<{ count: number; messages: Message[] }>(`/inboxes/${encodeURIComponent(inboxId)}/messages${q}`);
  },
  getUnifiedMessages: (params?: { label?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.label) qs.append('label', params.label);
    if (params?.search) qs.append('search', params.search);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson<{ count: number; messages: Message[] }>(`/messages/unified${q}`);
  },
  getMessage: (inboxId: string, messageId: string, accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<Message>(`/inboxes/${encodeURIComponent(inboxId)}/messages/${encodeURIComponent(messageId)}${q}`);
  },
  sendMessage: (inboxId: string, payload: {
    accountId?: string;
    to: string | string[];
    cc?: string | string[];
    bcc?: string | string[];
    subject?: string;
    text?: string;
    html?: string;
    attachments?: any[];
    track_opens?: boolean;
    headers?: Record<string, string>;
  }) => fetchJson<{ message_id: string; thread_id: string }>(`/inboxes/${encodeURIComponent(inboxId)}/messages/send`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  replyMessage: (inboxId: string, messageId: string, payload: {
    accountId?: string;
    text?: string;
    html?: string;
    attachments?: any[];
  }) => fetchJson<{ message_id: string; thread_id: string }>(`/inboxes/${encodeURIComponent(inboxId)}/messages/${encodeURIComponent(messageId)}/reply`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  deleteMessage: (inboxId: string, messageId: string, accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<{ success: boolean }>(`/inboxes/${encodeURIComponent(inboxId)}/messages/${encodeURIComponent(messageId)}${q}`, {
      method: 'DELETE',
    });
  },
  batchDeleteMessages: (items: { inboxId: string; messageId: string; accountId?: string }[]) =>
    fetchJson<{ success: boolean; count: number; deletedIds: string[] }>('/messages/batch-delete', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
  batchTrashMessages: (items: { inboxId: string; messageId: string; accountId?: string }[]) =>
    fetchJson<{ success: boolean; count: number; trashedIds: string[] }>('/messages/batch-trash', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
  emptyTrash: () =>
    fetchJson<{ success: boolean; count: number }>('/messages/empty-trash', {
      method: 'POST',
    }),
  getMessageState: () =>
    fetchJson<{ starredIds: string[]; readIds: string[] }>('/messages/state'),
  toggleStar: (messageId: string) =>
    fetchJson<{ messageId: string; isStarred: boolean; starredIds: string[] }>(`/messages/${encodeURIComponent(messageId)}/star`, {
      method: 'POST',
    }),
  markRead: (messageId: string, isRead = true) =>
    fetchJson<{ messageId: string; isRead: boolean; readIds: string[] }>(`/messages/${encodeURIComponent(messageId)}/read`, {
      method: 'POST',
      body: JSON.stringify({ isRead }),
    }),

  // Threads
  getThreads: (inboxId: string, accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<{ count: number; threads: Thread[] }>(`/inboxes/${encodeURIComponent(inboxId)}/threads${q}`);
  },
  getThread: (inboxId: string, threadId: string, accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<{ thread_id: string; inbox_id: string; messages: Message[] }>(`/inboxes/${encodeURIComponent(inboxId)}/threads/${encodeURIComponent(threadId)}${q}`);
  },

  // Domains
  getDomains: (accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<{ count: number; domains: Domain[] }>(`/domains${q}`);
  },
  createDomain: (domain: string, accountId?: string) =>
    fetchJson<Domain>('/domains', {
      method: 'POST',
      body: JSON.stringify({ domain, accountId }),
    }),
  verifyDomain: (domainId: string, accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<Domain>(`/domains/${encodeURIComponent(domainId)}/verify${q}`, {
      method: 'POST',
    });
  },

  // Webhooks
  getWebhooks: (accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<{ count: number; webhooks: Webhook[] }>(`/webhooks${q}`);
  },
  createWebhook: (data: { url: string; event_types: string[]; accountId?: string }) =>
    fetchJson<Webhook>('/webhooks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Lists
  getLists: (accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<{ count: number; lists: ListEntry[] }>(`/lists${q}`);
  },
  createListEntry: (data: { type: 'allowlist' | 'blocklist'; pattern: string; notes?: string; accountId?: string }) =>
    fetchJson<ListEntry>('/lists', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Metrics
  getMetrics: (accountId?: string) => {
    const q = accountId ? `?accountId=${encodeURIComponent(accountId)}` : '';
    return fetchJson<MetricsData>(`/metrics${q}`);
  },

  // Agent Quick Sign-Up & OTP Verification
  agentSignUp: (human_email: string, username: string) =>
    fetchJson<any>('/agent/sign-up', {
      method: 'POST',
      body: JSON.stringify({ human_email, username }),
    }),
  agentVerify: (api_key: string, otp_code: string) =>
    fetchJson<any>('/agent/verify', {
      method: 'POST',
      body: JSON.stringify({ api_key, otp_code }),
    }),

  // Simulation
  simulateInbound: (params?: { inboxId?: string; from?: string; subject?: string; text?: string }) =>
    fetchJson<Message>('/demo/simulate-inbound', {
      method: 'POST',
      body: JSON.stringify(params || {}),
    }),
};
