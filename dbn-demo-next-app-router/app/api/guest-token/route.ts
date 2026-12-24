import { NextResponse } from 'next/server';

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

export const dynamic = 'force-dynamic';

function corsHeaders(request: Request): Headers {
  const headers = new Headers({ Vary: 'Origin' });
  if (request.headers.get('origin') === FRONTEND_ORIGIN) {
    headers.set('Access-Control-Allow-Origin', FRONTEND_ORIGIN);
    headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
  }
  return headers;
}

function rejectForeignOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (origin !== null && origin !== FRONTEND_ORIGIN) {
    return NextResponse.json({ error: 'Origin is not allowed' }, { status: 403, headers: corsHeaders(request) });
  }
}

export function OPTIONS(request: Request) {
  return rejectForeignOrigin(request) ?? new Response(null, { status: 204, headers: corsHeaders(request) });
}

export function GET(request: Request) {
  return rejectForeignOrigin(request) ?? NextResponse.json({ demoUsers }, { headers: corsHeaders(request) });
}

export async function POST(request: Request) {
  const rejected = rejectForeignOrigin(request);
  if (rejected) return rejected;
  const headers = corsHeaders(request);

  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  const body = contentType === 'application/json' ? await request.json().catch(() => null) : null;
  const clientId = getSignedInTenant(body);
  if (!clientId) return NextResponse.json({ error: 'Unknown demo user' }, { status: 400, headers });

  try {
    if (!apiToken || !dataAppName) {
      return NextResponse.json({ success: false, configured: false, message: 'Set DATABRAIN_API_TOKEN and DATA_APP_NAME in .env.local' }, { headers });
    }

    const res = await fetch(`${API_BASE_URL}/api/v2/guest-token/create`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId, dataAppName }),
    });
    const data = await res.json();
    if (res.ok && data.token) {
      return NextResponse.json({ success: true, guestToken: data.token, clientId }, { headers });
    }
    return NextResponse.json({ error: data?.error?.message || 'Failed to create guest token' }, { status: res.status >= 400 ? res.status : 400, headers });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to connect to DataBrain API', details: err.message }, { status: 500, headers });
  }
}
