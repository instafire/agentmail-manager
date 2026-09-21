import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DATA_DIR = path.join(__dirname, 'data');
const DEFAULT_STORE_FILE = path.join(DEFAULT_DATA_DIR, 'store.json');

export const defaultState = {
  accounts: [],
  settings: {
    theme: 'dark',
    pollIntervalSeconds: 20,
    notificationsEnabled: true,
    soundEnabled: true,
    autoOpenTracking: true,
    demoMode: true,
    activeAccountId: 'all'
  },
  drafts: [],
  starredMessageIds: [],
  readMessageIds: [],
  tags: [
    { id: 'tag-urgent', name: 'Urgent', color: '#ef4444' },
    { id: 'tag-support', name: 'Support', color: '#3b82f6' },
    { id: 'tag-lead', name: 'Sales Lead', color: '#10b981' },
    { id: 'tag-ops', name: 'DevOps', color: '#f59e0b' }
  ]
};

export class Storage {
  constructor(storeFile = DEFAULT_STORE_FILE) {
    this.storeFile = storeFile;
    this.dataDir = path.dirname(storeFile);
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.storeFile)) {
        const raw = fs.readFileSync(this.storeFile, 'utf-8');
        if (raw.trim()) {
          const parsed = JSON.parse(raw);
          return {
            ...defaultState,
            ...parsed,
            settings: { ...defaultState.settings, ...(parsed.settings || {}) },
            tags: parsed.tags || defaultState.tags,
            accounts: parsed.accounts || [],
            drafts: parsed.drafts || [],
            starredMessageIds: parsed.starredMessageIds || [],
            readMessageIds: parsed.readMessageIds || []
          };
        }
      }
    } catch (err) {
      console.error(`Failed to parse ${this.storeFile}:`, err.message);
      // Create backup of corrupted file so user data is never lost
      try {
        const backupFile = `${this.storeFile}.corrupt.${Date.now()}`;
        if (fs.existsSync(this.storeFile)) {
          fs.copyFileSync(this.storeFile, backupFile);
          console.warn(`Preserved corrupted store backup at: ${backupFile}`);
        }
      } catch (backupErr) {
        console.error('Failed to create backup:', backupErr.message);
      }
    }

    const initialData = JSON.parse(JSON.stringify(defaultState));
    this.save(initialData);
    return initialData;
  }

  save(data = this.data) {
    try {
      this.data = data;
      const tmpFile = `${this.storeFile}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tmpFile, this.storeFile);
    } catch (err) {
      console.error(`Failed to save ${this.storeFile} atomically:`, err.message);
      // Fallback write if rename fails across partitions or Windows lock
      try {
        fs.writeFileSync(this.storeFile, JSON.stringify(this.data, null, 2), 'utf-8');
      } catch (fallbackErr) {
        console.error('Fallback save also failed:', fallbackErr.message);
      }
    }
  }

  getAccounts() {
    return this.data.accounts || [];
  }

  getAccount(id) {
    return (this.data.accounts || []).find(a => a.id === id);
  }

  addAccount(account) {
    if (!this.data.accounts) {
      this.data.accounts = [];
    }
    // If it's the first real account and currently in demo mode, disable demo mode
    if (this.data.accounts.length === 0) {
      this.data.settings.demoMode = false;
      this.data.settings.activeAccountId = 'all';
    }
    this.data.accounts.push(account);
    this.save();
    return account;
  }

  updateAccount(id, updates) {
    const idx = (this.data.accounts || []).findIndex(a => a.id === id);
    if (idx !== -1) {
      // Prevent overwriting internal ID or apiKey unless explicitly provided
      this.data.accounts[idx] = {
        ...this.data.accounts[idx],
        ...updates,
        id, // preserve immutable ID
        updatedAt: new Date().toISOString()
      };
      this.save();
      return this.data.accounts[idx];
    }
    return null;
  }

  deleteAccount(id) {
    this.data.accounts = (this.data.accounts || []).filter(a => a.id !== id);
    if (this.data.accounts.length === 0) {
      this.data.settings.demoMode = true;
      this.data.settings.activeAccountId = 'all';
    } else if (this.data.settings.activeAccountId === id) {
      this.data.settings.activeAccountId = this.data.accounts[0]?.id || 'all';
    }
    this.save();
    return true;
  }

  getSettings() {
    return this.data.settings || defaultState.settings;
  }

  updateSettings(updates) {
    this.data.settings = { ...this.data.settings, ...updates };
    this.save();
    return this.data.settings;
  }

  getDrafts() {
    return this.data.drafts || [];
  }

  saveDraft(draft) {
    if (!this.data.drafts) this.data.drafts = [];
    const idx = this.data.drafts.findIndex(d => d.id === draft.id);
    if (idx !== -1) {
      this.data.drafts[idx] = { ...this.data.drafts[idx], ...draft, updatedAt: new Date().toISOString() };
    } else {
      this.data.drafts.unshift({ ...draft, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    this.save();
    return draft;
  }

  deleteDraft(id) {
    if (!this.data.drafts) return false;
    this.data.drafts = this.data.drafts.filter(d => d.id !== id);
    this.save();
    return true;
  }

  getStarredMessageIds() {
    return this.data.starredMessageIds || [];
  }

  toggleStar(messageId) {
    if (!this.data.starredMessageIds) this.data.starredMessageIds = [];
    const list = this.data.starredMessageIds;
    const exists = list.includes(messageId);
    if (exists) {
      this.data.starredMessageIds = list.filter(id => id !== messageId);
    } else {
      this.data.starredMessageIds = [...list, messageId];
    }
    this.save();
    return !exists;
  }

  getReadMessageIds() {
    return this.data.readMessageIds || [];
  }

  markRead(messageId, isRead = true) {
    if (!this.data.readMessageIds) this.data.readMessageIds = [];
    const list = new Set(this.data.readMessageIds);
    if (isRead) {
      list.add(messageId);
    } else {
      list.delete(messageId);
    }
    this.data.readMessageIds = Array.from(list);
    this.save();
    return isRead;
  }
}

export const storage = new Storage();
