# Databrain + Vanilla JS Demo

Embed a Databrain dashboard with zero frameworks — just HTML, vanilla JavaScript, and the Databrain plugin loaded from unpkg CDN.

## Features

- Vite development server and a CDN-loaded plugin
- Theme toggle (light/dark/default) via CSS theme switching
- `TOKEN_EXPIRED` server event handling
- `createElement` pattern for programmatic dashboard creation

## Quick Start

```bash
git clone https://github.com/databrainhq/dbn-demo-vanilla.git
cd dbn-demo-vanilla
npm run setup    # Installs deps, copies backend/.env
# Edit backend/.env → set DATABRAIN_API_TOKEN and DATA_APP_NAME
# Copy .env.example to .env and set VITE_DASHBOARD_ID
npm run dev      # Starts backend + frontend — http://localhost:5173
```

## Configuration

| Where | Variable | Description |
|-------|----------|-------------|
| `backend/.env` | `DATABRAIN_API_TOKEN` | Per-data-app API token |
| `backend/.env` | `DATA_APP_NAME` | Data app name in Databrain |
| `.env` | `VITE_DASHBOARD_ID` | Dashboard embed ID |

## How It Works

1. `index.html` — Loads plugin from `unpkg.com/@databrainhq/plugin`, includes header with theme selector
2. `src/main.js` — Fetches guest token, creates `<dbn-dashboard>` element, handles theme switching
3. `backend/server.js` — Express API for guest token generation

## Links

- [Databrain Docs](https://docs.usedatabrain.com)
- [Web Component Quick Start](https://docs.usedatabrain.com/guides/web-components/quick-start)

## Demo only

Use the **Demo user** selector to simulate sign-in with synthetic accounts.
The server resolves each label to a tenant in `DEMO_USERS` in `backend/.env`.
The default mapping is `alice:client-a,bob:client-b`. Set those tenant IDs to match your demo data.
Set `FRONTEND_ORIGIN` if you run the frontend at a different origin.

Use this selector with demo data only. In your application, replace the lookup
with the tenant from your authenticated session and authorize access before
issuing a token. See the [Databrain guest token guide](https://docs.usedatabrain.com/developer-docs/token).

To show **Apply example filter**, set `DEMO_FILTER_DASHBOARD_ID`,
`DEMO_FILTER_FIELD`, and `DEMO_FILTER_VALUE` in `backend/.env`.
The browser selects the preset by name and the server builds the filter.
