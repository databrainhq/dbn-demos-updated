import type { NextApiRequest, NextApiResponse } from 'next';

const apiToken = process.env.DATABRAIN_API_TOKEN || process.env.DATABRAIN_SERVICE_TOKEN || '';
const dataAppName = process.env.DATA_APP_NAME || '';
const API_BASE_URL = process.env.DATABRAIN_API_BASE_URL || 'https://api.usedatabrain.com';
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:3000';
const tenantsByDemoUser = new Map<string, string>();
for (const entry of (process.env.DEMO_USERS ?? 'alice:client-a,bob:client-b').split(',')) {
  const [user, tenant, extra] = entry.split(':').map((part) => part.trim());
  if (user && tenant && extra === undefined) tenantsByDemoUser.set(user, tenant);
}
const demoUsers = Array.from(tenantsByDemoUser.keys());

// In a real app, read the tenant from the authenticated session here.
function getSignedInTenant(body: { demoUser?: unknown } | null) {
  const demoUser = body?.demoUser === undefined ? demoUsers[0] : body.demoUser;
  return typeof demoUser === 'string' ? tenantsByDemoUser.get(demoUser) : undefined;
}

// Parse the demo selection after the origin check, with the standard 1 MB limit.
export const config = { api: { bodyParser: false } };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Vary', 'Origin');
  const origin = req.headers.origin;
  if (origin !== undefined && origin !== FRONTEND_ORIGIN) return res.status(403).json({ error: 'Origin is not allowed' });
  if (origin === FRONTEND_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', FRONTEND_ORIGIN);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET') return res.status(200).json({ demoUsers });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  let body: { demoUser?: unknown } | null = null;
  const contentType = req.headers['content-type']?.split(';')[0].trim().toLowerCase();
  if (contentType === 'application/json') {
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      bytes += chunk.length;
      if (bytes > 1024 * 1024) {
        req.resume();
        return res.status(413).json({ error: 'Request body is too large' });
      }
      chunks.push(chunk);
    }
    try {
      body = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      // Invalid JSON has no demo user selection.
    }
  }
  const clientId = getSignedInTenant(body);
  if (!clientId) return res.status(400).json({ error: 'Unknown demo user' });

  try {
    if (!apiToken || !dataAppName) {
      return res.status(200).json({ success: false, configured: false, message: 'Set DATABRAIN_API_TOKEN and DATA_APP_NAME in .env.local' });
    }

    const response = await fetch(`${API_BASE_URL}/api/v2/guest-token/create`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId, dataAppName }),
    });
    const data = await response.json();
    if (response.ok && data.token) {
      return res.json({ success: true, guestToken: data.token, clientId });
    }
    return res.status(response.status >= 400 ? response.status : 400).json({
      error: data?.error?.message || 'Failed to create guest token',
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to connect to DataBrain API', details: err.message });
  }
}
