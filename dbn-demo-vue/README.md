# Databrain + Vue 3 Demo

Embed a Databrain dashboard in a Vue 3 + Vite app with reactive theming and self-serve metric creation.

## Features

- Guest token fetched from Express backend
- Reactive theme toggle (light/dark) via `theme` attribute
- Embed functions (Create Metric, Manage Metrics) via shadow DOM
- `TOKEN_EXPIRED` server event handling

## Quick Start

```bash
git clone https://github.com/databrainhq/dbn-demos-updated.git
cd dbn-demos-updated/dbn-demo-vue
npm run setup    # Installs deps, copies .env files
# Edit backend/.env → set DATABRAIN_API_TOKEN and DATA_APP_NAME
# Edit .env → set VITE_DASHBOARD_ID
npm run dev      # Starts backend + frontend — http://localhost:5173
```

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABRAIN_API_TOKEN` | Yes | Per-data-app API token |
| `DATA_APP_NAME` | Yes | Data app name in Databrain |
| `PORT` | No | Backend port (default: `3002`) |

### Frontend (`.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_DASHBOARD_ID` | Yes | Dashboard embed ID |

## Links

- [Databrain Docs](https://docs.usedatabrain.com/getting-started/introduction)
- [Vue Framework Guide](https://docs.usedatabrain.com/developer-docs/framework-specific-guide)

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
