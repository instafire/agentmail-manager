import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Storage, defaultState } from '../storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEST_DIR = path.join(__dirname, 'tmp_storage');
const TEST_STORE = path.join(TEST_DIR, 'store.json');

describe('Storage Module', () => {
  beforeEach(() => {
    if (fs.existsSync(TEST_DIR)) {
      fs.rmSync(TEST_DIR, { recursive: true, force: true });
    }
  });

  afterEach(() => {
    if (fs.existsSync(TEST_DIR)) {
      fs.rmSync(TEST_DIR, { recursive: true, force: true });
    }
  });

  it('initializes with default state when store does not exist', () => {
    const storage = new Storage(TEST_STORE);
    assert.deepEqual(storage.getAccounts(), []);
    assert.equal(storage.getSettings().theme, 'dark');
    assert.equal(storage.getSettings().demoMode, true);
    assert.deepEqual(storage.getStarredMessageIds(), []);
    assert.deepEqual(storage.getReadMessageIds(), []);
    assert.ok(fs.existsSync(TEST_STORE), 'store file should be created on disk');
  });

  it('saves and reloads state atomically', () => {
    const storage1 = new Storage(TEST_STORE);
    storage1.addAccount({
      id: 'acc-1',
      name: 'Agent Alpha',
      apiKey: 'test_key_1',
      role: 'Support'
    });

    // Reinstantiate from same file
    const storage2 = new Storage(TEST_STORE);
    const accounts = storage2.getAccounts();
    assert.equal(accounts.length, 1);
    assert.equal(accounts[0].name, 'Agent Alpha');
    // First real account disables demoMode
    assert.equal(storage2.getSettings().demoMode, false);
  });

  it('backs up corrupted JSON file and recovers gracefully with default state', () => {
    fs.mkdirSync(TEST_DIR, { recursive: true });
    fs.writeFileSync(TEST_STORE, '{ corrupted json: true, broken... }', 'utf-8');

    const storage = new Storage(TEST_STORE);
    assert.deepEqual(storage.getAccounts(), []);
    assert.equal(storage.getSettings().demoMode, true);

    // Verify backup file was created
    const files = fs.readdirSync(TEST_DIR);
    const backup = files.find(f => f.includes('.corrupt.'));
    assert.ok(backup, 'A corrupted backup file should have been generated');
  });

  it('performs account CRUD operations properly', () => {
    const storage = new Storage(TEST_STORE);

    // Add
    const acc = storage.addAccount({ id: 'acc-test', name: 'Original', apiKey: 'key_123' });
    assert.equal(acc.id, 'acc-test');
    assert.equal(storage.getAccount('acc-test')?.name, 'Original');

    // Update
    const updated = storage.updateAccount('acc-test', { name: 'Updated Name' });
    assert.equal(updated.name, 'Updated Name');
    assert.equal(storage.getAccount('acc-test')?.name, 'Updated Name');

    // Delete
    const deleted = storage.deleteAccount('acc-test');
    assert.equal(deleted, true);
    assert.equal(storage.getAccount('acc-test'), undefined);
    // When accounts drop to 0, demo mode is re-enabled
    assert.equal(storage.getSettings().demoMode, true);
  });

  it('manages settings correctly', () => {
    const storage = new Storage(TEST_STORE);
    storage.updateSettings({ theme: 'light', pollIntervalSeconds: 45 });

    const settings = storage.getSettings();
    assert.equal(settings.theme, 'light');
    assert.equal(settings.pollIntervalSeconds, 45);
  });

  it('tracks starred and read message IDs with persistence', () => {
    const storage = new Storage(TEST_STORE);

    // Star toggle
    const isStarred1 = storage.toggleStar('msg-100');
    assert.equal(isStarred1, true);
    assert.deepEqual(storage.getStarredMessageIds(), ['msg-100']);

    const isStarred2 = storage.toggleStar('msg-100');
    assert.equal(isStarred2, false);
    assert.deepEqual(storage.getStarredMessageIds(), []);

    // Read status
    storage.markRead('msg-200', true);
    assert.deepEqual(storage.getReadMessageIds(), ['msg-200']);

    storage.markRead('msg-200', true); // duplicate check
    assert.equal(storage.getReadMessageIds().length, 1);

    storage.markRead('msg-200', false);
    assert.deepEqual(storage.getReadMessageIds(), []);
  });

  it('manages drafts CRUD properly', () => {
    const storage = new Storage(TEST_STORE);

    // Create draft
    const draft = storage.saveDraft({ id: 'draft-1', to: 'test@example.com', subject: 'Hello' });
    assert.equal(draft.id, 'draft-1');
    assert.equal(storage.getDrafts().length, 1);

    // Update draft
    storage.saveDraft({ id: 'draft-1', subject: 'Updated Subject' });
    assert.equal(storage.getDrafts()[0].subject, 'Updated Subject');

    // Delete draft
    storage.deleteDraft('draft-1');
    assert.equal(storage.getDrafts().length, 0);
  });
});
