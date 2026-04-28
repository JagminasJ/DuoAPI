import Link from "next/link";
import { Download, RotateCw, Search } from "lucide-react";

import { AppShell } from "@/components/dashboard/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import type {
  InventoryAccount,
  InventoryGroup,
  InventoryUser,
} from "@/lib/users-groups";
import { getUsersGroupsInventory } from "@/lib/users-groups";

export const dynamic = "force-dynamic";

export default async function UsersGroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const inventory = await getUsersGroupsInventory();
  const groups = filterGroups(inventory.parentAccount?.groups ?? [], search);
  const subaccounts = filterAccounts(inventory.subaccounts, search);
  const parentAccount = inventory.parentAccount;

  return (
    <AppShell
      title="Users & Groups"
      subtitle="Group and subaccount user inventory from the latest Duo sync snapshot."
    >
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label={`${parentAccount?.name ?? "Parent account"} users`}
            value={parentAccount?.userCount ?? 0}
          />
          <MetricCard
            label="Parent groups"
            value={parentAccount?.groupCount ?? 0}
          />
          <MetricCard
            label="Subaccounts"
            value={inventory.subaccounts.length}
          />
          <MetricCard
            label="Subaccount users"
            value={inventory.totalSubaccountUsers}
          />
        </div>

        <Card>
          <CardHeader className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <CardTitle>Inventory controls</CardTitle>
              <p className="text-sm text-slate-500">
                Search applies to group, account, and user rows on this page.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="secondary">
                <Link href={exportHref("parent-groups")}>
                  <Download className="mr-2 size-4" aria-hidden="true" />
                  Parent groups
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href={exportHref("subaccounts")}>
                  <Download className="mr-2 size-4" aria-hidden="true" />
                  Subaccounts
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/users-groups">
                  <RotateCw className="mr-2 size-4" aria-hidden="true" />
                  Refresh
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
              <label className="relative">
                <span className="sr-only">Search inventory</span>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm"
                  defaultValue={search}
                  name="search"
                  placeholder="Search group, account, username, email, or name"
                />
              </label>
              <Button type="submit">Apply</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>
                {parentAccount?.name ?? "Parent account"} groups
              </CardTitle>
              <p className="text-sm text-slate-500">
                {groups.length} of {parentAccount?.groupCount ?? 0} groups shown
              </p>
            </div>
            <Badge tone="muted">
              {parentAccount?.userCount ?? 0} total users
            </Badge>
          </CardHeader>
          <CardContent>
            {groups.length > 0 ? (
              <Table>
                <THead>
                  <TR>
                    <TH>Group</TH>
                    <TH>Status</TH>
                    <TH>Users</TH>
                    <TH>Export</TH>
                  </TR>
                </THead>
                <TBody>
                  {groups.map((group) => (
                    <ExpandableGroupRow key={group.id} group={group} />
                  ))}
                </TBody>
              </Table>
            ) : (
              <EmptyState label="No parent groups match the current search." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Subaccounts</CardTitle>
              <p className="text-sm text-slate-500">
                {subaccounts.length} of {inventory.subaccounts.length} accounts
                shown
              </p>
            </div>
            <Badge tone="muted">
              {inventory.totalSubaccountUsers} total users
            </Badge>
          </CardHeader>
          <CardContent>
            {subaccounts.length > 0 ? (
              <Table>
                <THead>
                  <TR>
                    <TH>Account</TH>
                    <TH>API Host</TH>
                    <TH>Users</TH>
                    <TH>Export</TH>
                  </TR>
                </THead>
                <TBody>
                  {subaccounts.map((account) => (
                    <ExpandableAccountRow key={account.id} account={account} />
                  ))}
                </TBody>
              </Table>
            ) : (
              <EmptyState label="No subaccounts match the current search." />
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="space-y-1">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="text-2xl font-semibold text-slate-950">
          {value.toLocaleString()}
        </p>
      </CardContent>
    </Card>
  );
}

function ExpandableGroupRow({ group }: { group: InventoryGroup }) {
  return (
    <TR>
      <TD colSpan={4} className="p-0">
        <details className="group">
          <summary className="grid cursor-pointer list-none gap-3 px-4 py-3 md:grid-cols-[minmax(0,1.4fr)_140px_120px_120px] md:items-center">
            <div>
              <p className="font-medium text-slate-900">{group.name}</p>
              <p className="text-xs text-slate-500">{group.duoGroupId}</p>
            </div>
            <StatusBadge status={group.status} />
            <span className="text-sm text-slate-700">
              {group.userCount.toLocaleString()} users
            </span>
            <Button
              asChild
              variant="ghost"
              className="justify-self-start md:justify-self-end"
            >
              <Link href={exportHref("group", group.id)}>
                <Download className="mr-2 size-4" aria-hidden="true" />
                XLS
              </Link>
            </Button>
          </summary>
          <UsersList
            users={group.users}
            emptyLabel="No users are currently assigned to this group."
          />
        </details>
      </TD>
    </TR>
  );
}

function ExpandableAccountRow({ account }: { account: InventoryAccount }) {
  return (
    <TR>
      <TD colSpan={4} className="p-0">
        <details className="group">
          <summary className="grid cursor-pointer list-none gap-3 px-4 py-3 md:grid-cols-[minmax(0,1.25fr)_minmax(180px,1fr)_120px_120px] md:items-center">
            <div>
              <p className="font-medium text-slate-900">{account.name}</p>
              <p className="text-xs text-slate-500">{account.duoAccountId}</p>
            </div>
            <span className="break-all text-sm text-slate-700">
              {account.apiHostname}
            </span>
            <span className="text-sm text-slate-700">
              {account.userCount.toLocaleString()} users
            </span>
            <Button
              asChild
              variant="ghost"
              className="justify-self-start md:justify-self-end"
            >
              <Link href={exportHref("account", account.id)}>
                <Download className="mr-2 size-4" aria-hidden="true" />
                XLS
              </Link>
            </Button>
          </summary>
          <UsersList
            users={account.users}
            emptyLabel="No users are currently synced for this account."
          />
        </details>
      </TD>
    </TR>
  );
}

function UsersList({
  users,
  emptyLabel,
}: {
  users: InventoryUser[];
  emptyLabel: string;
}) {
  if (users.length === 0) {
    return <EmptyState label={emptyLabel} />;
  }

  return (
    <div className="border-t border-slate-100 bg-slate-50 px-4 py-3">
      <Table>
        <THead>
          <TR>
            <TH>User</TH>
            <TH>Raw</TH>
            <TH>Effective</TH>
            <TH>Source</TH>
          </TR>
        </THead>
        <TBody>
          {users.map((user) => (
            <TR key={user.id}>
              <TD>
                <div>
                  <p className="font-medium text-slate-900">{user.username}</p>
                  <p className="text-xs text-slate-500">
                    {[user.email, user.realname].filter(Boolean).join(" • ") ||
                      "No profile details"}
                  </p>
                </div>
              </TD>
              <TD>{user.rawUserStatus}</TD>
              <TD>
                <StatusBadge status={user.effectiveStatus} />
              </TD>
              <TD>{user.statusSource}</TD>
            </TR>
          ))}
        </TBody>
      </Table>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const tone =
    normalized === "disabled"
      ? "danger"
      : normalized === "bypass"
        ? "warning"
        : "success";

  return <Badge tone={tone}>{status}</Badge>;
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-md border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-500">
      {label}
    </div>
  );
}

function filterGroups(groups: InventoryGroup[], search: string) {
  if (!search) {
    return groups;
  }

  const normalized = search.toLowerCase();
  return groups.filter(
    (group) =>
      includesText(group.name, normalized) ||
      includesText(group.duoGroupId, normalized) ||
      group.users.some((user) => userMatches(user, normalized)),
  );
}

function filterAccounts(accounts: InventoryAccount[], search: string) {
  if (!search) {
    return accounts;
  }

  const normalized = search.toLowerCase();
  return accounts.filter(
    (account) =>
      includesText(account.name, normalized) ||
      includesText(account.duoAccountId, normalized) ||
      includesText(account.apiHostname, normalized) ||
      account.users.some((user) => userMatches(user, normalized)),
  );
}

function userMatches(user: InventoryUser, search: string) {
  return (
    includesText(user.username, search) ||
    includesText(user.email, search) ||
    includesText(user.realname, search) ||
    includesText(user.duoUserId, search)
  );
}

function includesText(value: string | null | undefined, search: string) {
  return value?.toLowerCase().includes(search) ?? false;
}

function exportHref(scope: string, id?: string) {
  const params = new URLSearchParams({ scope });
  if (id) {
    params.set("id", id);
  }

  return `/api/export/users-groups?${params.toString()}`;
}
