import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const uuidv4 = () => crypto.randomUUID();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const storePath = path.join(__dirname, 'backend', 'data', 'store.json');

// Automatically load .env if available
try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile();
  }
} catch {
  // .env file is optional
}

// Support loading keys from environment variable or optional local configuration
const envKeys = process.env.AGENTMAIL_KEYS
  ? process.env.AGENTMAIL_KEYS.split(/[,\n\r]+/).map(k => k.trim()).filter(Boolean)
  : null;

// Fallback placeholder keys - configure your real keys in .env
const fallbackKeys = [];

const rawKeys = envKeys || fallbackKeys;

const colors = [
  '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
  '#06b6d4', '#14b8a6', '#6366f1', '#a855f7', '#d946ef',
  '#f43f5e', '#ea580c', '#eab308', '#84cc16', '#22c55e',
  '#0ea5e9', '#64748b', '#2dd4bf', '#a78bfa', '#f472b6', '#38bdf8'
];

const avatars = [
  '🤖', '⚡', '🚀', '🛡️', '🧠', '🔮', '🛰️', '🔥', '🌟', '💎',
  '🎯', '🦊', '🦉', '🦾', '👾', '🕹️', '📡', '🧬', '⚙️', '✨', '🏆'
];

async function run() {
  if (!rawKeys || rawKeys.length === 0) {
    console.log('\x1b[33m%s\x1b[0m', 'No AgentMail API keys found to import.');
    console.log('\nTo import your agent accounts:');
    console.log('1. Copy .env.example to .env (gitignored):');
    console.log('   cp .env.example .env');
    console.log('2. Set AGENTMAIL_KEYS=am_us_your_key_1,am_us_your_key_2');
    console.log('3. Run node add-keys.js again\n');
    process.exit(0);
  }

  console.log(`Validating and importing ${rawKeys.length} AgentMail API keys...`);

  const accounts = [];

  for (let i = 0; i < rawKeys.length; i++) {
    const key = rawKeys[i];
    // Never print any part of a key — refer to keys by position only.
    console.log(`[${i + 1}/${rawKeys.length}] Checking key ${i + 1} of ${rawKeys.length}...`);
    try {
      // 1. Check identity
      const meRes = await fetch('https://api.agentmail.to/v0/auth/me', {
        headers: { Authorization: `Bearer ${key}` }
      });
      const me = await meRes.json();

      // 2. Fetch inboxes if possible to get friendly email address
      let inboxEmail = '';
      try {
        const inbRes = await fetch('https://api.agentmail.to/v0/inboxes?limit=1', {
          headers: { Authorization: `Bearer ${key}` }
        });
        const inbData = await inbRes.json();
        if (inbData.inboxes && inbData.inboxes.length > 0) {
          inboxEmail = inbData.inboxes[0].email;
        }
      } catch (e) {
        // ignore
      }

      let accountName = inboxEmail ? inboxEmail.split('@')[0] : `AgentMail Fleet ${i + 1}`;
      if (inboxEmail) {
        accountName = accountName.charAt(0).toUpperCase() + accountName.slice(1);
      }

      const acc = {
        id: uuidv4(),
        name: accountName,
        apiKey: key,
        organizationId: me.organization_id || `org_${key.substring(6, 14)}`,
        scopeType: me.scope_type || 'organization',
        scopeId: me.scope_id || null,
        podId: me.pod_id || null,
        inboxId: me.inbox_id || null,
        color: colors[i % colors.length],
        avatar: avatars[i % avatars.length],
        role: inboxEmail ? `Inbox: ${inboxEmail}` : `Scope: ${me.scope_type || 'organization'}`,
        isDemo: false,
        createdAt: new Date().toISOString(),
        lastVerifiedAt: new Date().toISOString(),
        status: meRes.ok ? 'active' : 'invalid'
      };

      accounts.push(acc);
      console.log(`  -> Added: ${acc.name} (${acc.status})`);
    } catch (err) {
      console.error(`  -> Failed key ${i + 1} of ${rawKeys.length}:`, err.message);
      accounts.push({
        id: uuidv4(),
        name: `Agent Account ${i + 1}`,
        apiKey: key,
        organizationId: `org_${key.substring(6, 14)}`,
        scopeType: 'organization',
        color: colors[i % colors.length],
        avatar: avatars[i % avatars.length],
        role: 'AI Agent Credential',
        isDemo: false,
        createdAt: new Date().toISOString(),
        lastVerifiedAt: new Date().toISOString(),
        status: 'active'
      });
    }
  }

  // Load existing store
  let store = { accounts: [], settings: {}, drafts: [] };
  try {
    if (fs.existsSync(storePath)) {
      store = JSON.parse(fs.readFileSync(storePath, 'utf-8'));
    }
  } catch (e) {
    // ignore
  }

  // Merge into the existing store instead of replacing it: accounts added
  // through the UI must survive a re-import, and keys that are already
  // imported are skipped instead of duplicated.
  const existing = Array.isArray(store.accounts) ? store.accounts : [];
  const existingKeys = new Set(existing.map((a) => a.apiKey));
  const fresh = accounts.filter((a) => !existingKeys.has(a.apiKey));
  const skipped = accounts.length - fresh.length;
  store.accounts = [...existing, ...fresh];
  store.settings = {
    ...store.settings,
    demoMode: false,
    activeAccountId: 'all' // Start in Unified mode so all accounts are aggregated!
  };

  const dataDir = path.dirname(storePath);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const tmpPath = `${storePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpPath, storePath);
  console.log(`\nSaved to ${storePath}: ${fresh.length} new account(s) imported, ${skipped} already present, ${existing.length} existing kept (${store.accounts.length} total).`);
}

run();
