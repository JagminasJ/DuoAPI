import crypto from "node:crypto";

import { env } from "@/lib/env";

import type {
  DuoAccountRecord,
  DuoGroupRecord,
  DuoProvider,
  DuoSyncSnapshot,
  DuoUserRecord,
} from "@/lib/duo/types";

type DuoResponse<T> = {
  response: T;
  metadata?: {
    next_offset?: unknown;
  };
  stat: string;
};

type DuoListAccount = {
  account_id: string;
  api_hostname: string;
  name: string;
};

type DuoUser = {
  user_id: string;
  username: string;
  email?: string;
  realname?: string;
  status: string;
  directory_key?: string;
};

type DuoGroup = {
  group_id: string;
  name: string;
  status: string;
};

type DuoGroupUser = {
  user_id: string;
};

function buildAuthHeader(
  method: string,
  host: string,
  path: string,
  params: URLSearchParams,
  ikey: string,
  skey: string,
): Record<string, string> {
  const date = new Date().toUTCString();
  const canonical = [date, method.toUpperCase(), host.toLowerCase(), path, params.toString()].join("\n");
  const signature = crypto.createHmac("sha1", skey).update(canonical).digest("hex");
  const auth = Buffer.from(`${ikey}:${signature}`).toString("base64");

  return {
    Authorization: `Basic ${auth}`,
    Date: date,
  };
}

async function duoRequestWithCredentials<T>({
  method,
  host,
  path,
  params,
  ikey,
  skey,
}: {
  method: "GET" | "POST";
  host: string;
  path: string;
  params?: Record<string, string | number | undefined>;
  ikey: string;
  skey: string;
}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) {
      search.append(key, String(value));
    }
  }

  search.sort();

  const headers: Record<string, string> = buildAuthHeader(
    method,
    host,
    path,
    search,
    ikey,
    skey,
  );
  const url = new URL(`https://${host}${path}`);
  const init: RequestInit = {
    method,
    headers,
  };

  if (method === "GET") {
    url.search = search.toString();
  } else {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    init.body = search.toString();
  }

  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`Duo request failed: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as DuoResponse<T>;
  if (data.stat !== "OK") {
    throw new Error("Duo response status was not OK.");
  }

  return data;
}

async function duoAccountsRequest<T>({
  method,
  path,
  params,
}: {
  method: "GET" | "POST";
  path: string;
  params?: Record<string, string | number | undefined>;
}) {
  if (!env.duoParentIkey || !env.duoParentSkey || !env.duoParentApiHost) {
    throw new Error("Missing Duo parent Accounts API credentials.");
  }

  return duoRequestWithCredentials<T>({
    method,
    host: env.duoParentApiHost,
    path,
    params,
    ikey: env.duoParentIkey,
    skey: env.duoParentSkey,
  });
}

async function duoChildAdminRequest<T>({
  method,
  host,
  path,
  params,
}: {
  method: "GET" | "POST";
  host: string;
  path: string;
  params?: Record<string, string | number | undefined>;
}) {
  if (!env.duoParentIkey || !env.duoParentSkey) {
    throw new Error("Missing Duo parent Accounts API credentials.");
  }

  return duoRequestWithCredentials<T>({
    method,
    host,
    path,
    params,
    ikey: env.duoParentIkey,
    skey: env.duoParentSkey,
  });
}

async function duoAdminRequest<T>({
  method,
  path,
  params,
}: {
  method: "GET" | "POST";
  path: string;
  params?: Record<string, string | number | undefined>;
}) {
  if (!env.duoAdminIkey || !env.duoAdminSkey || !env.duoAdminApiHost) {
    throw new Error("Missing Duo Admin API credentials.");
  }

  return duoRequestWithCredentials<T>({
    method,
    host: env.duoAdminApiHost,
    path,
    params,
    ikey: env.duoAdminIkey,
    skey: env.duoAdminSkey,
  });
}

async function listChildAccounts() {
  const result = await duoAccountsRequest<DuoListAccount[]>({
    method: "POST",
    path: "/accounts/v1/account/list",
  });

  return result.response;
}

async function listUsers(host: string, accountId?: string) {
  const users: DuoUser[] = [];
  let offset: string | undefined;

  while (true) {
    const request = accountId
      ? duoChildAdminRequest<DuoUser[]>({
          method: "GET",
          host,
          path: "/admin/v1/users",
          params: {
            account_id: accountId,
            limit: 100,
            offset,
          },
        })
      : duoAdminRequest<DuoUser[]>({
          method: "GET",
          path: "/admin/v1/users",
          params: {
            limit: 100,
            offset,
          },
        });

    const result = await request;

    users.push(...result.response);

    const nextOffset = result.metadata?.next_offset;
    if (!nextOffset) {
      break;
    }

    offset = String(nextOffset);
  }

  return users;
}

async function listGroups(host: string, accountId?: string) {
  const result = accountId
    ? await duoChildAdminRequest<DuoGroup[]>({
        method: "GET",
        host,
        path: "/admin/v1/groups",
        params: { account_id: accountId },
      })
    : await duoAdminRequest<DuoGroup[]>({
        method: "GET",
        path: "/admin/v1/groups",
      });

  return result.response;
}

async function listGroupUsers(host: string, groupId: string, accountId?: string) {
  const result = accountId
    ? await duoChildAdminRequest<DuoGroupUser[]>({
        method: "GET",
        host,
        path: `/admin/v2/groups/${groupId}/users`,
        params: { account_id: accountId },
      })
    : await duoAdminRequest<DuoGroupUser[]>({
        method: "GET",
        path: `/admin/v2/groups/${groupId}/users`,
      });

  return result.response;
}

async function modifyUserStatus(host: string, userId: string, status: string, accountId?: string) {
  if (accountId) {
    await duoChildAdminRequest({
      method: "POST",
      host,
      path: `/admin/v1/users/${userId}`,
      params: { account_id: accountId, status },
    });
    return;
  }

  await duoAdminRequest({
    method: "POST",
    path: `/admin/v1/users/${userId}`,
    params: { status },
  });
}

async function modifyGroupStatus(host: string, groupId: string, status: string, accountId?: string) {
  if (accountId) {
    await duoChildAdminRequest({
      method: "POST",
      host,
      path: `/admin/v1/groups/${groupId}`,
      params: { account_id: accountId, status },
    });
    return;
  }

  await duoAdminRequest({
    method: "POST",
    path: `/admin/v1/groups/${groupId}`,
    params: { status },
  });
}

async function trashUserRequest(host: string, userId: string, accountId?: string) {
  if (accountId) {
    await duoChildAdminRequest({
      method: "POST",
      host,
      path: "/admin/v1/users/bulk_send_to_trash",
      params: { account_id: accountId, user_id1: userId },
    });
    return;
  }

  await duoAdminRequest({
    method: "POST",
    path: "/admin/v1/users/bulk_send_to_trash",
    params: { user_id1: userId },
  });
}

export function createLiveDuoProvider(): DuoProvider {
  if (!env.duoParentApiHost) {
    throw new Error("Missing DUO_PARENT_API_HOST.");
  }
  if (!env.duoAdminApiHost) {
    throw new Error("Missing DUO_ADMIN_API_HOST.");
  }

  const adminHost = env.duoAdminApiHost;

  return {
    async fetchSnapshot(): Promise<DuoSyncSnapshot> {
      const childAccounts = await listChildAccounts();

      const accounts: DuoAccountRecord[] = [
        {
          duoAccountId: "master",
          name: "Master Account",
          apiHostname: adminHost,
          isMaster: true,
        },
        ...childAccounts.map((account) => ({
          duoAccountId: account.account_id,
          name: account.name,
          apiHostname: account.api_hostname,
        })),
      ];

      const allUsers: DuoUserRecord[] = [];
      const allGroups: DuoGroupRecord[] = [];

      const accountTargets = [
        { duoAccountId: "master", apiHostname: adminHost, accountId: undefined },
        ...childAccounts.map((account) => ({
          duoAccountId: account.account_id,
          apiHostname: account.api_hostname,
          accountId: account.account_id,
        })),
      ];

      for (const account of accountTargets) {
        const [users, groups] = await Promise.all([
          listUsers(account.apiHostname, account.accountId),
          listGroups(account.apiHostname, account.accountId),
        ]);

        const membershipMap = new Map<string, string[]>();
        for (const group of groups) {
          const members = await listGroupUsers(account.apiHostname, group.group_id, account.accountId);
          allGroups.push({
            duoGroupId: group.group_id,
            accountDuoId: account.duoAccountId,
            name: group.name,
            status: group.status.toLowerCase(),
            members: members.map((member) => member.user_id),
          });

          for (const member of members) {
            const existing = membershipMap.get(member.user_id) ?? [];
            existing.push(group.group_id);
            membershipMap.set(member.user_id, existing);
          }
        }

        allUsers.push(
          ...users.map((user) => ({
            duoUserId: user.user_id,
            accountDuoId: account.duoAccountId,
            username: user.username,
            email: user.email,
            realname: user.realname,
            rawUserStatus: user.status.toLowerCase(),
            directorySource: user.directory_key,
            groups: membershipMap.get(user.user_id) ?? [],
          })),
        );
      }

      return { accounts, groups: allGroups, users: allUsers };
    },
    async clearUserBypass(userId, accountId, apiHost) {
      await modifyUserStatus(apiHost ?? adminHost, userId, "active", accountId);
    },
    async clearGroupBypass(groupId, accountId, apiHost) {
      await modifyGroupStatus(apiHost ?? adminHost, groupId, "active", accountId);
    },
    async trashUser(userId, accountId, apiHost) {
      await trashUserRequest(apiHost ?? adminHost, userId, accountId);
    },
    async clearGroupDisabled(groupId, accountId, apiHost) {
      await modifyGroupStatus(apiHost ?? adminHost, groupId, "active", accountId);
    },
  };
}
