import express from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { WebSocketServer, WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { storage } from './storage.js';
import { AgentMailClient } from './agentmail.js';
import {
  demoAccounts,
  demoInboxes,
  demoMessages,
  demoDomains,
  demoWebhooks,
  demoLists,
  demoMetrics
} from './demoData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, '../frontend/dist');

export const app = express();
export const server = http.createServer(app);
export const wss = new WebSocketServer({ server, path: '/ws' });

// Allowed CORS origins for local development and production
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim())
  : [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3001'
    ];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, same-origin)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      return callback(null, true);
    }
    return callback(new Error('Cross-Origin Request Blocked by Security Policy'));
  },
  credentials: true
}));

// Basic Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

app.use(express.json({ limit: '15mb' }));

// Utility: HTML Escaping to prevent injection into email bodies
export function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// In-memory demo state mutable copies
let liveDemoInboxes = [...demoInboxes];
let liveDemoMessages = [...demoMessages];
let liveDemoDomains = [...demoDomains];
let liveDemoWebhooks = [...demoWebhooks];
let liveDemoLists = [...demoLists];

// Connected WebSocket clients with heartbeat tracking
export const clients = new Set();

wss.on('connection', (ws) => {
  ws.isAlive = true;
  clients.add(ws);

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('error', (err) => {
    console.warn('WebSocket client error:', err.message);
    clients.delete(ws);
  });

  ws.on('close', () => {
    clients.delete(ws);
  });

  try {
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'AgentMail Manager WebSocket Connected',
      timestamp: new Date().toISOString()
    }));
  } catch (err) {
    clients.delete(ws);
  }
});

// Periodic heartbeat to clean up dead connections
const heartbeatInterval = setInterval(() => {
  for (const ws of clients) {
    if (ws.isAlive === false) {
      clients.delete(ws);
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch {
      clients.delete(ws);
      ws.terminate();
    }
  }
}, 30000);

heartbeatInterval.unref();

export function broadcast(event) {
  const msg = JSON.stringify(event);
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      try {
        client.send(msg);
      } catch (err) {
        clients.delete(client);
      }
    }
  }
}

// Helper: resolve client for account with robust error handling
export function getClientForAccount(accountId) {
  const settings = storage.getSettings();
  if (settings.demoMode || accountId?.startsWith('demo-')) {
    return null; // Signals demo mode handling
  }
  const realAccounts = storage.getAccounts();
  if (!realAccounts || realAccounts.length === 0) {
    const error = new Error('No AgentMail accounts configured. Please add an API key or enable Demo Mode.');
    error.status = 400;
    throw error;
  }
  if (!accountId || accountId === 'all') {
    return new AgentMailClient(realAccounts[0].apiKey);
  }
  const account = storage.getAccount(accountId);
  if (!account || !account.apiKey) {
    const error = new Error(`Account not found or missing API key: ${accountId}`);
    error.status = 404;
    throw error;
  }
  return new AgentMailClient(account.apiKey);
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  const settings = storage.getSettings();
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    accountsCount: storage.getAccounts().length,
    activeWsClients: clients.size,
    demoMode: Boolean(settings.demoMode)
  });
});

// ==========================================
// 1. ACCOUNTS & SETTINGS ENDPOINTS
// ==========================================

// Stored API keys are secrets. They stay in server-side storage and are
// only ever used to build an AgentMailClient — responses and WebSocket
// broadcasts carry a masked form (first 8 + last 4) and never the raw key.
export function maskApiKey(apiKey) {
  if (!apiKey || typeof apiKey !== 'string') return null;
  if (apiKey.length <= 12) return '••••••••';
  return `${apiKey.substring(0, 8)}••••••••••••••••${apiKey.slice(-4)}`;
}

export function publicAccount(account) {
  if (!account) return account;
  const { apiKey, ...rest } = account;
  return { ...rest, apiKeyMasked: maskApiKey(apiKey) };
}

// Get all accounts (combines demo accounts if demoMode is enabled)
app.get('/api/accounts', (req, res) => {
  try {
    const settings = storage.getSettings();
    const realAccounts = storage.getAccounts();

    if (settings.demoMode) {
      return res.json({
        accounts: [...demoAccounts, ...realAccounts].map(publicAccount),
        settings,
        isDemoMode: true
      });
    }

    res.json({
      accounts: realAccounts.map(publicAccount),
      settings,
      isDemoMode: false
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Verify API key without saving
app.post('/api/accounts/verify-key', async (req, res) => {
  const { apiKey } = req.body || {};
  if (!apiKey || typeof apiKey !== 'string') {
    return res.status(400).json({ message: 'A valid string apiKey is required' });
  }

  // Demo keys check
  if (apiKey.startsWith('am_live_demo_')) {
    return res.json({
      scope_type: 'organization',
      scope_id: 'org_demo_test',
      organization_id: 'org_demo_test',
      status: 'valid'
    });
  }

  try {
    const client = new AgentMailClient(apiKey.trim());
    const me = await client.getMe();
    res.json({ ...me, status: 'valid' });
  } catch (err) {
    res.status(err.status || 400).json({
      message: err.message || 'Failed to verify API key with AgentMail',
      fix: err.fix || 'Ensure your API key starts with am_ and has not expired.'
    });
  }
});

// Add a new account
app.post('/api/accounts', async (req, res) => {
  const { name, apiKey, color, role } = req.body || {};
  if (!name || typeof name !== 'string' || !apiKey || typeof apiKey !== 'string') {
    return res.status(400).json({ message: 'Valid Name and API key strings are required' });
  }

  const cleanName = name.trim();
  const cleanKey = apiKey.trim();

  try {
    let authInfo = { scope_type: 'organization', organization_id: `org_${cleanKey.substring(0, 10)}` };
    if (!cleanKey.startsWith('am_live_demo_')) {
      const client = new AgentMailClient(cleanKey);
      authInfo = await client.getMe();
    }

    const newAccount = {
      id: uuidv4(),
      name: cleanName,
      apiKey: cleanKey,
      organizationId: authInfo.organization_id || `org_${cleanKey.substring(0, 10)}`,
      scopeType: authInfo.scope_type || 'organization',
      scopeId: authInfo.scope_id || null,
      podId: authInfo.pod_id || null,
      inboxId: authInfo.inbox_id || null,
      color: typeof color === 'string' && color.startsWith('#') ? color : '#10b981',
      avatar: '🤖',
      role: typeof role === 'string' && role.trim() ? role.trim() : 'AI Agent Account',
      createdAt: new Date().toISOString(),
      lastVerifiedAt: new Date().toISOString(),
      status: 'active'
    };

    storage.addAccount(newAccount);
    broadcast({ type: 'account_added', account: publicAccount(newAccount) });
    res.status(201).json(publicAccount(newAccount));
  } catch (err) {
    res.status(err.status || 400).json({
      message: err.message || 'Could not validate account with AgentMail',
      fix: err.fix
    });
  }
});

// Update an account
app.patch('/api/accounts/:id', (req, res) => {
  const { name, color, role, avatar } = req.body || {};
  const updates = {};
  if (name !== undefined) updates.name = String(name).trim();
  if (color !== undefined) updates.color = String(color);
  if (role !== undefined) updates.role = String(role).trim();
  if (avatar !== undefined) updates.avatar = String(avatar);

  const updated = storage.updateAccount(req.params.id, updates);
  if (!updated) {
    return res.status(404).json({ message: 'Account not found' });
  }
  broadcast({ type: 'account_updated', account: publicAccount(updated) });
  res.json(publicAccount(updated));
});

// Delete an account
app.delete('/api/accounts/:id', (req, res) => {
  storage.deleteAccount(req.params.id);
  broadcast({ type: 'account_deleted', id: req.params.id });
  res.json({ success: true });
});

// Settings
app.get('/api/settings', (req, res) => {
  res.json(storage.getSettings());
});

app.patch('/api/settings', (req, res) => {
  const allowedKeys = [
    'theme',
    'pollIntervalSeconds',
    'notificationsEnabled',
    'soundEnabled',
    'autoOpenTracking',
    'demoMode',
    'activeAccountId'
  ];
  const safeUpdates = {};
  for (const key of allowedKeys) {
    if (req.body && req.body[key] !== undefined) {
      safeUpdates[key] = req.body[key];
    }
  }

  const updated = storage.updateSettings(safeUpdates);
  broadcast({ type: 'settings_updated', settings: updated });
  res.json(updated);
});

// ==========================================
// 2. INBOXES ENDPOINTS
// ==========================================

app.get('/api/inboxes', async (req, res) => {
  const accountId = req.query.accountId;
  const settings = storage.getSettings();
  const effectiveAccountId = accountId || settings.activeAccountId || 'all';

  // Unified Inboxes across all accounts
  if (effectiveAccountId === 'all') {
    if (settings.demoMode) {
      return res.json({ count: liveDemoInboxes.length, inboxes: liveDemoInboxes });
    }
    const realAccounts = storage.getAccounts();
    // Parallel fetching across all accounts for low latency
    const results = await Promise.allSettled(
      realAccounts.map(async (acc) => {
        const client = new AgentMailClient(acc.apiKey);
        const data = await client.listInboxes();
        return (data.inboxes || []).map((inb) => ({
          ...inb,
          accountId: acc.id,
          accountName: acc.name,
          accountColor: acc.color
        }));
      })
    );

    const allInboxes = [];
    for (const r of results) {
      if (r.status === 'fulfilled') {
        allInboxes.push(...r.value);
      }
    }
    return res.json({ count: allInboxes.length, inboxes: allInboxes });
  }

  // Single Account
  const targetAccountId = effectiveAccountId;
  if (settings.demoMode || targetAccountId?.startsWith('demo-')) {
    const filtered = liveDemoInboxes.filter(i => i.accountId === targetAccountId);
    return res.json({ count: filtered.length, inboxes: filtered });
  }

  try {
    const client = getClientForAccount(targetAccountId);
    const data = await client.listInboxes(req.query);
    res.json(data);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

app.post('/api/inboxes', async (req, res) => {
  const { accountId, username, domain, display_name, client_id, metadata } = req.body || {};
  const settings = storage.getSettings();
  const targetAccountId = accountId || settings.activeAccountId;

  // Basic sanitization
  const safeUsername = username ? String(username).toLowerCase().replace(/[^a-z0-9._-]/g, '') : undefined;
  const safeDomain = domain ? String(domain).trim() : undefined;

  if (settings.demoMode || targetAccountId?.startsWith('demo-')) {
    const chosenDomain = safeDomain || 'novacloud.agentmail.to';
    const chosenUser = safeUsername || `agent_${Math.random().toString(36).substring(2, 7)}`;
    const email = `${chosenUser}@${chosenDomain}`;
    const newInbox = {
      accountId: targetAccountId,
      inbox_id: `inbox_${uuidv4().substring(0, 8)}`,
      email,
      display_name: display_name ? String(display_name).trim() : `${chosenUser} <${email}>`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      client_id: client_id || `cli-${Date.now()}`,
      metadata: metadata || {}
    };
    liveDemoInboxes.unshift(newInbox);
    broadcast({ type: 'inbox_created', inbox: newInbox });
    return res.status(201).json(newInbox);
  }

  try {
    const client = getClientForAccount(targetAccountId);
    const created = await client.createInbox({
      username: safeUsername,
      domain: safeDomain,
      display_name,
      client_id,
      metadata
    });
    broadcast({ type: 'inbox_created', inbox: created });
    res.status(201).json(created);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message, fix: err.fix });
  }
});

app.delete('/api/inboxes/:inboxId', async (req, res) => {
  const { inboxId } = req.params;
  const accountId = req.query.accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    liveDemoInboxes = liveDemoInboxes.filter(i => i.inbox_id !== inboxId);
    broadcast({ type: 'inbox_deleted', inboxId });
    return res.json({ success: true });
  }

  try {
    const client = getClientForAccount(accountId);
    await client.deleteInbox(inboxId);
    broadcast({ type: 'inbox_deleted', inboxId });
    res.json({ success: true });
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// ==========================================
// 3. MESSAGES & THREADS ENDPOINTS
// ==========================================

app.get('/api/inboxes/:inboxId/messages', async (req, res) => {
  const { inboxId } = req.params;
  const accountId = req.query.accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    let list = liveDemoMessages.filter(m => m.inbox_id === inboxId);
    if (req.query.labels) {
      const label = req.query.labels;
      list = list.filter(m => m.labels && m.labels.includes(label));
    }
    if (req.query.search) {
      const q = String(req.query.search).toLowerCase();
      list = list.filter(m =>
        m.subject?.toLowerCase().includes(q) ||
        m.from?.toLowerCase().includes(q) ||
        m.preview?.toLowerCase().includes(q)
      );
    }
    return res.json({ count: list.length, messages: list });
  }

  try {
    const client = getClientForAccount(accountId);
    const data = await client.listMessages(inboxId, req.query);
    res.json(data);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

// Unified messages across all inboxes / accounts with concurrent fetching
app.get('/api/messages/unified', async (req, res) => {
  const settings = storage.getSettings();
  if (settings.demoMode) {
    let list = [...liveDemoMessages];
    if (req.query.label) {
      list = list.filter(m => m.labels?.includes(req.query.label));
    }
    if (req.query.search) {
      const q = String(req.query.search).toLowerCase();
      list = list.filter(m =>
        m.subject?.toLowerCase().includes(q) ||
        m.from?.toLowerCase().includes(q) ||
        m.preview?.toLowerCase().includes(q)
      );
    }
    return res.json({ count: list.length, messages: list });
  }

  const realAccounts = storage.getAccounts();
  const queryParams = { limit: 50 };
  if (req.query.label === 'trash') {
    queryParams.include_trash = true;
    queryParams.labels = ['trash'];
  } else if (req.query.label) {
    queryParams.labels = [req.query.label];
  }
  if (req.query.search) {
    queryParams.subject = String(req.query.search);
  }

  // Concurrent fetching across accounts
  const accountResults = await Promise.allSettled(
    realAccounts.map(async (acc) => {
      try {
        const client = new AgentMailClient(acc.apiKey);
        const inboxesData = await client.listInboxes({ limit: 15 });
        const inboxes = inboxesData.inboxes || [];

        // Concurrently fetch messages for inboxes of this account
        const inboxResults = await Promise.allSettled(
          inboxes.map(async (inb) => {
            const msgData = await client.listMessages(inb.inbox_id, queryParams);
            return (msgData.messages || []).map((m) => ({
              ...m,
              accountId: acc.id,
              accountName: acc.name,
              accountColor: acc.color,
              inboxEmail: inb.email
            }));
          })
        );

        const accountMsgs = [];
        for (const ir of inboxResults) {
          if (ir.status === 'fulfilled') {
            accountMsgs.push(...ir.value);
          }
        }
        return accountMsgs;
      } catch (err) {
        return [];
      }
    })
  );

  const allMessages = [];
  for (const ar of accountResults) {
    if (ar.status === 'fulfilled') {
      allMessages.push(...ar.value);
    }
  }

  allMessages.sort((a, b) => new Date(b.timestamp || b.created_at).getTime() - new Date(a.timestamp || a.created_at).getTime());
  res.json({ count: allMessages.length, messages: allMessages });
});

app.get('/api/inboxes/:inboxId/messages/:messageId', async (req, res) => {
  const { inboxId, messageId } = req.params;
  const accountId = req.query.accountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    const msg = liveDemoMessages.find(m => m.message_id === messageId);
    if (!msg) return res.status(404).json({ message: 'Message not found' });
    return res.json(msg);
  }

  const realAccounts = storage.getAccounts();
  if (accountId && accountId !== 'all') {
    try {
      const client = getClientForAccount(accountId);
      if (client) {
        const data = await client.getMessage(inboxId, messageId);
        return res.json(data);
      }
    } catch (err) {
      console.warn(`Failed fetching message on designated account ${accountId}:`, err.message);
    }
  }

  // Fallback search across accounts
  for (const acc of realAccounts) {
    try {
      const client = new AgentMailClient(acc.apiKey);
      const data = await client.getMessage(inboxId, messageId);
      if (data && (data.message_id || data.html || data.text || data.subject)) {
        return res.json({ ...data, accountId: acc.id });
      }
    } catch {
      // try next
    }
  }

  res.status(404).json({ message: 'Message not found across accounts' });
});

// Send message
app.post('/api/inboxes/:inboxId/messages/send', async (req, res) => {
  const { inboxId } = req.params;
  const { accountId, to, cc, bcc, subject, text, html, attachments, track_opens, headers } = req.body || {};
  const settings = storage.getSettings();
  const targetAccountId = accountId || settings.activeAccountId;

  // Safe HTML generation avoiding injection
  const safeText = text || '';
  const safeHtml = html || (safeText ? `<p>${escapeHtml(safeText).replace(/\n/g, '<br/>')}</p>` : '');

  if (settings.demoMode || targetAccountId?.startsWith('demo-')) {
    const inbox = liveDemoInboxes.find(i => i.inbox_id === inboxId);
    const fromEmail = inbox ? inbox.display_name || inbox.email : 'agent@agentmail.to';
    const msgId = `msg_${uuidv4().substring(0, 8)}`;
    const threadId = `th_${uuidv4().substring(0, 8)}`;

    const newMsg = {
      accountId: targetAccountId,
      inbox_id: inboxId,
      message_id: msgId,
      thread_id: threadId,
      from: fromEmail,
      to: Array.isArray(to) ? to : [to].filter(Boolean),
      cc: cc ? (Array.isArray(cc) ? cc : [cc]) : [],
      bcc: bcc ? (Array.isArray(bcc) ? bcc : [bcc]) : [],
      subject: subject || '(No Subject)',
      text: safeText,
      html: safeHtml,
      timestamp: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      labels: ['sent'],
      size: safeText.length + 1200,
      preview: (safeText || subject || '').substring(0, 100),
      attachments: attachments || []
    };

    liveDemoMessages.unshift(newMsg);
    broadcast({ type: 'message_sent', message: newMsg });

    return res.status(200).json({ message_id: msgId, thread_id: threadId });
  }

  try {
    const client = getClientForAccount(targetAccountId);
    const result = await client.sendMessage(inboxId, {
      to, cc, bcc, subject, text: safeText, html: safeHtml, attachments, track_opens, headers
    });
    broadcast({ type: 'message_sent', result });
    res.json(result);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message, fix: err.fix });
  }
});

// Reply message
app.post('/api/inboxes/:inboxId/messages/:messageId/reply', async (req, res) => {
  const { inboxId, messageId } = req.params;
  const { accountId, text, html, attachments } = req.body || {};
  const settings = storage.getSettings();
  const targetAccountId = accountId || settings.activeAccountId;

  const safeText = text || '';
  const safeHtml = html || `<p>${escapeHtml(safeText).replace(/\n/g, '<br/>')}</p>`;

  if (settings.demoMode || targetAccountId?.startsWith('demo-')) {
    const original = liveDemoMessages.find(m => m.message_id === messageId);
    const replyMsgId = `msg_reply_${uuidv4().substring(0, 8)}`;

    const replyMsg = {
      accountId: targetAccountId,
      inbox_id: inboxId,
      message_id: replyMsgId,
      thread_id: original ? original.thread_id : `th_${uuidv4().substring(0, 8)}`,
      from: 'agent@agentmail.to',
      to: original ? [original.from] : ['customer@example.com'],
      subject: original ? `Re: ${original.subject.replace(/^Re:\s*/i, '')}` : 'Re: Update',
      text: safeText,
      html: safeHtml,
      timestamp: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      labels: ['sent'],
      size: safeText.length + 1100,
      preview: safeText.substring(0, 100) || 'Reply sent',
      attachments: attachments || []
    };

    liveDemoMessages.unshift(replyMsg);
    broadcast({ type: 'message_sent', message: replyMsg });
    return res.json({ message_id: replyMsgId, thread_id: replyMsg.thread_id });
  }

  try {
    const client = getClientForAccount(targetAccountId);
    const result = await client.replyMessage(inboxId, messageId, { text: safeText, html: safeHtml, attachments });
    broadcast({ type: 'message_sent', result });
    res.json(result);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// Delete message
app.delete('/api/inboxes/:inboxId/messages/:messageId', async (req, res) => {
  const { inboxId, messageId } = req.params;
  const accountId = req.query.accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    liveDemoMessages = liveDemoMessages.filter(m => m.message_id !== messageId);
    broadcast({ type: 'message_deleted', messageId });
    return res.json({ success: true });
  }

  try {
    const client = getClientForAccount(accountId);
    await client.deleteMessage(inboxId, messageId);
    broadcast({ type: 'message_deleted', messageId });
    res.json({ success: true });
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// Mass Delete Messages across any inboxes
app.post('/api/messages/batch-delete', async (req, res) => {
  const { items } = req.body || {};
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'A non-empty items array is required' });
  }

  const settings = storage.getSettings();
  const isDemo = settings.demoMode;
  let successCount = 0;
  const deletedIds = [];

  for (const item of items) {
    const { inboxId, messageId, accountId } = item || {};
    if (!messageId || !inboxId) continue;

    if (isDemo || accountId?.startsWith('demo-')) {
      liveDemoMessages = liveDemoMessages.filter(m => m.message_id !== messageId);
      deletedIds.push(messageId);
      successCount++;
    } else {
      try {
        const client = getClientForAccount(accountId);
        await client.deleteMessage(inboxId, messageId);
        deletedIds.push(messageId);
        successCount++;
      } catch (err) {
        console.warn(`Failed deleting message ${messageId}:`, err.message);
      }
    }
  }

  broadcast({ type: 'batch_messages_deleted', messageIds: deletedIds });
  res.json({ success: true, count: successCount, deletedIds });
});

// Mass Move to Trash
app.post('/api/messages/batch-trash', async (req, res) => {
  const { items } = req.body || {};
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'A non-empty items array is required' });
  }

  const settings = storage.getSettings();
  const isDemo = settings.demoMode;
  const trashedIds = [];

  for (const item of items) {
    const { inboxId, messageId, accountId } = item || {};
    if (!messageId || !inboxId) continue;

    if (isDemo || accountId?.startsWith('demo-')) {
      const msg = liveDemoMessages.find(m => m.message_id === messageId);
      if (msg) {
        msg.labels = msg.labels ? [...msg.labels.filter(l => l !== 'inbox'), 'trash'] : ['trash'];
        trashedIds.push(messageId);
      }
    } else {
      try {
        const client = getClientForAccount(accountId);
        await client.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/messages/batch-update`, {
          method: 'POST',
          body: {
            message_ids: [messageId],
            add_labels: ['trash'],
            remove_labels: ['inbox']
          }
        });
        trashedIds.push(messageId);
      } catch (err) {
        console.warn(`Failed moving to trash ${messageId}:`, err.message);
      }
    }
  }

  broadcast({ type: 'batch_messages_trashed', messageIds: trashedIds });
  res.json({ success: true, count: trashedIds.length, trashedIds });
});

// Empty Trash across all inboxes and accounts
app.post('/api/messages/empty-trash', async (req, res) => {
  const settings = storage.getSettings();
  let purgedCount = 0;

  if (settings.demoMode) {
    const before = liveDemoMessages.length;
    liveDemoMessages = liveDemoMessages.filter(m => !m.labels?.includes('trash'));
    purgedCount = before - liveDemoMessages.length;
    broadcast({ type: 'trash_emptied', count: purgedCount });
    return res.json({ success: true, count: purgedCount });
  }

  // Real accounts: iterate all accounts & inboxes in parallel batches
  const realAccounts = storage.getAccounts();
  for (const acc of realAccounts) {
    try {
      const client = new AgentMailClient(acc.apiKey);
      const inboxesData = await client.listInboxes({ limit: 50 });
      for (const inb of inboxesData.inboxes || []) {
        try {
          const trashData = await client.listMessages(inb.inbox_id, {
            include_trash: true,
            labels: ['trash'],
            limit: 100
          });
          for (const msg of trashData.messages || []) {
            try {
              await client.deleteMessage(inb.inbox_id, msg.message_id);
              purgedCount++;
            } catch {
              // ignore individual delete failure
            }
          }
        } catch {
          // ignore inbox listing error
        }
      }
    } catch {
      // ignore account error
    }
  }

  broadcast({ type: 'trash_emptied', count: purgedCount });
  res.json({ success: true, count: purgedCount });
});

// Persistent Star & Read Message State Endpoints
app.get('/api/messages/state', (req, res) => {
  const starredIds = storage.getStarredMessageIds();
  const readIds = storage.getReadMessageIds();
  res.json({
    starredIds,
    readIds,
    starredMessageIds: starredIds,
    readMessageIds: readIds
  });
});

app.post('/api/messages/:messageId/star', (req, res) => {
  const { messageId } = req.params;
  const isStarred = storage.toggleStar(messageId);
  broadcast({ type: 'message_star_toggled', messageId, isStarred });
  res.json({
    success: true,
    messageId,
    isStarred,
    starredIds: storage.getStarredMessageIds(),
    starredMessageIds: storage.getStarredMessageIds()
  });
});

app.post('/api/messages/:messageId/read', (req, res) => {
  const { messageId } = req.params;
  const { isRead = true } = req.body || {};
  storage.markRead(messageId, Boolean(isRead));
  broadcast({ type: 'message_read_toggled', messageId, isRead: Boolean(isRead) });
  res.json({
    success: true,
    messageId,
    isRead: Boolean(isRead),
    readIds: storage.getReadMessageIds(),
    readMessageIds: storage.getReadMessageIds()
  });
});

// Threads
app.get('/api/inboxes/:inboxId/threads', async (req, res) => {
  const { inboxId } = req.params;
  const accountId = req.query.accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    const messages = liveDemoMessages.filter(m => m.inbox_id === inboxId);
    const threadMap = {};
    for (const m of messages) {
      if (!threadMap[m.thread_id]) {
        threadMap[m.thread_id] = {
          thread_id: m.thread_id,
          inbox_id: inboxId,
          subject: m.subject,
          snippet: m.preview,
          message_count: 0,
          latest_timestamp: m.timestamp,
          messages: []
        };
      }
      threadMap[m.thread_id].message_count++;
      threadMap[m.thread_id].messages.push(m);
      if (new Date(m.timestamp) > new Date(threadMap[m.thread_id].latest_timestamp)) {
        threadMap[m.thread_id].latest_timestamp = m.timestamp;
      }
    }
    const threads = Object.values(threadMap);
    return res.json({ count: threads.length, threads });
  }

  try {
    const client = getClientForAccount(accountId);
    const data = await client.listThreads(inboxId, req.query);
    res.json(data);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

app.get('/api/inboxes/:inboxId/threads/:threadId', async (req, res) => {
  const { inboxId, threadId } = req.params;
  const accountId = req.query.accountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    const messages = liveDemoMessages.filter(m => m.thread_id === threadId);
    messages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    return res.json({ thread_id: threadId, inbox_id: inboxId, messages });
  }

  const realAccounts = storage.getAccounts();
  if (accountId && accountId !== 'all') {
    try {
      const client = getClientForAccount(accountId);
      if (client) {
        const data = await client.getThread(inboxId, threadId);
        return res.json(data);
      }
    } catch (err) {
      console.warn(`Failed fetching thread on designated account ${accountId}:`, err.message);
    }
  }

  for (const acc of realAccounts) {
    try {
      const client = new AgentMailClient(acc.apiKey);
      const data = await client.getThread(inboxId, threadId);
      if (data && (data.messages || data.thread_id)) {
        return res.json(data);
      }
    } catch {
      // try next
    }
  }

  res.status(404).json({ message: 'Thread not found across accounts' });
});

// ==========================================
// 4. DOMAINS, WEBHOOKS, LISTS, METRICS
// ==========================================

// Domains
app.get('/api/domains', async (req, res) => {
  const accountId = req.query.accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    return res.json({ count: liveDemoDomains.length, domains: liveDemoDomains });
  }

  try {
    const client = getClientForAccount(accountId);
    const data = await client.listDomains();
    res.json(data);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

app.post('/api/domains', async (req, res) => {
  const { domain, accountId } = req.body || {};
  if (!domain || typeof domain !== 'string' || !/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(domain.trim())) {
    return res.status(400).json({ message: 'A valid domain name format is required (e.g. agents.example.com)' });
  }

  const cleanDomain = domain.trim().toLowerCase();
  const targetAccountId = accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || targetAccountId?.startsWith('demo-')) {
    const newDom = {
      domain_id: `dom_${uuidv4().substring(0, 8)}`,
      domain: cleanDomain,
      status: 'pending_verification',
      created_at: new Date().toISOString(),
      spf_status: 'valid',
      dkim_status: 'pending',
      dmarc_status: 'pending',
      mx_status: 'valid',
      tracking_enabled: true
    };
    liveDemoDomains.push(newDom);
    broadcast({ type: 'domain_added', domain: newDom });
    return res.status(201).json(newDom);
  }

  try {
    const client = getClientForAccount(targetAccountId);
    const created = await client.createDomain(cleanDomain);
    broadcast({ type: 'domain_added', domain: created });
    res.status(201).json(created);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

app.post('/api/domains/:domainId/verify', async (req, res) => {
  const { domainId } = req.params;
  const accountId = req.query.accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    const dom = liveDemoDomains.find(d => d.domain_id === domainId);
    if (dom) {
      dom.status = 'verified';
      dom.dkim_status = 'valid';
      dom.dmarc_status = 'valid';
      dom.verified_at = new Date().toISOString();
      broadcast({ type: 'domain_updated', domain: dom });
      return res.json(dom);
    }
  }

  try {
    const client = getClientForAccount(accountId);
    const verified = await client.verifyDomain(domainId);
    res.json(verified);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// Webhooks
app.get('/api/webhooks', async (req, res) => {
  const accountId = req.query.accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    return res.json({ count: liveDemoWebhooks.length, webhooks: liveDemoWebhooks });
  }

  try {
    const client = getClientForAccount(accountId);
    const data = await client.listWebhooks();
    res.json(data);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

app.post('/api/webhooks', async (req, res) => {
  const { url, event_types, accountId } = req.body || {};
  if (!url || typeof url !== 'string' || (!url.startsWith('https://') && !url.startsWith('http://localhost') && !url.startsWith('http://127.0.0.1'))) {
    return res.status(400).json({ message: 'A secure HTTPS URL is required for webhook endpoints (or localhost for development)' });
  }

  const targetAccountId = accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || targetAccountId?.startsWith('demo-')) {
    const newWh = {
      webhook_id: `wh_${uuidv4().substring(0, 8)}`,
      url: url.trim(),
      event_types: Array.isArray(event_types) && event_types.length > 0 ? event_types : ['message.received'],
      status: 'active',
      created_at: new Date().toISOString(),
      last_triggered_at: null,
      failure_count: 0
    };
    liveDemoWebhooks.push(newWh);
    broadcast({ type: 'webhook_added', webhook: newWh });
    return res.status(201).json(newWh);
  }

  try {
    const client = getClientForAccount(targetAccountId);
    const created = await client.createWebhook({ url: url.trim(), event_types });
    res.status(201).json(created);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// Lists (Allow / Block)
app.get('/api/lists', async (req, res) => {
  const accountId = req.query.accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    return res.json({ count: liveDemoLists.length, lists: liveDemoLists });
  }

  try {
    const client = getClientForAccount(accountId);
    const data = await client.listEntries();
    res.json(data);
  } catch {
    res.json({ count: 0, lists: [] });
  }
});

app.post('/api/lists', async (req, res) => {
  const { type, pattern, notes, accountId } = req.body || {};
  if (!pattern || typeof pattern !== 'string') {
    return res.status(400).json({ message: 'Address pattern is required' });
  }

  const targetAccountId = accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || targetAccountId?.startsWith('demo-')) {
    const newEntry = {
      list_id: `lst_${uuidv4().substring(0, 8)}`,
      type: type === 'blocklist' ? 'blocklist' : 'allowlist',
      pattern: pattern.trim(),
      notes: notes ? String(notes).trim() : '',
      created_at: new Date().toISOString()
    };
    liveDemoLists.push(newEntry);
    broadcast({ type: 'list_entry_added', entry: newEntry });
    return res.status(201).json(newEntry);
  }

  try {
    const client = getClientForAccount(targetAccountId);
    const created = await client.createListEntry({ type, pattern, notes });
    res.status(201).json(created);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// Metrics
app.get('/api/metrics', async (req, res) => {
  const accountId = req.query.accountId || storage.getSettings().activeAccountId;
  const settings = storage.getSettings();

  if (settings.demoMode || accountId?.startsWith('demo-')) {
    return res.json(demoMetrics);
  }

  try {
    const client = getClientForAccount(accountId);
    const usage = await client.queryUsage();
    res.json({ usage });
  } catch {
    res.json({
      delivered: 0,
      received: 0,
      bounced: 0,
      complaints: 0,
      opens: 0,
      clicks: 0,
      usage: {}
    });
  }
});

// ==========================================
// 5. AGENT ONBOARDING & SIMULATION
// ==========================================

app.post('/api/agent/sign-up', async (req, res) => {
  const { human_email, username } = req.body || {};
  if (!human_email || !username) {
    return res.status(400).json({ message: 'human_email and username are required' });
  }
  try {
    const data = await AgentMailClient.agentSignUp(human_email.trim(), username.trim());
    res.json(data);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message, data: err.data });
  }
});

app.post('/api/agent/verify', async (req, res) => {
  const { api_key, otp_code } = req.body || {};
  if (!api_key || !otp_code) {
    return res.status(400).json({ message: 'api_key and otp_code are required' });
  }
  try {
    const data = await AgentMailClient.agentVerify(api_key.trim(), otp_code.trim());
    res.json(data);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message, data: err.data });
  }
});

// Simulation: trigger a realistic incoming email to test notifications and live inbox streaming
app.post('/api/demo/simulate-inbound', (req, res) => {
  const { inboxId, from, subject, text } = req.body || {};
  const targetInbox = liveDemoInboxes.find(i => i.inbox_id === inboxId) || liveDemoInboxes[0];

  const safeFrom = from ? String(from).trim() : 'Dr. Sophia Lang <sophia@neuro-agents.ai>';
  const safeSubject = subject ? String(subject).trim() : 'New Autonomous Agent Workflow Inquiry';
  const safeText = text ? String(text).trim() : 'Hello,\n\nI saw your autonomous email service on AgentMail. We want to connect 100 inboxes to our agent pipeline.\nCan you send over the setup instructions?\n\nCheers,\nDr. Sophia Lang\nLead AI Researcher';
  const safeHtml = `<p>${escapeHtml(safeText).replace(/\n/g, '<br/>')}</p>`;

  const simulatedMsg = {
    accountId: targetInbox ? targetInbox.accountId : 'demo-acc-1',
    inbox_id: targetInbox ? targetInbox.inbox_id : 'inbox_demo_01',
    message_id: `msg_sim_${uuidv4().substring(0, 8)}`,
    thread_id: `th_sim_${uuidv4().substring(0, 8)}`,
    from: safeFrom,
    to: [targetInbox ? targetInbox.email : 'agent@agentmail.to'],
    subject: safeSubject,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    labels: ['inbox', 'unread', 'important'],
    size: 2450,
    preview: safeText.substring(0, 100),
    text: safeText,
    html: safeHtml,
    attachments: []
  };

  liveDemoMessages.unshift(simulatedMsg);
  broadcast({
    type: 'message_received',
    message: simulatedMsg,
    notification: {
      title: `New email from ${simulatedMsg.from.split('<')[0].trim()}`,
      body: simulatedMsg.subject,
      inboxEmail: targetInbox ? targetInbox.email : 'agent@agentmail.to'
    }
  });

  res.status(201).json(simulatedMsg);
});

// Serve frontend dist build if present
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send(`
      <div style="font-family: sans-serif; padding: 40px; text-align: center;">
        <h2>AgentMail Manager API Server Running</h2>
        <p>Frontend production dist not built yet. Run <code>npm run dev</code> for local development or <code>npm run build</code> in the frontend directory.</p>
      </div>
    `);
  });
}

// Global Centralized Error Handler
app.use((err, req, res, _next) => {
  console.error('Unhandled request error:', err.message);
  const status = err.status || 500;
  res.status(status).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV !== 'production' && { status })
  });
});

const PORT = process.env.PORT || 3001;
// Loopback by default: this server holds every account's API key and can
// read/send/delete mail, so it must not be reachable from the network
// unless the operator explicitly opts in with HOST=0.0.0.0.
const HOST = process.env.HOST || '127.0.0.1';

// Only bind server if not running in test mode
if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, HOST, () => {
    console.log(`AgentMail Manager API & WebSocket running on http://${HOST}:${PORT}`);
  });
}
