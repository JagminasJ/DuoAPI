import { AppShell } from "@/components/dashboard/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { getAuditLog } from "@/lib/dashboard";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const audit = await getAuditLog();

  return (
    <AppShell
      title="Audit"
      subtitle="Operator remediation requests and their resulting execution status."
    >
      <Card>
        <CardHeader>
          <CardTitle>Remediation history</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>Created</TH>
                <TH>Account</TH>
                <TH>Action</TH>
                <TH>Target</TH>
                <TH>Status</TH>
                <TH>Requested By</TH>
              </TR>
            </THead>
            <TBody>
              {audit.map((entry) => (
                <TR key={entry.id}>
                  <TD>{formatDateTime(entry.createdAt)}</TD>
                  <TD>{entry.account.name}</TD>
                  <TD>{entry.actionType}</TD>
                  <TD>{entry.targetUser?.username ?? entry.targetGroup?.name ?? "Unknown"}</TD>
                  <TD>
                    <Badge tone={entry.status === "completed" ? "success" : entry.status === "failed" ? "danger" : "default"}>
                      {entry.status}
                    </Badge>
                  </TD>
                  <TD>{entry.requestedByUserId}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
