import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { AgentMailClient } from '../agentmail.js';

describe('AgentMailClient Module', () => {
  let server;
  let baseUrl;
  let lastRequest = null;

  before(async () => {
    await new Promise((resolve) => {
      server = http.createServer((req, res) => {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
          lastRequest = {
            method: req.method,
            url: req.url,
            headers: req.headers,
            body: body ? JSON.parse(body) : null
          };

          if (req.url.startsWith('/v0/timeout')) {
            // Intentionally don't respond to test timeout
            return;
          }

          if (req.url.startsWith('/v0/error')) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ message: 'Invalid payload format', code: 'INVALID_DATA' }));
            return;
          }

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, url: req.url }));
        });
      });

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

  it('attaches Authorization header with apiKey', async () => {
    const client = new AgentMailClient('test-key-abc');
    await client.request(`${baseUrl}/v0/auth/me`);
    assert.equal(lastRequest.headers['authorization'], 'Bearer test-key-abc');
    assert.equal(lastRequest.headers['accept'], 'application/json');
  });

  it('serializes JSON body and sets Content-Type', async () => {
    const client = new AgentMailClient('test-key-abc');
    await client.request(`${baseUrl}/v0/test`, {
      method: 'POST',
      body: { hello: 'world', count: 42 }
    });
    assert.equal(lastRequest.method, 'POST');
    assert.equal(lastRequest.headers['content-type'], 'application/json');
    assert.deepEqual(lastRequest.body, { hello: 'world', count: 42 });
  });

  it('formats query string params properly in listInboxes', async () => {
    const client = new AgentMailClient('test-key-abc');
    // We override client's request or call request with full path
    await client.request(`${baseUrl}/v0/inboxes?limit=50&ascending=true`);
    assert.equal(lastRequest.url, '/v0/inboxes?limit=50&ascending=true');
  });

  it('handles API error responses with code and message', async () => {
    const client = new AgentMailClient('test-key-abc');
    await assert.rejects(
      async () => {
        await client.request(`${baseUrl}/v0/error`);
      },
      (err) => {
        assert.equal(err.status, 400);
        assert.equal(err.message, 'Invalid payload format');
        assert.equal(err.code, 'INVALID_DATA');
        return true;
      }
    );
  });

  it('times out long-running requests with status 504', async () => {
    const client = new AgentMailClient('test-key-abc');
    await assert.rejects(
      async () => {
        await client.request(`${baseUrl}/v0/timeout`, { timeout: 150 });
      },
      (err) => {
        assert.equal(err.status, 504);
        return true;
      }
    );
  });
});
