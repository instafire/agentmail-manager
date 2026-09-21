// High-quality mock demo data simulating multiple AgentMail accounts
import { v4 as uuidv4 } from 'uuid';

export const demoAccounts = [
  {
    id: 'demo-acc-1',
    name: 'Nova Support AI',
    apiKey: 'am_live_demo_nova_support_9838274',
    organizationId: 'org_nova_ai_cloud',
    scopeType: 'organization',
    scopeId: 'org_nova_ai_cloud',
    color: '#10b981', // Emerald
    avatar: '🤖',
    role: 'Customer Support & Tier-1 Ticket Resolver',
    isDemo: true,
    createdAt: '2026-03-10T14:20:00Z',
    status: 'active'
  },
  {
    id: 'demo-acc-2',
    name: 'Apex Outbound & Growth AI',
    apiKey: 'am_live_demo_apex_growth_3391820',
    organizationId: 'org_apex_ventures',
    scopeType: 'organization',
    scopeId: 'org_apex_ventures',
    color: '#8b5cf6', // Violet
    avatar: '🚀',
    role: 'B2B Sales SDR & Lead Qualifier',
    isDemo: true,
    createdAt: '2026-04-01T09:15:00Z',
    status: 'active'
  },
  {
    id: 'demo-acc-3',
    name: 'Sentinel DevOps & Security',
    apiKey: 'am_live_demo_sentinel_ops_7719201',
    organizationId: 'org_sentinel_security',
    scopeType: 'organization',
    scopeId: 'org_sentinel_security',
    color: '#06b6d4', // Cyan
    avatar: '🛡️',
    role: 'Cloud Infra Monitor & Incident Responder',
    isDemo: true,
    createdAt: '2026-05-18T18:45:00Z',
    status: 'active'
  }
];

export const demoInboxes = [
  // Account 1: Nova Support
  {
    accountId: 'demo-acc-1',
    inbox_id: 'inbox_nova_support_01',
    email: 'support@novacloud.agentmail.to',
    display_name: 'Nova Cloud Support Bot <support@novacloud.agentmail.to>',
    created_at: '2026-03-10T14:30:00Z',
    updated_at: '2026-09-20T21:40:00Z',
    client_id: 'nova-main-support',
    metadata: { team: 'Customer Experience', model: 'claude-3-7-sonnet', automated_triage: true }
  },
  {
    accountId: 'demo-acc-1',
    inbox_id: 'inbox_nova_billing_02',
    email: 'billing@novacloud.agentmail.to',
    display_name: 'Nova Billing Team <billing@novacloud.agentmail.to>',
    created_at: '2026-03-12T10:00:00Z',
    updated_at: '2026-09-18T15:10:00Z',
    client_id: 'nova-billing-inbox',
    metadata: { team: 'Finance', automated_receipts: true }
  },

  // Account 2: Apex Growth
  {
    accountId: 'demo-acc-2',
    inbox_id: 'inbox_apex_sdr_01',
    email: 'alex@growth.agentmail.to',
    display_name: 'Alex Vance (Apex AI SDR) <alex@growth.agentmail.to>',
    created_at: '2026-04-01T09:30:00Z',
    updated_at: '2026-09-20T22:15:00Z',
    client_id: 'apex-alex-sdr',
    metadata: { persona: 'Technical Sales Specialist', target_segment: 'Enterprise AI' }
  },
  {
    accountId: 'demo-acc-2',
    inbox_id: 'inbox_apex_partners_02',
    email: 'partnerships@growth.agentmail.to',
    display_name: 'Apex Strategic Partnerships <partnerships@growth.agentmail.to>',
    created_at: '2026-04-15T11:20:00Z',
    updated_at: '2026-09-19T16:00:00Z',
    client_id: 'apex-partnerships',
    metadata: { persona: 'Ecosystem Alliances' }
  },

  // Account 3: Sentinel DevOps
  {
    accountId: 'demo-acc-3',
    inbox_id: 'inbox_sentinel_alerts_01',
    email: 'alerts@sentinel-ops.agentmail.to',
    display_name: 'Sentinel Infrastructure Alert Agent <alerts@sentinel-ops.agentmail.to>',
    created_at: '2026-05-18T19:00:00Z',
    updated_at: '2026-09-20T22:30:00Z',
    client_id: 'sentinel-infra-listener',
    metadata: { environment: 'production-us-east-1', severity_threshold: 'high' }
  },
  {
    accountId: 'demo-acc-3',
    inbox_id: 'inbox_sentinel_security_02',
    email: 'security-audit@sentinel-ops.agentmail.to',
    display_name: 'Sentinel Security Bot <security-audit@sentinel-ops.agentmail.to>',
    created_at: '2026-06-01T08:00:00Z',
    updated_at: '2026-09-19T20:00:00Z',
    client_id: 'sentinel-secops-intake',
    metadata: { compliance: 'SOC2-Type2', automated_scans: true }
  }
];

export const demoMessages = [
  // Threads for Nova Support
  {
    accountId: 'demo-acc-1',
    inbox_id: 'inbox_nova_support_01',
    message_id: 'msg_sup_001',
    thread_id: 'th_enterprise_sla',
    from: 'Marcus Sterling <m.sterling@globex-corp.com>',
    to: ['support@novacloud.agentmail.to'],
    subject: 'Enterprise Plan Question: Dedicated GPU Clusters & Custom SLA',
    timestamp: '2026-09-20T21:42:00Z',
    created_at: '2026-09-20T21:42:00Z',
    updated_at: '2026-09-20T21:42:00Z',
    labels: ['inbox', 'important', 'unread'],
    size: 4210,
    preview: 'Hi Nova team, We are preparing to migrate our LLM agent fleet to your managed platform. We need confirmation on 99.99% uptime guarantee...',
    text: `Hi Nova team,\n\nWe are preparing to migrate our LLM agent fleet to your managed platform. We need confirmation on whether your Enterprise tier includes:\n1. Dedicated H200/B200 GPU instances with low-latency private interconnects\n2. Custom 99.99% SLA with 15-minute response time\n3. Dedicated AgentMail routing pods with custom DKIM/SPF domain verification\n\nCould you also share your SOC 2 Type II attestation report?\n\nBest regards,\nMarcus Sterling\nVP of Infrastructure, Globex Corp\n+1 (555) 392-8190`,
    html: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b;">
      <p>Hi Nova team,</p>
      <p>We are preparing to migrate our LLM agent fleet to your managed platform. We need confirmation on whether your Enterprise tier includes:</p>
      <ol style="padding-left: 20px;">
        <li><strong>Dedicated H200/B200 GPU instances</strong> with low-latency private interconnects</li>
        <li><strong>Custom 99.99% SLA</strong> with 15-minute response time</li>
        <li><strong>Dedicated AgentMail routing pods</strong> with custom DKIM/SPF domain verification</li>
      </ol>
      <p>Could you also share your latest SOC 2 Type II attestation report?</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="color: #64748b; font-size: 14px;">
        <strong>Marcus Sterling</strong><br/>
        VP of Infrastructure, Globex Corp<br/>
        <a href="mailto:m.sterling@globex-corp.com" style="color: #3b82f6;">m.sterling@globex-corp.com</a>
      </p>
    </div>`,
    attachments: [
      {
        attachment_id: 'att_sla_req_pdf',
        filename: 'Globex_SLA_Requirements_v2.pdf',
        content_type: 'application/pdf',
        size: 184500,
        content_disposition: 'attachment'
      }
    ]
  },
  {
    accountId: 'demo-acc-1',
    inbox_id: 'inbox_nova_support_01',
    message_id: 'msg_sup_002',
    thread_id: 'th_enterprise_sla',
    from: 'Nova Cloud Support Bot <support@novacloud.agentmail.to>',
    to: ['Marcus Sterling <m.sterling@globex-corp.com>'],
    subject: 'Re: Enterprise Plan Question: Dedicated GPU Clusters & Custom SLA',
    timestamp: '2026-09-20T21:45:30Z',
    created_at: '2026-09-20T21:45:30Z',
    updated_at: '2026-09-20T21:45:30Z',
    labels: ['sent', 'automated'],
    size: 3650,
    preview: 'Hello Marcus, Thank you for reaching out! Yes, our Enterprise tier supports dedicated GPU nodes, 99.99% SLA, and isolated AgentMail pods...',
    text: `Hello Marcus,\n\nThank you for reaching out! Yes, our Enterprise tier fully covers your requirements:\n\n1. Dedicated GPU Clusters: We provide private clusters connected through InfiniBand fabric with zero multi-tenant noisy-neighbor interference.\n2. 99.99% SLA: Our enterprise SLA is backed by contractual credit guarantees and 24/7 dedicated engineering Slack/Teams bridge.\n3. Dedicated AgentMail Pods: We isolate your inbound and outbound email pipelines into your own tenant pod with custom DKIM, SPF, DMARC, and automatic webhook routing.\n\nI have attached our SOC 2 Type II summary for your security compliance review.\n\nWarm regards,\nNova Support AI (Autonomous Assistant)\nNova Cloud Inc.`,
    html: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b;">
      <p>Hello Marcus,</p>
      <p>Thank you for reaching out! Yes, our Enterprise tier fully covers your requirements:</p>
      <ul>
        <li><strong>Dedicated GPU Clusters:</strong> Private clusters connected through InfiniBand fabric with zero multi-tenant noisy-neighbor interference.</li>
        <li><strong>99.99% SLA:</strong> Backed by contractual credit guarantees and 24/7 dedicated engineering bridge.</li>
        <li><strong>Dedicated AgentMail Pods:</strong> Full tenant isolation with custom DKIM, SPF, DMARC, and auto-failover webhook routing.</li>
      </ul>
      <p>I have attached our SOC 2 Type II summary for your compliance review.</p>
      <br/>
      <p style="color: #64748b; font-size: 13px;">
        <em>Nova Support AI (Automated Tier-1 Dispatch)</em><br/>
        Nova Cloud Platform
      </p>
    </div>`,
    attachments: [
      {
        attachment_id: 'att_soc2_summary',
        filename: 'NovaCloud_SOC2_Summary.pdf',
        content_type: 'application/pdf',
        size: 524000,
        content_disposition: 'attachment'
      }
    ]
  },
  {
    accountId: 'demo-acc-1',
    inbox_id: 'inbox_nova_billing_02',
    message_id: 'msg_bil_001',
    thread_id: 'th_stripe_receipt_sept',
    from: 'Stripe Billing <invoicing@stripe.com>',
    to: ['billing@novacloud.agentmail.to'],
    subject: 'Invoice #INV-2026-0921 Paid ($1,490.00 USD)',
    timestamp: '2026-09-18T15:10:00Z',
    created_at: '2026-09-18T15:10:00Z',
    updated_at: '2026-09-18T15:10:00Z',
    labels: ['inbox', 'receipts'],
    size: 2900,
    preview: 'Your receipt for Nova Cloud Platform subscription for September 2026 is attached. Amount: $1,490.00...',
    text: `Stripe Receipt\n\nYour payment of $1,490.00 for Nova Cloud Platform (AgentMail Enterprise Pods + API Quota) has processed successfully.\n\nInvoice ID: INV-2026-0921\nPayment Method: Visa ending in 4242\nStatus: Paid in full\nDate: Sep 18, 2026`,
    html: `<div style="font-family: sans-serif; padding: 15px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h3 style="color: #6366f1; margin-top: 0;">Payment Confirmation</h3>
      <p>Your payment of <strong>$1,490.00 USD</strong> for AgentMail Enterprise Pods + API Quotas was processed successfully.</p>
      <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
        <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 6px 0;">Invoice ID:</td><td style="text-align: right; font-weight: bold;">INV-2026-0921</td></tr>
        <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 6px 0;">Status:</td><td style="text-align: right; color: #10b981; font-weight: bold;">Paid</td></tr>
      </table>
    </div>`,
    attachments: []
  },

  // Account 2: Apex Outbound & Growth AI
  {
    accountId: 'demo-acc-2',
    inbox_id: 'inbox_apex_sdr_01',
    message_id: 'msg_sdr_001',
    thread_id: 'th_acme_partnership',
    from: 'Elena Rostova <elena@acme-ai.io>',
    to: ['alex@growth.agentmail.to'],
    subject: 'Re: Autonomous email workflows for Acme AI agents',
    timestamp: '2026-09-20T20:12:00Z',
    created_at: '2026-09-20T20:12:00Z',
    updated_at: '2026-09-20T20:12:00Z',
    labels: ['inbox', 'important', 'unread'],
    size: 2100,
    preview: 'Hey Alex, Loved your demo video on WebSocket event streaming! We would love to test AgentMail for our 500+ agent customer accounts. Let\'s schedule a call...',
    text: `Hey Alex,\n\nLoved your video walkthrough on AgentMail WebSocket streaming! We currently run 500+ autonomous AI assistants for healthcare triage and need reliable programmatic inboxes that can receive attachments and forward parsed summaries into our database.\n\nAre you available for a 20-minute Zoom demo this Thursday at 2:00 PM EST?\n\nBest,\nElena Rostova\nCo-founder & CTO, Acme AI`,
    html: `<div style="font-family: sans-serif; line-height: 1.6;">
      <p>Hey Alex,</p>
      <p>Loved your video walkthrough on <strong>AgentMail WebSocket streaming</strong>! We currently run 500+ autonomous AI assistants for healthcare triage and need reliable programmatic inboxes that can receive attachments and forward parsed summaries into our database.</p>
      <p>Are you available for a 20-minute Zoom demo this Thursday at 2:00 PM EST?</p>
      <p>Best,<br/><strong>Elena Rostova</strong><br/>Co-founder & CTO, Acme AI</p>
    </div>`,
    attachments: []
  },
  {
    accountId: 'demo-acc-2',
    inbox_id: 'inbox_apex_sdr_01',
    message_id: 'msg_sdr_002',
    thread_id: 'th_talent_scout',
    from: 'David Chen <dchen@venturetalent.io>',
    to: ['alex@growth.agentmail.to'],
    subject: 'Quick question about your developer platform',
    timestamp: '2026-09-19T14:35:00Z',
    created_at: '2026-09-19T14:35:00Z',
    updated_at: '2026-09-19T14:35:00Z',
    labels: ['inbox'],
    size: 1540,
    preview: 'Hi Alex, following up on our discussion last month regarding developer evangelism...',
    text: `Hi Alex,\n\nFollowing up on our discussion last month regarding developer evangelism. Do you have documentation on your TypeScript SDK and rate limits?\n\nThanks,\nDavid`,
    html: `<p>Hi Alex,</p><p>Following up on our discussion last month regarding developer evangelism. Do you have documentation on your TypeScript SDK and rate limits?</p><p>Thanks,<br/>David</p>`,
    attachments: []
  },

  // Account 3: Sentinel DevOps & Security
  {
    accountId: 'demo-acc-3',
    inbox_id: 'inbox_sentinel_alerts_01',
    message_id: 'msg_ops_001',
    thread_id: 'th_k8s_memory_alert',
    from: 'Prometheus Alertmanager <alertmanager@k8s.sentinel.internal>',
    to: ['alerts@sentinel-ops.agentmail.to'],
    subject: '[CRITICAL] ContainerMemoryUsageHigh - cluster-us-east-1 pod/inference-worker-7b',
    timestamp: '2026-09-20T22:28:10Z',
    created_at: '2026-09-20T22:28:10Z',
    updated_at: '2026-09-20T22:28:10Z',
    labels: ['inbox', 'alerts', 'urgent', 'unread'],
    size: 3890,
    preview: 'ALERT: Container inference-worker-7b memory usage has reached 94.2% threshold (limit: 64GiB)...',
    text: `ALERT STATUS: FIRING\n\nAlert: ContainerMemoryUsageHigh\nSeverity: CRITICAL\nCluster: prod-us-east-1\nNamespace: ml-inference\nPod: inference-worker-7b-99d8\nMetric: container_memory_working_set_bytes = 60.3 GiB (94.2% of limit)\n\nRecommended Action: Autonomous Agent scaling pod limit to 80GiB or triggering OOM kill drain.\nRunbook: https://runbooks.sentinel-ops.internal/memory-leak-triage`,
    html: `<div style="background-color: #1e1e2e; color: #cdd6f4; font-family: monospace; padding: 18px; border-radius: 8px; border-left: 5px solid #f38ba8;">
      <h3 style="color: #f38ba8; margin-top: 0;">🔥 [CRITICAL] Alert Firing: ContainerMemoryUsageHigh</h3>
      <p><strong>Cluster:</strong> prod-us-east-1<br/>
      <strong>Namespace:</strong> ml-inference<br/>
      <strong>Pod:</strong> inference-worker-7b-99d8<br/>
      <strong>Memory:</strong> 60.3 GiB / 64 GiB (94.2%)</p>
      <pre style="background: #11111b; padding: 10px; border-radius: 4px; overflow-x: auto; color: #a6adc8;">
[22:28:02] warn: CUDA out-of-memory avoidance trigger
[22:28:05] high_watermark_alert: memory usage > 90%
[22:28:09] agent-action: sentinel-bot requested autonomous memory limit expansion
      </pre>
      <p style="color: #89b4fa;">Action: Automatic horizontal replica spawn initiated.</p>
    </div>`,
    attachments: [
      {
        attachment_id: 'att_k8s_dump',
        filename: 'k8s_worker_dump.log',
        content_type: 'text/plain',
        size: 42300,
        content_disposition: 'attachment'
      }
    ]
  },
  {
    accountId: 'demo-acc-3',
    inbox_id: 'inbox_sentinel_security_02',
    message_id: 'msg_sec_001',
    thread_id: 'th_security_scan_weekly',
    from: 'GitHub Security Advisories <notifications@github.com>',
    to: ['security-audit@sentinel-ops.agentmail.to'],
    subject: 'Weekly Dependabot & Secret Scanning Digest: 0 High, 2 Low vulnerabilities',
    timestamp: '2026-09-19T06:00:00Z',
    created_at: '2026-09-19T06:00:00Z',
    updated_at: '2026-09-19T06:00:00Z',
    labels: ['inbox', 'security'],
    size: 2150,
    preview: 'All critical repositories scanned. No leaked credentials detected. 2 low-severity transitive dependencies flagged...',
    text: `GitHub Security Report\n\nRepositories scanned: 48\nSecret leaks detected: 0\nCritical vulnerabilities: 0\nHigh: 0\nMedium: 0\nLow: 2 (lodash bump available)\n\nStatus: PASS (SOC2 Compliant)`,
    html: `<div style="font-family: sans-serif; line-height: 1.5;">
      <h3 style="color: #10b981;">🛡️ Security Scan Clean</h3>
      <p>Automated static code analysis and secret scanning completed with <strong>0 leaked tokens</strong> and <strong>0 critical vulnerabilities</strong>.</p>
      <ul>
        <li>Scanned repositories: 48</li>
        <li>Open PRs for auto-patching: 2 (low severity)</li>
      </ul>
    </div>`,
    attachments: []
  }
];

export const demoDomains = [
  {
    domain_id: 'dom_novacloud_ai',
    domain: 'novacloud.agentmail.to',
    status: 'verified',
    created_at: '2026-03-10T14:20:00Z',
    verified_at: '2026-03-10T14:22:15Z',
    spf_status: 'valid',
    dkim_status: 'valid',
    dmarc_status: 'valid',
    mx_status: 'valid',
    tracking_enabled: true
  },
  {
    domain_id: 'dom_growth_agents',
    domain: 'growth.agentmail.to',
    status: 'verified',
    created_at: '2026-04-01T09:20:00Z',
    verified_at: '2026-04-01T09:24:00Z',
    spf_status: 'valid',
    dkim_status: 'valid',
    dmarc_status: 'valid',
    mx_status: 'valid',
    tracking_enabled: true
  },
  {
    domain_id: 'dom_sentinel_ops',
    domain: 'sentinel-ops.agentmail.to',
    status: 'verified',
    created_at: '2026-05-18T18:50:00Z',
    verified_at: '2026-05-18T18:52:00Z',
    spf_status: 'valid',
    dkim_status: 'valid',
    dmarc_status: 'valid',
    mx_status: 'valid',
    tracking_enabled: false
  },
  {
    domain_id: 'dom_custom_ai_corp',
    domain: 'agents.globex-ai.dev',
    status: 'pending_verification',
    created_at: '2026-09-18T11:00:00Z',
    spf_status: 'valid',
    dkim_status: 'pending',
    dmarc_status: 'pending',
    mx_status: 'valid',
    tracking_enabled: true
  }
];

export const demoWebhooks = [
  {
    webhook_id: 'wh_nova_support_router',
    url: 'https://api.novacloud.ai/webhooks/agentmail/inbound',
    event_types: ['message.received', 'message.opened'],
    status: 'active',
    created_at: '2026-03-10T15:00:00Z',
    last_triggered_at: '2026-09-20T21:42:01Z',
    failure_count: 0
  },
  {
    webhook_id: 'wh_apex_crm_sync',
    url: 'https://crm.growth.ai/ingest/email',
    event_types: ['message.received', 'message.sent', 'message.delivered'],
    status: 'active',
    created_at: '2026-04-02T10:00:00Z',
    last_triggered_at: '2026-09-20T20:12:02Z',
    failure_count: 0
  },
  {
    webhook_id: 'wh_sentinel_slack_bot',
    url: 'https://hooks.slack.com/services/T00/B00/sentinel-channel',
    event_types: ['message.received'],
    status: 'active',
    created_at: '2026-05-19T09:00:00Z',
    last_triggered_at: '2026-09-20T22:28:11Z',
    failure_count: 0
  }
];

export const demoLists = [
  {
    list_id: 'lst_allow_corp',
    type: 'allowlist',
    pattern: '*@globex-corp.com',
    notes: 'Approved VIP customer organization',
    created_at: '2026-03-15T12:00:00Z'
  },
  {
    list_id: 'lst_allow_acme',
    type: 'allowlist',
    pattern: '*@acme-ai.io',
    notes: 'Strategic prospect & partner',
    created_at: '2026-04-10T14:30:00Z'
  },
  {
    list_id: 'lst_block_spammers',
    type: 'blocklist',
    pattern: '*@bulk-cold-blaster.xyz',
    notes: 'Known spam & phishing domain',
    created_at: '2026-06-01T09:10:00Z'
  }
];

export const demoMetrics = {
  usage: {
    messages_sent: 14820,
    messages_received: 38940,
    active_inboxes: 6,
    open_rate_percent: 68.4,
    delivery_rate_percent: 99.8,
    spam_rate_percent: 0.12
  },
  timeline: [
    { date: '2026-09-14', sent: 1820, received: 4200, opens: 1250 },
    { date: '2026-09-15', sent: 2150, received: 5120, opens: 1480 },
    { date: '2026-09-16', sent: 2400, received: 5800, opens: 1690 },
    { date: '2026-09-17', sent: 2890, received: 6300, opens: 1980 },
    { date: '2026-09-18', sent: 3100, received: 7100, opens: 2150 },
    { date: '2026-09-19', sent: 1200, received: 4800, opens: 820 },
    { date: '2026-09-20', sent: 1260, received: 5620, opens: 890 }
  ]
};
