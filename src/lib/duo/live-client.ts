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

async function duoRequest<T>({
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
    throw new Error("Missing Duo parent integration credentials.");
  }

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
    env.duoParentIkey,
    env.duoParentSkey,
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

async function listChildAccounts() {
  const host = env.duoParentApiHost;
  if (!host) {
    throw new Error("Missing DUO_PARENT_API_HOST.");
  }

  const result = await duoRequest<DuoListAccount[]>({
    method: "POST",
    host,
    path: "/accounts/v1/account/list",
  });

  return result.response;
}

async function listUsers(host: string, accountId?: string) {
  const users: DuoUser[] = [];
  let offset: string | undefined;

  while (true) {
    const result = await duoRequest<DuoUser[]>({
      method: "GET",
      host,
      path: "/admin/v1/users",
      params: {
        account_id: accountId,
        limit: 100,
        offset,
      },
    });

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
  const result = await duoRequest<DuoGroup[]>({
    method: "GET",
    host,
    path: "/admin/v1/groups",
    params: { account_id: accountId },
  });

  return result.response;
}

async function listGroupUsers(host: string, groupId: string, accountId?: string) {
  const result = await duoRequest<DuoGroupUser[]>({
    method: "GET",
    host,
    path: `/admin/v2/groups/${groupId}/users`,
    params: { account_id: accountId },
  });

  return result.response;
}

async function modifyUserStatus(host: string, userId: string, status: string, accountId?: string) {
  await duoRequest({
    method: "POST",
    host,
    path: `/admin/v1/users/${userId}`,
    params: { account_id: accountId, status },
  });
}

async function modifyGroupStatus(host: string, groupId: string, status: string, accountId?: string) {
  await duoRequest({
    method: "POST",
    host,
    path: `/admin/v1/groups/${groupId}`,
    params: { account_id: accountId, status },
  });
}

async function trashUserRequest(host: string, userId: string, accountId?: string) {
  await duoRequest({
    method: "POST",
    host,
    path: "/admin/v1/users/bulk_send_to_trash",
    params: { account_id: accountId, user_id1: userId },
  });
}

export function createLiveDuoProvider(): DuoProvider {
  const host = env.duoParentApiHost;
  if (!host) {
    throw new Error("Missing DUO_PARENT_API_HOST.");
  }

  return {
    async fetchSnapshot(): Promise<DuoSyncSnapshot> {
      const childAccounts = await listChildAccounts();

      const accounts: DuoAccountRecord[] = [
        {
          duoAccountId: "master",
          name: "Master Account",
          apiHostname: host,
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
        { duoAccountId: "master", apiHostname: host, accountId: undefined },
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
    async clearUserBypass(userId) {
      await modifyUserStatus(host, userId, "active");
    },
    async clearGroupBypass(groupId) {
      await modifyGroupStatus(host, groupId, "active");
    },
    async trashUser(userId) {
      await trashUserRequest(host, userId);
    },
    async clearGroupDisabled(groupId) {
      await modifyGroupStatus(host, groupId, "active");
    },
  };
}
