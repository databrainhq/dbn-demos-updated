# Databrain + Angular Demo

Embed a Databrain dashboard in an Angular 15 app with an Express backend for secure guest token generation.

## Features

- Guest token fetched from Express backend
- Rich attribute bindings (options, boolean attributes)
- Embed functions via shadow DOM (Create Metric, Manage Metrics)
- `TOKEN_EXPIRED` server event handling
- Toggleable CSV download, email, and fullscreen options

## Quick Start

```bash
git clone https://github.com/databrainhq/dbn-demos-updated.git
cd dbn-demos-updated/dbn-demo-angular
npm run setup    # Installs deps, copies backend/.env.example → backend/.env
# Edit backend/.env → set DATABRAIN_API_TOKEN and DATA_APP_NAME
npm run dev      # Starts backend + frontend together
# Open http://localhost:4200?dashboardId=your-embed-id
```

Use the development configuration for a local build.

```bash
npm run build -- --configuration development
```

The demo stays on `@databrainhq/plugin` `^0.16.34` because the React declarations in `0.17.6` fail with `TS7016` and `TS2665`.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABRAIN_API_TOKEN` | Yes | Per-data-app API token |
| `DATA_APP_NAME` | Yes | Data app name in Databrain |
| `DATABRAIN_API_BASE_URL` | No | API endpoint (default: `https://api.usedatabrain.com`) |
| `PORT` | No | Backend port (default: `3002`) |

Dashboard ID is passed via URL query param: `?dashboardId=your-embed-id`

## How It Works

1. `backend/server.js` — Express API that generates guest tokens
2. `src/app/app.component.ts` — Angular component with inline template, fetches token, renders `<dbn-dashboard>` with attribute bindings

## Links

- [Databrain Docs](https://docs.usedatabrain.com/getting-started/introduction)
- [Component Options Reference](https://docs.usedatabrain.com/developer-docs/helpers/component-options-reference)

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
