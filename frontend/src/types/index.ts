export interface Account {
  id: string;
  name: string;
  apiKeyMasked: string | null;
  organizationId?: string;
  scopeType?: 'organization' | 'pod' | 'inbox';
  scopeId?: string;
  podId?: string | null;
  inboxId?: string | null;
  color: string;
  avatar?: string;
  role?: string;
  isDemo?: boolean;
  createdAt: string;
  lastVerifiedAt?: string;
  status: 'active' | 'invalid' | 'unknown';
}

export interface Inbox {
  inbox_id: string;
  email: string;
  display_name?: string;
  created_at: string;
  updated_at: string;
  client_id?: string;
  metadata?: Record<string, any>;
  accountId?: string;
  accountName?: string;
  accountColor?: string;
}

export interface Attachment {
  attachment_id?: string;
  filename?: string;
  content_type?: string;
  size: number;
  content_disposition?: 'inline' | 'attachment';
  content?: string; // Base64
  url?: string;
}

export interface Message {
  message_id: string;
  thread_id: string;
  inbox_id: string;
  from: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  reply_to?: string[];
  subject?: string;
  preview?: string;
  text?: string;
  html?: string;
  extracted_text?: string;
  extracted_html?: string;
  timestamp: string;
  created_at: string;
  updated_at: string;
  labels: string[];
  size: number;
  attachments?: Attachment[];
  headers?: Record<string, string>;
  accountId?: string;
  accountName?: string;
  accountColor?: string;
  inboxEmail?: string;
}

export interface Thread {
  thread_id: string;
  inbox_id: string;
  subject?: string;
  snippet?: string;
  message_count?: number;
  latest_timestamp?: string;
  messages?: Message[];
}

export interface Domain {
  domain_id: string;
  domain: string;
  status: 'verified' | 'pending_verification' | 'failed';
  created_at: string;
  verified_at?: string;
  spf_status?: 'valid' | 'pending' | 'invalid';
  dkim_status?: 'valid' | 'pending' | 'invalid';
  dmarc_status?: 'valid' | 'pending' | 'invalid';
  mx_status?: 'valid' | 'pending' | 'invalid';
  tracking_enabled?: boolean;
}

export interface Webhook {
  webhook_id: string;
  url: string;
  event_types: string[];
  status: 'active' | 'disabled' | 'failing';
  created_at: string;
  last_triggered_at?: string | null;
  failure_count?: number;
}

export interface ListEntry {
  list_id: string;
  type: 'allowlist' | 'blocklist';
  pattern: string;
  notes?: string;
  created_at: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  pollIntervalSeconds: number;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  autoOpenTracking: boolean;
  demoMode: boolean;
  activeAccountId: string;
}

export interface MetricsData {
  usage: {
    messages_sent: number;
    messages_received: number;
    active_inboxes: number;
    open_rate_percent?: number;
    delivery_rate_percent?: number;
    spam_rate_percent?: number;
  };
  timeline?: Array<{
    date: string;
    sent: number;
    received: number;
    opens: number;
  }>;
}
