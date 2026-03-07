import Link from "next/link";

import { AppShell } from "@/components/dashboard/app-shell";
import { RemediationButton } from "@/components/dashboard/remediation-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { REMEDIATION_TYPE } from "@/lib/constants";
import { getExceptions } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export default async function ExceptionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; source?: string; search?: string }>;
}) {
  const params = await searchParams;
  const rows = await getExceptions(params);

  return (
    <AppShell
      title="Exceptions"
      subtitle="Cross-account list of bypass and disabled users with filterable export."
    >
      <Card>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <CardTitle>Disabled and bypass users</CardTitle>
            <p className="text-sm text-slate-500">Filters apply to the export as well as the table.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <Link
                href={`/api/export/exceptions?status=${params.status ?? ""}&source=${params.source ?? ""}&search=${params.search ?? ""}`}
              >
                Export CSV
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form className="grid gap-3 md:grid-cols-[1.4fr_180px_180px_auto]">
            <input
              className="rounded-md border border-slate-300 px-3 py-2"
              defaultValue={params.search ?? ""}
              name="search"
              placeholder="Search username, email, or name"
            />
            <select className="rounded-md border border-slate-300 px-3 py-2" defaultValue={params.status ?? ""} name="status">
              <option value="">All exception statuses</option>
              <option value="bypass">Bypass</option>
              <option value="disabled">Disabled</option>
            </select>
            <select className="rounded-md border border-slate-300 px-3 py-2" defaultValue={params.source ?? ""} name="source">
              <option value="">All sources</option>
              <option value="user">User</option>
              <option value="group">Group</option>
            </select>
            <Button type="submit">Apply</Button>
          </form>
          <Table>
            <THead>
              <TR>
                <TH>Account</TH>
                <TH>User</TH>
                <TH>Status</TH>
                <TH>Source</TH>
                <TH>Reason</TH>
                <TH>Action</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((row) => {
                const governingGroup = row.groupStatuses.find(
                  (membership) => membership.group.status === row.effectiveStatus,
                )?.group;

                return (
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
                    <TD>{row.statusReason}</TD>
                    <TD>
                      {row.statusSource === "user" && row.effectiveStatus === "bypass" ? (
                        <RemediationButton
                          actionType={REMEDIATION_TYPE.CLEAR_USER_BYPASS}
                          accountId={row.account.id}
                          targetUserId={row.id}
                          label="Clear bypass"
                          confirmText={`Clear bypass for ${row.username}?`}
                        />
                      ) : null}
                      {row.statusSource === "user" && row.effectiveStatus === "disabled" ? (
                        <RemediationButton
                          actionType={REMEDIATION_TYPE.TRASH_USER}
                          accountId={row.account.id}
                          targetUserId={row.id}
                          label="Send to trash"
                          confirmText={`Send ${row.username} to Duo Trash?`}
                        />
                      ) : null}
                      {row.statusSource === "group" && row.effectiveStatus === "bypass" && governingGroup ? (
                        <RemediationButton
                          actionType={REMEDIATION_TYPE.CLEAR_GROUP_BYPASS}
                          accountId={row.account.id}
                          targetGroupId={governingGroup.id}
                          label="Clear group bypass"
                          confirmText={`Clear bypass on group ${governingGroup.name}? This will affect all members.`}
                        />
                      ) : null}
                      {row.statusSource === "group" && row.effectiveStatus === "disabled" && governingGroup ? (
                        <RemediationButton
                          actionType={REMEDIATION_TYPE.CLEAR_GROUP_DISABLED}
                          accountId={row.account.id}
                          targetGroupId={governingGroup.id}
                          label="Clear group disabled"
                          confirmText={`Clear disabled status on group ${governingGroup.name}? This will affect all members.`}
                        />
                      ) : null}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
