# Backend API Reference

Base URL: `http://localhost:3002` (or your deployed backend)

---

## GET /api/config/status

Check if the backend is configured.

**Response:**
```json
{ "isConfigured": true, "hasApiToken": true, "hasDataAppName": true, "demoUsers": ["alice", "bob"], "hasFilterPreset": true, "apiBaseUrl": "https://api.usedatabrain.com" }
```

---

## POST /api/guest-token

Generate a guest token for embedding.

**Databrain API:** `POST /api/v2/guest-token/create`
**MCP equivalent:** `generate_guest_token`

**Request body:**
```json
{
  "demoUser": "alice",
  "permissionPreset": "self-serve",
  "filterPreset": "example"
}
```

The server resolves `demoUser` using `DEMO_USERS` in `backend/.env`.
If the body does not select a demo user, the first configured user is used.
All three fields are optional. The server defines the `self-serve` permissions
and enables the `example` filter when the `DEMO_FILTER_*` settings are present.

**Success response:**
```json
{ "success": true, "guestToken": "uuid-token-here", "clientId": "client-a" }
```

**Unconfigured response:**
```json
{ "success": false, "configured": false, "message": "Set DATABRAIN_API_TOKEN and DATA_APP_NAME in backend/.env to generate guest tokens." }
```

---

## POST /api/dashboards

List datamarts for the configured data app.

**Databrain API:** `GET /api/v2/data-app/datamarts`
**MCP equivalent:** `list_datamarts`

No request body required.

**Response:** Proxied from Databrain API — array of datamart objects.

---

## POST /api/provision-dashboard

Create a per-client dashboard (multi-tenant provisioning).

**Databrain API:** `POST /api/v2/data-app/dashboard-embeds`
**MCP equivalent:** `create_dashboard_embed`

**Request body:**
```json
{
  "demoUser": "alice"
}
```

The server takes the workspace, datamart, and optional template from the
`DEMO_PROVISION_*` settings in `backend/.env`. It sets the access settings and
appends the tenant ID to the `DEMO_PROVISION_DASHBOARD_ID` prefix. For example,
with `demo-dashboard` as the prefix, Alice's dashboard ID is
`demo-dashboard-client-a`. Provisioning the same tenant again uses the same ID
and returns the upstream duplicate-ID error if the dashboard already exists.

**Response:** Proxied from Databrain API.

---

## Error Responses

All endpoints may return:

```json
{ "error": "description", "details": "..." }
```

| Status | Cause |
|--------|-------|
| 400 | Unknown or invalid demo user, unknown preset, missing configuration, or invalid upstream parameters |
| 403 | Request origin differs from `FRONTEND_ORIGIN` |
| 401 | Invalid or expired API token |
| 500 | Failed to connect to Databrain API |
