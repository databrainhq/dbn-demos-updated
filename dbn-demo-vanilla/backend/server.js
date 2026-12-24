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

const apiToken = process.env.DATABRAIN_API_TOKEN || process.env.DATABRAIN_SERVICE_TOKEN;
const dataAppName = process.env.DATA_APP_NAME || '';
const API_BASE_URL = process.env.DATABRAIN_API_BASE_URL || 'https://api.usedatabrain.com';
const PORT = process.env.PORT || 3002;

const tenantsByDemoUser = new Map(
  (process.env.DEMO_USERS ?? 'alice:client-a,bob:client-b').split(',')
    .map((entry) => entry.split(':').map((part) => part.trim()))
    .filter(([user, tenant, extra]) => user && tenant && extra === undefined),
);
const demoUsers = [...tenantsByDemoUser.keys()];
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
function getSignedInTenant(req) {
  const demoUser = req.body?.demoUser;
  return tenantsByDemoUser.get(demoUser === undefined ? demoUsers[0] : demoUser);
}

app.get('/api/config/status', (_req, res) => {
  res.json({ isConfigured: !!apiToken && !!dataAppName, demoUsers, hasFilterPreset, apiBaseUrl: API_BASE_URL });
});

app.post('/api/guest-token', async (req, res) => {
  const clientId = getSignedInTenant(req);
  if (!clientId) return res.status(400).json({ error: 'Unknown demo user' });

  const filterPreset = req.body?.filterPreset;
  if (filterPreset !== undefined && (filterPreset !== 'example' || !hasFilterPreset)) {
    return res.status(400).json({ error: 'Unknown demo filter preset' });
  }

  try {
    if (!apiToken || !dataAppName) {
      return res.status(200).json({ success: false, configured: false, message: 'Set DATABRAIN_API_TOKEN and DATA_APP_NAME in backend/.env' });
    }
    const response = await fetch(`${API_BASE_URL}/api/v2/guest-token/create`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId,
        dataAppName,
        permissions: selfServePermissions,
        ...(filterPreset === 'example' && {
          params: { dashboardAppFilters: [{ dashboardId: filterDashboardId, values: { [filterField]: filterValue } }] },
        }),
      }),
    });

    const data = await response.json();
    if (response.ok && data.token) {
      return res.json({ success: true, guestToken: data.token, clientId });
    }
    res.status(response.status >= 400 ? response.status : 400).json({
      error: data?.error?.message || 'Failed to create guest token',
    });
  } catch (err) {
    console.error('Guest token error:', err.message);
    res.status(500).json({ error: 'Failed to connect to DataBrain API', details: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
  console.log(apiToken ? 'DataBrain: configured' : 'DataBrain: set DATABRAIN_API_TOKEN in .env');
});

export default app;
