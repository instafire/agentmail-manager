export const AGENTMAIL_API_BASE = process.env.AGENTMAIL_API_BASE || 'https://api.agentmail.to';

export class AgentMailClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
  }

  async request(endpoint, options = {}) {
    const url = endpoint.startsWith('http') ? endpoint : `${AGENTMAIL_API_BASE}${endpoint}`;
    const headers = {
      'Accept': 'application/json',
      ...options.headers
    };

    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    let requestBody = options.body;
    if (requestBody && typeof requestBody === 'object' && !(requestBody instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      requestBody = JSON.stringify(requestBody);
    }

    // Default timeout 15s to prevent hanging requests
    const signal = options.signal || AbortSignal.timeout(options.timeout || 15000);

    try {
      const res = await fetch(url, { ...options, body: requestBody, headers, signal });
      const text = await res.text();
      let data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { raw: text };
      }

      if (!res.ok) {
        const error = new Error(data.message || `AgentMail API Error (${res.status})`);
        error.status = res.status;
        error.data = data;
        error.code = data.code;
        error.fix = data.fix;
        throw error;
      }

      return data;
    } catch (err) {
      if (!err.status) {
        err.status = err.name === 'TimeoutError' ? 504 : 500;
      }
      throw err;
    }
  }

  // Auth: Who Am I
  async getMe() {
    return this.request('/v0/auth/me');
  }

  // Inboxes
  async listInboxes(params = {}) {
    const qs = new URLSearchParams();
    if (params.limit) qs.append('limit', params.limit);
    if (params.page_token) qs.append('page_token', params.page_token);
    if (params.ascending !== undefined) qs.append('ascending', params.ascending);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.request(`/v0/inboxes${query}`);
  }

  async getInbox(inboxId) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}`);
  }

  async createInbox(body) {
    return this.request('/v0/inboxes', {
      method: 'POST',
      body
    });
  }

  async updateInbox(inboxId, body) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}`, {
      method: 'PATCH',
      body
    });
  }

  async deleteInbox(inboxId) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}`, {
      method: 'DELETE'
    });
  }

  // Messages
  async listMessages(inboxId, params = {}) {
    const qs = new URLSearchParams();
    if (params.limit) qs.append('limit', params.limit);
    if (params.page_token) qs.append('page_token', params.page_token);
    if (params.labels) {
      const labels = Array.isArray(params.labels) ? params.labels : [params.labels];
      labels.forEach(l => qs.append('labels', l));
    }
    if (params.from) qs.append('from', params.from);
    if (params.to) qs.append('to', params.to);
    if (params.subject) qs.append('subject', params.subject);
    if (params.include_spam) qs.append('include_spam', 'true');
    if (params.include_trash) qs.append('include_trash', 'true');
    if (params.include_blocked) qs.append('include_blocked', 'true');
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/messages${query}`);
  }

  async getMessage(inboxId, messageId) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/messages/${encodeURIComponent(messageId)}`);
  }

  async sendMessage(inboxId, messageData) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/messages/send`, {
      method: 'POST',
      body: messageData
    });
  }

  async replyMessage(inboxId, messageId, replyData) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/messages/${encodeURIComponent(messageId)}/reply`, {
      method: 'POST',
      body: replyData
    });
  }

  async replyAllMessage(inboxId, messageId, replyData) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/messages/${encodeURIComponent(messageId)}/reply-all`, {
      method: 'POST',
      body: replyData
    });
  }

  async forwardMessage(inboxId, messageId, forwardData) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/messages/${encodeURIComponent(messageId)}/forward`, {
      method: 'POST',
      body: forwardData
    });
  }

  async deleteMessage(inboxId, messageId) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/messages/${encodeURIComponent(messageId)}`, {
      method: 'DELETE'
    });
  }

  // Threads
  async listThreads(inboxId, params = {}) {
    const qs = new URLSearchParams();
    if (params.limit) qs.append('limit', params.limit);
    if (params.page_token) qs.append('page_token', params.page_token);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/threads${query}`);
  }

  async getThread(inboxId, threadId) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/threads/${encodeURIComponent(threadId)}`);
  }

  // Drafts
  async listDrafts(inboxId, params = {}) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/drafts`);
  }

  async createDraft(inboxId, draftData) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/drafts`, {
      method: 'POST',
      body: draftData
    });
  }

  async sendDraft(inboxId, draftId) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/drafts/${encodeURIComponent(draftId)}/send`, {
      method: 'POST'
    });
  }

  async deleteDraft(inboxId, draftId) {
    return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/drafts/${encodeURIComponent(draftId)}`, {
      method: 'DELETE'
    });
  }

  // Domains
  async listDomains() {
    return this.request('/v0/domains');
  }

  async createDomain(domain) {
    return this.request('/v0/domains', {
      method: 'POST',
      body: { domain }
    });
  }

  async verifyDomain(domainId) {
    return this.request(`/v0/domains/${encodeURIComponent(domainId)}/verify`, {
      method: 'POST'
    });
  }

  async getDomainZoneFile(domainId) {
    return this.request(`/v0/domains/${encodeURIComponent(domainId)}/zone-file`);
  }

  // Webhooks
  async listWebhooks(inboxId = null) {
    if (inboxId) {
      return this.request(`/v0/inboxes/${encodeURIComponent(inboxId)}/webhooks`);
    }
    return this.request('/v0/webhooks');
  }

  async createWebhook(webhookData, inboxId = null) {
    const endpoint = inboxId ? `/v0/inboxes/${encodeURIComponent(inboxId)}/webhooks` : '/v0/webhooks';
    return this.request(endpoint, {
      method: 'POST',
      body: webhookData
    });
  }

  async deleteWebhook(webhookId, inboxId = null) {
    const endpoint = inboxId ? `/v0/inboxes/${encodeURIComponent(inboxId)}/webhooks/${encodeURIComponent(webhookId)}` : `/v0/webhooks/${encodeURIComponent(webhookId)}`;
    return this.request(endpoint, {
      method: 'DELETE'
    });
  }

  // Lists (Allow / Block)
  async listEntries(inboxId = null) {
    const endpoint = inboxId ? `/v0/inboxes/${encodeURIComponent(inboxId)}/lists` : '/v0/lists';
    return this.request(endpoint);
  }

  async createListEntry(entryData, inboxId = null) {
    const endpoint = inboxId ? `/v0/inboxes/${encodeURIComponent(inboxId)}/lists` : '/v0/lists';
    return this.request(endpoint, {
      method: 'POST',
      body: entryData
    });
  }

  async deleteListEntry(entryId, inboxId = null) {
    const endpoint = inboxId ? `/v0/inboxes/${encodeURIComponent(inboxId)}/lists/${encodeURIComponent(entryId)}` : `/v0/lists/${encodeURIComponent(entryId)}`;
    return this.request(endpoint, {
      method: 'DELETE'
    });
  }

  // Metrics
  async queryUsage() {
    return this.request('/v0/metrics/query-usage');
  }

  async queryEvents(params = {}) {
    const qs = new URLSearchParams();
    if (params.limit) qs.append('limit', params.limit);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.request(`/v0/metrics/query-events${query}`);
  }

  // API Keys
  async listApiKeys() {
    return this.request('/v0/api-keys');
  }

  async createApiKey(body) {
    return this.request('/v0/api-keys', {
      method: 'POST',
      body
    });
  }

  async deleteApiKey(apiKeyId) {
    return this.request(`/v0/api-keys/${encodeURIComponent(apiKeyId)}`, {
      method: 'DELETE'
    });
  }

  // Agent Quick Sign-Up (Static Methods)
  static async agentSignUp(humanEmail, username) {
    const res = await fetch(`${AGENTMAIL_API_BASE}/agent/sign-up`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ human_email: humanEmail, username })
    });
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data.message || 'Agent sign-up failed');
      err.data = data;
      throw err;
    }
    return data;
  }

  static async agentVerify(apiKey, otpCode) {
    const res = await fetch(`${AGENTMAIL_API_BASE}/agent/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({ otp_code: otpCode })
    });
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data.message || 'Verification failed');
      err.data = data;
      throw err;
    }
    return data;
  }
}
