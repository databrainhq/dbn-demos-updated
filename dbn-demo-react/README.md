# Databrain React Demo — Hero Reference App

The most comprehensive Databrain embedding template. A multi-page React + Vite app with an Express backend showcasing every major Databrain capability: dashboard embedding, metric cards, theming, multi-tenant data isolation, AI chat, self-serve analytics, and MCP-driven setup.

## What This Demo Shows

- **Dashboard Embed** — `<dbn-dashboard>` with a full options panel (CSV export, fullscreen, i18n, chart settings, server events)
- **Metric Embed** — `<dbn-metric>` cards with configurable size, renderer, variant, and filters
- **Theming** — Live theme switcher using `theme` JSON, `theme-name` presets, and `chart-colors`
- **Multi-Tenant** — Demo user switcher with server-resolved tenant IDs and an optional dashboard filter preset
- **AI Chat & Self-Serve** — Metric creation (drag-and-drop or chat), AI pilot, imperative embed functions via shadow DOM
- **MCP Runbooks** — Step-by-step tool chains for automated setup, branding, filters, i18n, and self-serve

## Quick Start

```bash
git clone https://github.com/databrainhq/dbn-demos-updated.git
cd dbn-demos-updated/dbn-demo-react
npm run setup    # Installs deps, copies .env files
# Edit backend/.env → set DATABRAIN_API_TOKEN and DATA_APP_NAME
# Edit .env → set VITE_DEFAULT_DASHBOARD_ID to your embed ID
npm run dev      # Starts backend + frontend together
```

Open http://localhost:5173. The app works without credentials — each page shows explanatory content with code snippets. To see live embeds, configure the env files.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABRAIN_API_TOKEN` | Yes | Per-data-app API token from Data App > API Token |
| `DATA_APP_NAME` | Yes | Data app name in your Databrain workspace |
| `DATABRAIN_API_BASE_URL` | No | API endpoint (default: `https://api.usedatabrain.com`) |
| `PORT` | No | Backend port (default: `3002`) |

### Frontend (`.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | No | Backend URL (default: `http://localhost:3002`) |
| `VITE_DATABRAIN_PLUGIN_URL` | No | Plugin base URL (default: `https://api.usedatabrain.com`) |
| `VITE_DEFAULT_DASHBOARD_ID` | Yes | Dashboard embed ID from your Data App |
| `VITE_DEFAULT_METRIC_ID` | No | Metric embed ID (for the Metric page) |

## Project Structure

```
dbn-demo-react/
├── src/
│   ├── App.tsx                 # Router with 6 pages + server event handler
│   ├── pages/
│   │   ├── HomePage.tsx        # Feature catalog + MCP setup guide
│   │   ├── DashboardPage.tsx   # Dashboard embed + options panel + i18n
│   │   ├── MetricPage.tsx      # <dbn-metric> with size/renderer/variant controls
│   │   ├── ThemingPage.tsx     # theme JSON, theme-name, chart-colors
│   │   ├── MultiTenantPage.tsx # Client switcher, dashboard app filters, RLS
│   │   └── SelfServePage.tsx   # AI pilot, metric creation, embed functions
│   ├── lib/
│   │   ├── config.ts           # Reads VITE_* from .env
│   │   └── use-guest-token.ts  # Shared hook for token fetching
│   └── components/ui/          # shadcn/ui primitives
├── backend/
│   ├── server.js               # 4 routes: guest-token, dashboards, provision, status
│   ├── package.json
│   └── .env.example
├── .env.example
├── GUIDES.md                   # MCP cookbook and feature guides
├── LLM_INSTRUCTIONS.md         # MCP agent playbook
└── docs/API.md                 # Backend API reference
```

## Backend API

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/config/status` | Health check — shows if API token is configured |
| `POST` | `/api/guest-token` | Generate a guest token from `demoUser` and optional named presets |
| `POST` | `/api/dashboards` | List datamarts for the configured data app |
| `POST` | `/api/provision-dashboard` | Create a dashboard for `demoUser` using server-side provisioning settings |

See [`docs/API.md`](docs/API.md) for full request/response schemas.

## MCP Setup

Add the **Databrain MCP server** in your IDE and set the service token. Then use:

- [`CUSTOMER_EMBED_LOGIC.md`](CUSTOMER_EMBED_LOGIC.md) — Zero-to-embed runbook
- [`LLM_INSTRUCTIONS.md`](LLM_INSTRUCTIONS.md) — Agent playbook for MCP tool chains
- [`GUIDES.md`](GUIDES.md) — Feature-by-feature cookbook

## Links

- [Databrain Docs](https://docs.usedatabrain.com/getting-started/introduction)
- [Production Embedding Guide](https://docs.usedatabrain.com/developer-docs/embedding-setup/step-by-step-guide)
- [Component Options Reference](https://docs.usedatabrain.com/developer-docs/helpers/component-options-reference)
- [Guest Token API](https://docs.usedatabrain.com/developer-docs/helpers/api-reference/token)
- [Databrain App](https://app.usedatabrain.com)

## Demo only

Use the **Demo user** selector to simulate sign-in with synthetic accounts.
The server resolves each label to a tenant in `DEMO_USERS` in `backend/.env`.
The default mapping is `alice:client-a,bob:client-b`. Set those tenant IDs to match your demo data.
Missing, empty, non-JSON, and non-object bodies use the first configured demo user, as do JSON objects without `demoUser`, while unknown or non-string `demoUser` values return HTTP 400.
Set `FRONTEND_ORIGIN` if you run the frontend at a different origin.

Use this selector with demo data only. In your application, replace the lookup
with the tenant from your authenticated session and authorize access before
issuing a token. See the [Databrain guest token guide](https://docs.usedatabrain.com/developer-docs/token).

To show **Apply example filter**, set `DEMO_FILTER_DASHBOARD_ID`,
`DEMO_FILTER_FIELD`, and `DEMO_FILTER_VALUE` in `backend/.env`.
The browser selects the preset by name and the server builds the filter.

The self-serve page uses a named permission preset defined on the server.
If you enable dashboard provisioning, set the `DEMO_PROVISION_*` values
in `backend/.env`. The server appends the tenant ID to the
`DEMO_PROVISION_DASHBOARD_ID` prefix, so each tenant gets its own dashboard ID.
In a real app, restrict provisioning to authorized users.
