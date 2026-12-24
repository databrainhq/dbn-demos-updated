# Databrain + Solid Demo

Embed a Databrain dashboard in a SolidJS + Vite app using `createResource` for reactive data fetching.

## Features

- Guest token fetched via `createResource` from Express backend
- Signals-based state management
- Setup/error states with helpful prompts

## Quick Start

```bash
git clone https://github.com/databrainhq/dbn-demos-updated.git
cd dbn-demos-updated/dbn-demo-solid
npm run setup    # Installs deps, copies .env files
# Edit backend/.env → set DATABRAIN_API_TOKEN and DATA_APP_NAME
# Edit .env → set VITE_DASHBOARD_ID
npm run dev      # Starts backend + frontend — http://localhost:3000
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

## How It Works

1. `backend/server.js` — Express API that generates guest tokens
2. `src/App.tsx` — SolidJS component using `createResource` for reactive token fetching and `Show` for conditional rendering

## Links

- [Databrain Docs](https://docs.usedatabrain.com/getting-started/introduction)
- [SolidJS Framework Guide](https://docs.usedatabrain.com/developer-docs/framework-specific-guide)

## Demo only

Use the **Demo user** selector to simulate sign-in with synthetic accounts.
The server resolves each label to a tenant in `DEMO_USERS` in `backend/.env`.
The default mapping is `alice:client-a,bob:client-b`. Set those tenant IDs to match your demo data.
Missing, empty, non-JSON, and non-object bodies use the first configured demo user, as do JSON objects without `demoUser`, while unknown or non-string `demoUser` values return HTTP 400.
Set `FRONTEND_ORIGIN` if you run the frontend at a different origin.

Use this selector with demo data only. In your application, replace the lookup
with the tenant from your authenticated session and authorize access before
issuing a token. See the [Databrain guest token guide](https://docs.usedatabrain.com/developer-docs/token).
