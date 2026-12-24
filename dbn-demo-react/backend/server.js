/* global process */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const app = express();
app.use(cors({
  origin: (origin, callback) => callback(null, origin === FRONTEND_ORIGIN),
}));
app.use((req, res, next) => {
  if (req.headers.origin && req.headers.origin !== FRONTEND_ORIGIN) {
    return res.status(403).json({ error: 'Origin is not allowed' });
  }
  next();
});
app.use(express.json({ strict: false }));
app.use((error, req, _res, next) => {
  if (error.type !== 'entity.parse.failed') return next(error);
  // Invalid JSON has no demo user selection.
  req.body = undefined;
  next();
});

// DATABRAIN_API_TOKEN is the per-data-app token (recommended).
// DATABRAIN_SERVICE_TOKEN also works for backward compat / MCP workflows.
const apiToken = process.env.DATABRAIN_API_TOKEN || process.env.DATABRAIN_SERVICE_TOKEN || process.env.DATABRAIN_API_KEY;
const dataAppName = process.env.DATA_APP_NAME || process.env.DATABRAIN_DATA_APP_NAME || '';
const raw = process.env.DATABRAIN_API_BASE_URL || 'https://api.usedatabrain.com';
const API_BASE_URL = raw.startsWith('http://localhost:') ? 'https://api.usedatabrain.com' : raw;
const PORT = process.env.PORT || 3002;

const sessionsByDemoUser = new Map();
for (const entry of (process.env.DEMO_USERS ?? 'alice:client-a,bob:client-b').split(',')) {
  const [userIdentifier, clientId, extra] = entry.split(':').map((part) => part.trim());
  if (userIdentifier && clientId && extra === undefined) {
    sessionsByDemoUser.set(userIdentifier, { clientId, userIdentifier });
  }
}
const demoUsers = [...sessionsByDemoUser.keys()];
const filterDashboardId = process.env.DEMO_FILTER_DASHBOARD_ID;
const filterField = process.env.DEMO_FILTER_FIELD;
const filterValue = process.env.DEMO_FILTER_VALUE;
const hasFilterPreset = Boolean(filterDashboardId && filterField && filterValue);
const selfServePermissions = {
  isEnableManageMetrics: true,
  isEnableCustomizeLayout: true,
  isEnableUnderlyingData: true,
  isEnableDownloadMetrics: true,
  isShowSideBar: true,
  isShowDashboardName: true,
};

// In a real app, read the tenant from the authenticated session here.
function getDemoSession(req) {
  const demoUser = req.body?.demoUser;
  return sessionsByDemoUser.get(demoUser === undefined ? demoUsers[0] : demoUser);
}

// ---------------------------------------------------------------------------
// GET /api/config/status — health check
// ---------------------------------------------------------------------------
app.get('/api/config/status', (_req, res) => {
  res.json({
    isConfigured: !!apiToken && !!dataAppName,
    demoUsers,
    hasFilterPreset,
    hasApiToken: !!apiToken,
    hasDataAppName: !!dataAppName,
    apiBaseUrl: API_BASE_URL,
  });
});

// ---------------------------------------------------------------------------
// POST /api/guest-token — generate a guest token
//
// Databrain API: POST /api/v2/guest-token/create
// Docs: https://docs.usedatabrain.com/developer-docs/helpers/api-reference/token
// MCP equivalent: generate_guest_token
//
// Required: clientId, dataAppName
// Optional: params (appFilters, dashboardAppFilters, rlsSettings,
//           hideDashboardFilters, userIdentifier),
//           permissions, expiryTime, datasourceName
// ---------------------------------------------------------------------------
app.post('/api/guest-token', async (req, res) => {
  const session = getDemoSession(req);
  if (!session) return res.status(400).json({ error: 'Unknown demo user' });
  const { clientId } = session;

  const filterPreset = req.body?.filterPreset;
  if (filterPreset !== undefined && (filterPreset !== 'example' || !hasFilterPreset)) {
    return res.status(400).json({ error: 'Unknown demo filter preset' });
  }

  const permissionPreset = req.body?.permissionPreset;
  if (permissionPreset !== undefined && permissionPreset !== 'self-serve') {
    return res.status(400).json({ error: 'Unknown demo permission preset' });
  }

  try {
    if (!apiToken || !dataAppName) {
      return res.status(200).json({
        success: false,
        configured: false,
        message: 'Set DATABRAIN_API_TOKEN and DATA_APP_NAME in backend/.env to generate guest tokens.',
      });
    }

    const params = {};
    if (permissionPreset === 'self-serve') {
      params.userIdentifier = session.userIdentifier;
    }
    if (filterPreset === 'example') {
      params.dashboardAppFilters = [{ dashboardId: filterDashboardId, values: { [filterField]: filterValue } }];
    }
    const body = {
      clientId,
      dataAppName,
      ...(permissionPreset === 'self-serve' && { permissions: selfServePermissions }),
      ...(Object.keys(params).length > 0 && { params }),
    };

    const response = await fetch(`${API_BASE_URL}/api/v2/guest-token/create`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (response.ok && data.token) {
      return res.json({ success: true, guestToken: data.token, clientId });
    }

    const isAuthError =
      data?.error?.code === 'AUTHENTICATION_ERROR' ||
      String(data?.error?.message || '').toLowerCase().includes('invalid or expired');

    res.status(response.status >= 400 ? response.status : 400).json({
      error: isAuthError
        ? 'API token is invalid or expired. Regenerate in DataBrain Data App > API Token.'
        : data?.error?.message || 'Failed to create guest token',
    });
  } catch (err) {
    console.error('Guest token error:', err.message);
    res.status(500).json({ error: 'Failed to connect to DataBrain API', details: err.message });
  }
});

// ---------------------------------------------------------------------------
// POST /api/dashboards — list dashboards for the data app
//
// Uses the guest token API indirectly; dashboards are discovered via embeds.
// In practice, list the embeds from your data app to find dashboard IDs.
// MCP equivalent: list_dashboards
// ---------------------------------------------------------------------------
app.post('/api/dashboards', async (_req, res) => {
  try {
    if (!apiToken) {
      return res.status(400).json({ error: 'DATABRAIN_API_TOKEN not configured' });
    }

    const response = await fetch(`${API_BASE_URL}/api/v2/data-app/datamarts`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    console.error('List dashboards error:', err.message);
    res.status(500).json({ error: 'Failed to list dashboards', details: err.message });
  }
});

// ---------------------------------------------------------------------------
// POST /api/provision-dashboard — create a per-client dashboard
//
// Databrain API: POST /api/v2/data-app/dashboard-embeds
// Docs: https://docs.usedatabrain.com/developer-docs/helpers/api-reference/create-dashboard-embed
// MCP equivalent: create_dashboard_embed
//
// Multi-tenant use case: clone a template dashboard for each client.
// ---------------------------------------------------------------------------
app.post('/api/provision-dashboard', async (req, res) => {
  const session = getDemoSession(req);
  if (!session) return res.status(400).json({ error: 'Unknown demo user' });
  const { clientId } = session;

  try {
    if (!apiToken) {
      return res.status(400).json({ error: 'DATABRAIN_API_TOKEN not configured' });
    }

    const dashboardIdPrefix = process.env.DEMO_PROVISION_DASHBOARD_ID;
    const workspaceName = process.env.DEMO_PROVISION_WORKSPACE_NAME;
    const templateDashboardId = process.env.DEMO_PROVISION_TEMPLATE_DASHBOARD_ID;
    const datamartName = process.env.DEMO_PROVISION_DATAMART_NAME;

    if (!dashboardIdPrefix || !workspaceName || !datamartName) {
      return res.status(400).json({ error: 'Configure dashboard provisioning in backend/.env' });
    }

    const body = {
      dashboardId: `${dashboardIdPrefix}-${clientId}`,
      clientId,
      workspaceName,
      ...(templateDashboardId && { templateDashboardId }),
      accessSettings: {
        datamartName,
        isAllowMetricCreation: true,
        isAllowMetricUpdate: true,
        isAllowMetricDeletion: false,
        isAllowMetricLayoutChange: true,
        isAllowManageMetrics: true,
        isAllowUnderlyingData: false,
        isAllowEmailReports: false,
        isAllowCreateDashboardView: true,
        isAllowAiPilot: false,
        metricCreationMode: 'DRAG_DROP',
      },
    };

    const response = await fetch(`${API_BASE_URL}/api/v2/data-app/dashboard-embeds`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    console.error('Provision dashboard error:', err.message);
    res.status(500).json({ error: 'Failed to provision dashboard', details: err.message });
  }
});

// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(apiToken ? 'DataBrain: configured' : 'DataBrain: set DATABRAIN_API_TOKEN in .env');
});

export default app;
