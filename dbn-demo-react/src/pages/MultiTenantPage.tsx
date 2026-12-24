/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { API_BASE_URL, DEFAULT_DASHBOARD_ID } from "@/lib/config";
import { useGuestToken } from "@/lib/use-guest-token";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

export default function MultiTenantPage() {
  const dashboardId = DEFAULT_DASHBOARD_ID;
  const { state, token, error, fetchToken } = useGuestToken();
  const [demoUsers, setDemoUsers] = useState<string[]>([]);
  const [demoUser, setDemoUser] = useState("");
  const [hasFilterPreset, setHasFilterPreset] = useState(false);
  const [useFilterPreset, setUseFilterPreset] = useState(false);
  const [configError, setConfigError] = useState("");

  useEffect(() => {
    if (!dashboardId) return;
    const controller = new AbortController();
    async function loadDemoUsers() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/config/status`, { signal: controller.signal });
        if (!res.ok) throw new Error("Could not load demo users");
        const config = await res.json();
        if (!config.demoUsers.length) throw new Error("Add a demo user in backend/.env");
        setDemoUsers(config.demoUsers);
        setDemoUser(config.demoUsers[0]);
        setHasFilterPreset(config.hasFilterPreset);
      } catch (e) {
        if (!controller.signal.aborted) setConfigError(e instanceof Error ? e.message : "Could not load demo users");
      }
    }
    void loadDemoUsers();
    return () => controller.abort();
  }, [dashboardId]);

  const loadForUser = () => fetchToken({
    demoUser,
    filterPreset: useFilterPreset ? "example" : undefined,
  });

  if (!dashboardId) {
    return (
      <div className="max-w-2xl mx-auto py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Multi-Tenant Embedding</CardTitle>
            <CardDescription>Data isolation per client</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p>Set <code className="bg-muted px-1 rounded">VITE_DEFAULT_DASHBOARD_ID</code> to see a live preview.</p>
            <div className="space-y-3">
              <p><strong>clientId:</strong> Each guest token includes a <code>clientId</code> that Databrain uses for automatic data isolation. Client A only sees Client A's data.</p>
              <p><strong>RLS Settings:</strong> Pass <code>params.rlsSettings</code> in the guest token for row-level security per metric.</p>
              <p><strong>Dashboard App Filters:</strong> Pass <code>params.dashboardAppFilters</code> to pre-apply filters (string, multi-select, date range, number range).</p>
              <p><strong>Hide Filters:</strong> Pass <code>params.hideDashboardFilters</code> to hide specific filters from the UI.</p>
              <p><strong>Dashboard Provisioning:</strong> Create per-client dashboards via <code>POST /api/v2/data-app/dashboard-embeds</code> with <code>templateDashboardId</code>.</p>
            </div>
            <a href="https://docs.usedatabrain.com/developer-docs/security" target="_blank" rel="noopener" className="underline">Security & multi-tenancy docs →</a>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Demo user switcher</CardTitle>
          <CardDescription>Select a demo user to load the dashboard for their tenant.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1">
              <Label htmlFor="demo-user" className="text-xs">Demo user</Label>
              <select id="demo-user" value={demoUser} onChange={(e) => setDemoUser(e.target.value)} className="block w-40 rounded-md border bg-background px-3 py-2 text-sm">
                {demoUsers.map((user) => <option key={user} value={user}>{user}</option>)}
              </select>
            </div>
            {hasFilterPreset && (
              <label className="flex items-center gap-2 py-2 text-sm">
                <input type="checkbox" checked={useFilterPreset} onChange={(e) => setUseFilterPreset(e.target.checked)} />
                Apply example filter
              </label>
            )}
            <Button disabled={!demoUser || state === "loading"} onClick={loadForUser}>Load dashboard</Button>
          </div>
          {configError && <p className="mt-2 text-sm text-destructive" role="alert">{configError}</p>}
        </CardContent>
      </Card>

      {state === "loading" && (
        <div className="flex items-center gap-2 py-8 justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          <span className="text-muted-foreground">Loading for {demoUser}…</span>
        </div>
      )}

      {state === "error" && (
        <Card><CardContent className="py-4"><p className="text-sm text-destructive">{error}</p></CardContent></Card>
      )}

      {state === "setup" && (
        <Card><CardContent className="py-4 text-sm"><p>Configure backend credentials first.</p></CardContent></Card>
      )}

      {state === "ready" && token && (
        <div className="border rounded-lg bg-white min-h-[70vh] p-4">
          <dbn-dashboard token={token} dashboard-id={dashboardId} />
        </div>
      )}
    </div>
  );
}
