import { AppShell } from "@/components/dashboard/app-shell";
import { SyncButton } from "@/components/dashboard/sync-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { getExceptions, getOverviewStats, getSyncRuns } from "@/lib/dashboard";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [stats, exceptions, runs] = await Promise.all([
    getOverviewStats(),
    getExceptions(),
    getSyncRuns(),
  ]);

  return (
    <AppShell
      title="Overview"
      subtitle="Daily Duo status monitoring, remediation, and audit for the master account and subaccounts."
    >
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-4">
          {[
            { label: "Accounts", value: stats.accounts },
            { label: "Users", value: stats.users },
            { label: "Bypass", value: stats.bypassUsers },
            { label: "Disabled", value: stats.disabledUsers },
          ].map((item) => (
            <Card key={item.label}>
              <CardContent className="space-y-2 py-5">
                <p className="text-sm text-slate-500">{item.label}</p>
                <p className="text-3xl font-semibold text-slate-900">{item.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Exceptions needing attention</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Account</TH>
                    <TH>User</TH>
                    <TH>Status</TH>
                    <TH>Source</TH>
                  </TR>
                </THead>
                <TBody>
                  {exceptions.slice(0, 8).map((row) => (
                    <TR key={row.id}>
                      <TD>{row.account.name}</TD>
                      <TD>
                        <div>
                          <p className="font-medium text-slate-900">{row.username}</p>
                          <p className="text-xs text-slate-500">{row.email ?? "No email"}</p>
                        </div>
                      </TD>
                      <TD>
                        <Badge tone={row.effectiveStatus === "disabled" ? "danger" : "warning"}>
                          {row.effectiveStatus}
                        </Badge>
                      </TD>
                      <TD>{row.statusSource}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Operations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SyncButton />
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-900">Latest sync</p>
                <p className="mt-1 text-sm text-slate-500">
                  {stats.latestRun ? formatDateTime(stats.latestRun.finishedAt ?? stats.latestRun.createdAt) : "No runs yet"}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Scheduled runs enqueue once per `America/Chicago` day after 5:00 PM local time.
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-900">Recent run states</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {runs.slice(0, 4).map((run) => (
                    <Badge key={run.id} tone={run.status === "completed" ? "success" : run.status === "failed" ? "danger" : "default"}>
                      {run.triggerType}: {run.status}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
