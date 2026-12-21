# ⚡ AgentMail Hub — Multi-Account Management Control Center

A unified command center and email management client designed specifically for **AgentMail** ([agentmail.to](https://agentmail.to)) accounts. Manage multiple autonomous agent inboxes, send & receive emails, inspect raw RFC headers, configure custom domains, register webhooks, manage allowlists/blocklists, and stream real-time events over WebSockets from one sleek dashboard.

![AgentMail Hub](https://img.shields.io/badge/AgentMail-API%20v0-emerald)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![React](https://img.shields.io/badge/React-19-cyan)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v3-emerald)
![Express](https://img.shields.io/badge/Node-Express%20%2B%20WS-violet)

---

## ✨ Features

### 1. Multi-Account Aggregation & Switching
- **Manage Multiple Agent Accounts**: Connect separate AgentMail credentials (`am_...`), whether organization-scoped, pod-scoped, or inbox-scoped.
- **Unified Inbox Mode**: Aggregate messages, threads, and notifications from all your agent fleets into a single cohesive stream with color-coded account badges.
- **Instant Key Verification**: Test credentials directly against `GET /v0/auth/me` to discover parent organization IDs, pod IDs, and permissions.
- **In-App Agent Sign-Up with OTP**: Programmatically register a fresh agent using `POST /agent/sign-up` and enter the 6-digit OTP code to unlock and auto-add it to your dashboard without leaving the app.

### 2. High-Craft Email Reader & Thread Navigator
- **Sanitized HTML Preview**: Clean, isolated HTML rendering using `DOMPurify` protecting against malicious scripts while preserving styles.
- **Talon Extracted Content**: One-click tab to view clean new reply content with quoted email trails stripped by AgentMail's Talon reply extraction engine.
- **Plain Text & Raw RFC Headers**: Full developer view displaying message IDs, thread IDs, DKIM/SPF verification headers, and raw JSON payload.
- **Thread Conversations**: View multi-turn agent conversations with collapsible history cards.
- **Inline Quick Reply**: Instantly continue the conversation directly below the email.

### 3. Rich Email Composer
- **Dynamic From Selection**: Send from any verified inbox across any connected account.
- **To, CC, BCC Recipient Chips**: Interactive tag inputs with comma/Enter auto-parsing.
- **Pre-built Agent Templates**: One-click presets for Customer Support, Sales Outreach, and DevOps Incident Notifications.
- **1x1 Pixel Open Tracking**: Toggle `track_opens` to inject tracking pixels and receive `message.opened` telemetry.
- **File Attachments**: File picker and dropzone that automatically converts files to Base64 attachments with size calculators.

### 4. Live WebSocket Streaming & Notifications
- **Persistent WebSocket Connection**: Connects to the backend WebSocket stream (bridging to AgentMail's event stream) for zero-latency email notifications.
- **Synthesized Audio Chimes**: Pleasant notification sound synthesized via the Web Audio API (no external sound files required).
- **Interactive Toast Banners**: Glassmorphic in-app alert cards with one-click "Open Message" shortcuts.
- **Simulate Inbound Email Trigger**: Test receiving emails and live notification triggers anytime with one click.

### 5. Inboxes Provisioning
- **Create Inboxes**: Custom usernames, domain selection (`agentmail.to` or verified custom domains), display names, and client IDs for safe idempotent creation.
- **Custom Metadata**: Attach key-value metadata tags to inboxes (e.g. `model: gpt-4o`, `cluster: us-east-1`).
- **Delete Inboxes**: Remove stale or temporary test mailboxes.

### 6. Custom Domains & Deliverability
- **SPF, DKIM, DMARC, MX Status**: Real-time status cards for each domain record.
- **DNS Zone File Inspector**: Exact DNS copy-paste records for Cloudflare, Route 53, GoDaddy, and Namecheap.
- **One-Click Verification**: Trigger `POST /v0/domains/{id}/verify` to validate DNS propagation.

### 7. Webhooks & Event Ingestion
- **Webhook Subscriptions**: Configure endpoints for `message.received`, `message.sent`, `message.delivered`, `message.bounced`, and `message.opened`.
- **Test Ping Trigger**: Simulate delivery testing without manual curl commands.

### 8. Access Control (Allowlists / Blocklists)
- **Domain & Address Routing**: Configure allowlist and blocklist pattern rules (e.g. `*@company.com` or `spam@domain.com`) to constrain agent communications.

### 9. Telemetry & Analytics Dashboard
- **KPI Summary Cards**: Messages Sent, Messages Received, Open Tracking Rate %, and MTA Deliverability %.
- **Daily Volume Chart**: Interactive 7-day traffic chart comparing outbound, inbound, and open events.
- **Security Audit Checklist**: Protocol compliance verification (SPF, DKIM 2048-bit, DMARC reject policy).

### 10. Interactive Sandbox / Demo Mode
- **Zero Configuration Required**: Out of the box, the app loads 3 pre-configured realistic agent mailboxes ("Nova Support AI", "Apex Growth AI", "Sentinel DevOps Monitor") with sample emails, threads, and attachments so you can explore immediately before adding your live API key.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ or 20+ (Node 26 recommended)
- npm 9+

### Quick Start (Runs both Frontend and Backend)

```bash
# Clone or navigate to the directory
cd agentmail-manager

# Start the full development stack (Backend on :3001 + Frontend on :5173)
npm run dev
```

Then open your browser to **[http://localhost:5173](http://localhost:5173)** (or **[http://localhost:3001](http://localhost:3001)** for the production bundle).

### Running Individually

**Backend Server:**
```bash
cd backend
npm run dev
# Server runs on http://localhost:3001
```

> The backend binds to `127.0.0.1` by default: it holds every account's
> AgentMail API key and can read, send and delete mail. API responses and
> WebSocket broadcasts only ever carry a masked key (`apiKeyMasked`).
> To expose it on your network anyway, start it with `HOST=0.0.0.0` —
> anyone who can reach the port can then use the dashboard, so only do
> this on a trusted network.

**Frontend Client:**
```bash
cd frontend
npm run dev
# Vite runs on http://localhost:5173 with proxy to :3001
```

**Production Build:**
```bash
cd frontend
npm run build
# The backend will automatically serve this build at http://localhost:3001/
```

---

## 🔑 Connecting Your AgentMail Accounts

1. Open the app and click the **Account Selector** at the top of the left sidebar.
2. Click **"+ Add Existing API Key"**.
3. Paste your AgentMail API key (`am_...`) from [console.agentmail.to](https://console.agentmail.to).
4. Click **"Test Key"** to verify permissions and retrieve your organization scope.
5. Give your agent a friendly name, pick a color badge, and click **"Save Account"**.

### Registering a Brand-New Agent Programmatically
1. In the Account Manager modal, click the **"🤖 Register New Agent (OTP)"** tab.
2. Enter your human email and desired agent username (e.g., `sales-bot`).
3. Check your email for the 6-digit OTP code sent by AgentMail.
4. Enter the code to unlock your API key and activate the account directly in the dashboard!

---

## 📁 Project Structure

```
agentmail-manager/
├── backend/
│   ├── server.js          # Express API proxy, WebSocket server & simulator
│   ├── agentmail.js       # AgentMail REST client implementation
│   ├── storage.js         # Persistent local JSON database
│   ├── demoData.js        # Multi-account realistic demo mailboxes
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.tsx             # Account switcher, folders & inboxes
│   │   │   ├── Header.tsx              # Search bar, simulation & compose button
│   │   │   ├── MessageList.tsx         # Filterable message stream
│   │   │   ├── MessageDetail.tsx       # HTML preview, Talon reply, headers & inline reply
│   │   │   ├── ComposerModal.tsx       # Multi-recipient composer with attachments
│   │   │   ├── CreateInboxModal.tsx    # Provision new agent inboxes
│   │   │   ├── AccountManagerModal.tsx # Multi-account manager + OTP signup
│   │   │   ├── DomainsView.tsx         # SPF/DKIM/DMARC DNS configuration
│   │   │   ├── WebhooksView.tsx        # Webhook event subscribers
│   │   │   ├── ListsView.tsx           # Allowlists & blocklists
│   │   │   ├── AnalyticsView.tsx       # KPI cards & daily volume charts
│   │   │   ├── SettingsModal.tsx       # Preferences & polling intervals
│   │   │   └── ToastContainer.tsx      # In-app real-time notification alerts
│   │   ├── services/
│   │   │   └── api.ts                  # Typed client for backend proxy
│   │   ├── types/
│   │   │   └── index.ts                # TypeScript domain models
│   │   ├── utils/
│   │   │   └── format.ts               # Date helpers & Web Audio synthesizer
│   │   ├── App.tsx                     # Top-level coordinator
│   │   └── index.css                   # Tailwind dark theme styling
│   └── vite.config.ts
├── start-dev.js           # Concurrent runner for backend & frontend
└── package.json           # Root workspace configuration
```

---

## 🛠️ API Reference Implementation

All endpoints follow the official [AgentMail API Reference](https://docs.agentmail.to/api-reference):
- `GET /v0/auth/me`: Credential identity & scope verification
- `GET /v0/inboxes`: Inboxes list & pagination
- `POST /v0/inboxes`: Inbox creation with verified domains & client_id
- `GET /v0/inboxes/{id}/messages`: Message list with labels & search filters
- `POST /v0/inboxes/{id}/messages/send`: Outbound email dispatch with open tracking & attachments
- `POST /v0/inboxes/{id}/messages/{id}/reply`: Contextual threaded email replies
- `GET /v0/inboxes/{id}/threads`: Thread conversation list
- `GET /v0/domains` & `POST /v0/domains/{id}/verify`: DNS records & deliverability status
- `GET /v0/metrics/query-usage`: Quota & traffic telemetry
- `POST /agent/sign-up` & `POST /agent/verify`: Programmatic agent onboarding
