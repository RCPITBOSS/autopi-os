# AutoPi Dashboard

A self-hosted control panel for your Raspberry Pi 5 AI agent — monitor services, trigger n8n workflows, run LLM tasks, and track system health from any browser on your network.

Built with Next.js 15 App Router. Designed to run as a production build on a Pi 5 with an AI HAT (Hailo NPU), but works with any Ollama-compatible inference server.

---

## Features

- **Service health monitor** — live status for n8n, LLM adapter, and any custom service
- **Workflow manager** — list, view, enable/disable, and trigger n8n workflows
- **LLM task runner** — send prompts to your local NPU via an OpenAI-compatible API
- **Execution history** — browse recent n8n execution logs
- **System report** — Pi memory, CPU load, uptime, and service status in one view
- **Telegram notifications** — fire notifications to your Telegram bot from the dashboard
- **Settings inspector** — confirm which env vars are loaded at runtime

---

## Hardware Assumptions

- **Raspberry Pi 5** (4 GB or 8 GB RAM)
- **Hailo AI HAT+** (optional) with hailo-ollama inference stack
- Always-on, wired ethernet connection (WiFi optional)
- A running **n8n** instance (Docker recommended)

The dashboard works without a Hailo HAT — just point `LLM_ADAPTER_URL` at any OpenAI-compatible server (Ollama, llama.cpp, etc.).

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/your-username/autopi-os.git
cd autopi-os
npm install
```

### 2. Configure

```bash
cp .env.example .env.local
nano .env.local   # fill in your values
```

Edit `autopi.config.js` to define which services appear on the dashboard:

```js
const config = {
  subtitle: process.env.DASHBOARD_SUBTITLE || your-pi.local,
  n8nUrl: process.env.N8N_URL || http://localhost:5678,
  llmAdapterUrl: process.env.LLM_ADAPTER_URL || http://127.0.0.1:11435,
  llmModel: process.env.LLM_MODEL || llama3.2:3b,
  services: [
    { name: n8n,         label: N8N,        port: 5678,  detail: workflow engine,   accent: cyan   },
    { name: llm-adapter, label: LLM ADAPTER,port: 11435, detail: openai-compat api, accent: orange },
    // Add more services as needed:
    // { name: my-service, label: MY SVC, port: 8080, detail: description, accent: green },
  ],
};
module.exports = config;
```

Available accent colors: `cyan`, `purple2`, `orange`, `green`, `pink`

### 3. Build and run

```bash
npm run build
npm start         # runs on port 3000
```

---

## Run as a systemd Service

Create `/etc/systemd/system/autopi-dashboard.service`:

```ini
[Unit]
Description=AutoPi Dashboard
After=network.target

[Service]
Type=simple
User=YOUR_USERNAME
WorkingDirectory=/home/YOUR_USERNAME/autopi-os
ExecStart=/usr/bin/npm start
Restart=on-failure
RestartSec=5
EnvironmentFile=/home/YOUR_USERNAME/autopi-os/.env.local

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now autopi-dashboard
```

---

## Environment Variables

See [.env.example](.env.example) for the full list with descriptions.

| Variable | Required | Default | Description |
|---|---|---|---|
| `N8N_URL` | Yes | `http://localhost:5678` | n8n instance URL |
| `N8N_API_KEY` | Yes | — | n8n API key |
| `N8N_USER` | Yes | — | n8n login email |
| `N8N_PASS` | Yes | — | n8n login password |
| `LLM_ADAPTER_URL` | No | `http://127.0.0.1:11435` | OpenAI-compatible inference URL |
| `LLM_MODEL` | No | `llama3.2:3b` | Model name for task runner |
| `HAILO_URL` | No | `http://127.0.0.1:8000` | Hailo inference server URL |
| `TELEGRAM_BOT_TOKEN` | No | — | Telegram bot token |
| `TELEGRAM_CHAT_ID` | No | — | Telegram chat ID for notifications |
| `DASHBOARD_SUBTITLE` | No | `your-pi.local` | Nav subtitle (e.g. your Pi hostname) |
| `NEXT_PUBLIC_BASE_URL` | No | `http://localhost:3000` | Dashboard base URL for SSR fetches |

---

## Project Structure

```
autopi.config.js        ← service list and URLs (edit this)
.env.example            ← environment variable reference
app/
  api/                  ← API routes (services, workflows, tasks, n8n proxy)
  dashboard/            ← home page
  workflows/            ← n8n workflow manager
  tasks/                ← LLM task runner
  settings/             ← env var inspector
  executions/           ← n8n execution history
components/
  ServiceGrid.tsx        ← service health cards (config-driven)
  QuickActions.tsx       ← fast-access action buttons
  SystemReport.tsx       ← Pi metrics display
lib/
  config.ts             ← TypeScript wrapper for autopi.config.js
```

---

## Development

```bash
npm run dev          # dev server at localhost:3000 (hot reload)
npm run build        # production build
npm run lint         # ESLint
npm run type-check   # TypeScript (tsc --noEmit)
```

---

## License

MIT
