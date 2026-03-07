import { AppShell } from "@/components/dashboard/app-shell";
import { RemediationButton } from "@/components/dashboard/remediation-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import {
  REMEDIATION_TYPE,
} from "@/lib/constants";
import { getAccountsWithUsers } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export default async function AccountsPage() {
  const accounts = await getAccountsWithUsers();

  return (
    <AppShell
      title="Accounts"
      subtitle="Per-account views across the master tenant and every discovered child account."
    >
      <div className="space-y-6">
        {accounts.map((account) => (
          <Card key={account.id}>
            <CardHeader>
              <CardTitle>{account.name}</CardTitle>
              <p className="text-sm text-slate-500">
                {account.isMaster ? "Master account" : "Subaccount"} • {account.apiHostname}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {account.groups.map((group) => (
                  <Badge
                    key={group.id}
                    tone={group.status === "disabled" ? "danger" : group.status === "bypass" ? "warning" : "muted"}
                  >
                    {group.name}: {group.status}
                  </Badge>
                ))}
              </div>
              <Table>
                <THead>
                  <TR>
                    <TH>User</TH>
                    <TH>Raw</TH>
                    <TH>Effective</TH>
                    <TH>Source</TH>
                    <TH>Reason</TH>
                    <TH>Actions</TH>
                  </TR>
                </THead>
                <TBody>
                  {account.users.map((user) => (
                    <TR key={user.id}>
                      <TD>
                        <div>
                          <p className="font-medium text-slate-900">{user.username}</p>
                          <p className="text-xs text-slate-500">{user.email ?? "No email"}</p>
                        </div>
                      </TD>
                      <TD>{user.rawUserStatus}</TD>
                      <TD>
                        <Badge tone={user.effectiveStatus === "disabled" ? "danger" : user.effectiveStatus === "bypass" ? "warning" : "success"}>
                          {user.effectiveStatus}
                        </Badge>
                      </TD>
                      <TD>{user.statusSource}</TD>
                      <TD>{user.statusReason}</TD>
                      <TD>
                        <div className="flex flex-wrap gap-2">
                          {user.effectiveStatus === "bypass" && user.statusSource === "user" ? (
                            <RemediationButton
                              actionType={REMEDIATION_TYPE.CLEAR_USER_BYPASS}
                              accountId={account.id}
                              targetUserId={user.id}
                              label="Clear bypass"
                              confirmText={`Clear bypass for ${user.username}?`}
                            />
                          ) : null}
                          {user.effectiveStatus === "disabled" && user.statusSource === "user" ? (
                            <RemediationButton
                              actionType={REMEDIATION_TYPE.TRASH_USER}
                              accountId={account.id}
                              targetUserId={user.id}
                              label="Send to trash"
                              confirmText={`Send ${user.username} to Duo Trash?`}
                            />
                          ) : null}
                        </div>
                      </TD>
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
