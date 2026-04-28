import { db } from "@/lib/db";
import { env } from "@/lib/env";

export type InventoryUser = {
  id: string;
  duoUserId: string;
  username: string;
  email: string | null;
  realname: string | null;
  rawUserStatus: string;
  effectiveStatus: string;
  statusSource: string;
};

export type InventoryGroup = {
  id: string;
  duoGroupId: string;
  name: string;
  status: string;
  userCount: number;
  users: InventoryUser[];
};

export type InventoryAccount = {
  id: string;
  duoAccountId: string;
  name: string;
  apiHostname: string;
  isMaster: boolean;
  userCount: number;
  users: InventoryUser[];
};

export type UsersGroupsInventory = {
  parentAccount: {
    id: string;
    duoAccountId: string;
    name: string;
    apiHostname: string;
    userCount: number;
    groupCount: number;
    groups: InventoryGroup[];
  } | null;
  subaccounts: InventoryAccount[];
  totalSubaccountUsers: number;
};

export async function getUsersGroupsInventory(): Promise<UsersGroupsInventory> {
  const [parentAccount, subaccounts] = await Promise.all([
    db.account.findFirst({
      where: { isMaster: true, active: true },
      include: {
        groups: {
          include: {
            userStatuses: {
              include: {
                user: true,
              },
              orderBy: {
                user: {
                  username: "asc",
                },
              },
            },
          },
          orderBy: { name: "asc" },
        },
        users: {
          orderBy: { username: "asc" },
        },
      },
    }),
    db.account.findMany({
      where: { isMaster: false, active: true },
      include: {
        users: {
          orderBy: { username: "asc" },
        },
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const normalizedParent = parentAccount
    ? {
        id: parentAccount.id,
        duoAccountId: parentAccount.duoAccountId,
        name: env.duoParentAccountName,
        apiHostname: parentAccount.apiHostname,
        userCount: parentAccount.users.length,
        groupCount: parentAccount.groups.length,
        groups: parentAccount.groups.map((group) => ({
          id: group.id,
          duoGroupId: group.duoGroupId,
          name: group.name,
          status: group.status,
          userCount: group.userStatuses.length,
          users: group.userStatuses.map((status) => normalizeUser(status.user)),
        })),
      }
    : null;

  const normalizedSubaccounts = subaccounts.map((account) => ({
    id: account.id,
    duoAccountId: account.duoAccountId,
    name: account.name,
    apiHostname: account.apiHostname,
    isMaster: account.isMaster,
    userCount: account.users.length,
    users: account.users.map(normalizeUser),
  }));

  return {
    parentAccount: normalizedParent,
    subaccounts: normalizedSubaccounts,
    totalSubaccountUsers: normalizedSubaccounts.reduce(
      (total, account) => total + account.userCount,
      0,
    ),
  };
}

function normalizeUser(user: {
  id: string;
  duoUserId: string;
  username: string;
  email: string | null;
  realname: string | null;
  rawUserStatus: string;
  effectiveStatus: string;
  statusSource: string;
}): InventoryUser {
  return {
    id: user.id,
    duoUserId: user.duoUserId,
    username: user.username,
    email: user.email,
    realname: user.realname,
    rawUserStatus: user.rawUserStatus,
    effectiveStatus: user.effectiveStatus,
    statusSource: user.statusSource,
  };
}
