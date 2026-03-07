import { AppShell } from "@/components/dashboard/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { getSyncRuns } from "@/lib/dashboard";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function RunsPage() {
  const runs = await getSyncRuns();

  return (
    <AppShell
      title="Sync Runs"
      subtitle="Scheduled and manual sync history, including per-account counts."
    >
      <div className="space-y-6">
        {runs.map((run) => (
          <Card key={run.id}>
            <CardHeader>
              <CardTitle>
                <span className="capitalize">{run.triggerType}</span> sync
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                <Badge tone={run.status === "completed" ? "success" : run.status === "failed" ? "danger" : "default"}>
                  {run.status}
                </Badge>
                <span>Started {formatDateTime(run.startedAt ?? run.createdAt)}</span>
                <span>Finished {formatDateTime(run.finishedAt)}</span>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Account</TH>
                    <TH>Status</TH>
                    <TH>Total</TH>
                    <TH>Bypass</TH>
                    <TH>Disabled</TH>
                    <TH>Group Bypass</TH>
                    <TH>Group Disabled</TH>
                  </TR>
                </THead>
                <TBody>
                  {run.accountStats.map((stat) => (
                    <TR key={stat.id}>
                      <TD>{stat.account.name}</TD>
                      <TD>{stat.status}</TD>
                      <TD>{stat.totalUsers}</TD>
                      <TD>{stat.bypassUsers}</TD>
                      <TD>{stat.disabledUsers}</TD>
                      <TD>{stat.groupBypassUsers}</TD>
                      <TD>{stat.groupDisabledUsers}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
