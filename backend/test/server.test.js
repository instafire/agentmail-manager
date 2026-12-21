import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

// Set test environment before importing server so it doesn't auto-listen on port 3001
process.env.NODE_ENV = 'test';

const { app, server } = await import('../server.js');

describe('Express API Server Endpoints', () => {
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise(resolve => server.close(resolve));
  });

  it('serves /api/health with security headers', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);

    // Verify security headers
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');

    const data = await res.json();
    assert.equal(data.status, 'ok');
    assert.equal(typeof data.accountsCount, 'number');
    assert.equal(typeof data.demoMode, 'boolean');
  });

  it('manages settings via GET and PATCH /api/settings', async () => {
    const resGet = await fetch(`${baseUrl}/api/settings`);
    assert.equal(resGet.status, 200);
    const settings = await resGet.json();
    assert.ok(settings.theme);

    const resPatch = await fetch(`${baseUrl}/api/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pollIntervalSeconds: 40 })
    });
    assert.equal(resPatch.status, 200);
    const updated = await resPatch.json();
    assert.equal(updated.pollIntervalSeconds, 40);
  });

  it('manages star and read states via /api/messages endpoints', async () => {
    // Check initial state
    const resState = await fetch(`${baseUrl}/api/messages/state`);
    assert.equal(resState.status, 200);
    const state = await resState.json();
    assert.ok(Array.isArray(state.starredMessageIds));
    assert.ok(Array.isArray(state.readMessageIds));

    // Toggle star
    const testMsgId = 'test-star-id-123';
    const resStar = await fetch(`${baseUrl}/api/messages/${testMsgId}/star`, {
      method: 'POST'
    });
    assert.equal(resStar.status, 200);
    const starData = await resStar.json();
    assert.equal(starData.success, true);
    assert.equal(typeof starData.isStarred, 'boolean');

    // Mark read
    const resRead = await fetch(`${baseUrl}/api/messages/${testMsgId}/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isRead: true })
    });
    assert.equal(resRead.status, 200);
    const readData = await resRead.json();
    assert.equal(readData.success, true);
    assert.equal(readData.isRead, true);
  });

  it('validates inputs for domains, webhooks, and batch endpoints', async () => {
    // Missing domain parameter
    const resDomain = await fetch(`${baseUrl}/api/domains`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    assert.equal(resDomain.status, 400);

    // Invalid webhook url
    const resWebhook = await fetch(`${baseUrl}/api/webhooks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'not-a-valid-http-url' })
    });
    assert.equal(resWebhook.status, 400);

    // Missing batch items array
    const resBatch = await fetch(`${baseUrl}/api/messages/batch-delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    assert.equal(resBatch.status, 400);
  });

  it('serves mock inboxes and unified messages in demo mode', async () => {
    // Ensure demo mode is on for test
    await fetch(`${baseUrl}/api/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ demoMode: true })
    });

    const resInboxes = await fetch(`${baseUrl}/api/inboxes`);
    assert.equal(resInboxes.status, 200);
    const inboxesData = await resInboxes.json();
    assert.ok(Array.isArray(inboxesData.inboxes));
    assert.ok(inboxesData.inboxes.length > 0);

    const resMessages = await fetch(`${baseUrl}/api/messages/unified`);
    assert.equal(resMessages.status, 200);
    const messagesData = await resMessages.json();
    assert.ok(Array.isArray(messagesData.messages));
    assert.ok(messagesData.messages.length > 0);
  });
});

describe('API key masking at the API boundary', () => {
  let baseUrl;
  let wsUrl;
  // Demo-prefixed key: POST /api/accounts accepts it without calling AgentMail.
  const fullKey = 'am_live_demo_testkey1234567890abcd';
  let createdId;

  before(async () => {
    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        wsUrl = `ws://127.0.0.1:${port}/ws`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdId) {
      await fetch(`${baseUrl}/api/accounts/${createdId}`, { method: 'DELETE' });
    }
    await new Promise(resolve => server.close(resolve));
  });

  it('never returns or broadcasts a full stored key', async () => {
    const { WebSocket } = await import('ws');
    const wsMessages = [];
    const ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.once('open', resolve);
      ws.once('error', reject);
    });
    ws.on('message', (data) => wsMessages.push(String(data)));

    // Create the account (response must be masked)
    const resCreate = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Masking Test', apiKey: fullKey })
    });
    assert.equal(resCreate.status, 201);
    const created = await resCreate.json();
    createdId = created.id;
    assert.equal(created.apiKey, undefined);
    assert.ok(created.apiKeyMasked.endsWith('abcd'));
    assert.ok(!JSON.stringify(created).includes(fullKey));

    // List accounts (no stored key anywhere in the payload)
    const resList = await fetch(`${baseUrl}/api/accounts`);
    assert.equal(resList.status, 200);
    const listBody = await resList.text();
    assert.ok(!listBody.includes(fullKey));

    // Update the account (response must be masked)
    const resPatch = await fetch(`${baseUrl}/api/accounts/${createdId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Masking Test Renamed' })
    });
    assert.equal(resPatch.status, 200);
    const patched = await resPatch.json();
    assert.equal(patched.apiKey, undefined);
    assert.ok(!JSON.stringify(patched).includes(fullKey));

    // WebSocket broadcasts (account_added / account_updated) must be masked
    await new Promise(resolve => setTimeout(resolve, 100));
    ws.close();
    assert.ok(wsMessages.length > 0);
    for (const msg of wsMessages) {
      assert.ok(!msg.includes(fullKey), `broadcast leaked the full key: ${msg}`);
    }
    const added = wsMessages.map(m => JSON.parse(m)).find(m => m.type === 'account_added');
    assert.ok(added);
    assert.equal(added.account.apiKey, undefined);
    assert.ok(added.account.apiKeyMasked.endsWith('abcd'));
  });
});
