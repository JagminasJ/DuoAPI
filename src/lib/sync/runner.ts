import { db } from "@/lib/db";
import { getDuoProvider } from "@/lib/duo/provider";
import type { DuoSyncSnapshot } from "@/lib/duo/types";
import { computeEffectiveStatus } from "@/lib/sync/effective-status";

export async function runSync({
  triggerType,
  requestedByUserId,
}: {
  triggerType: "scheduled" | "manual" | "retry";
  requestedByUserId?: string;
}) {
  const syncRun = await db.syncRun.create({
    data: {
      triggerType,
      status: "running",
      requestedByUserId,
      startedAt: new Date(),
    },
  });

  try {
    const snapshot = await getDuoProvider().fetchSnapshot();
    await persistSnapshot(syncRun.id, snapshot);

    await db.syncRun.update({
      where: { id: syncRun.id },
      data: {
        status: "completed",
        finishedAt: new Date(),
      },
    });

    return syncRun.id;
  } catch (error) {
    await db.syncRun.update({
      where: { id: syncRun.id },
      data: {
        status: "failed",
        finishedAt: new Date(),
        errorSummary: error instanceof Error ? error.message : "Unknown sync failure",
      },
    });

    throw error;
  }
}

async function persistSnapshot(syncRunId: string, snapshot: DuoSyncSnapshot) {
  const snapshotAccountIds = new Set(snapshot.accounts.map((account) => account.duoAccountId));
  const accountMap = new Map<string, string>();
  const groupMap = new Map<string, string>();
  const userMap = new Map<string, string>();

  for (const account of snapshot.accounts) {
    const row = await db.account.upsert({
      where: { duoAccountId: account.duoAccountId },
      update: {
        name: account.name,
        apiHostname: account.apiHostname,
        isMaster: account.isMaster ?? false,
        active: true,
        lastDiscoveredAt: new Date(),
      },
      create: {
        duoAccountId: account.duoAccountId,
        name: account.name,
        apiHostname: account.apiHostname,
        isMaster: account.isMaster ?? false,
        active: true,
        lastDiscoveredAt: new Date(),
      },
    });

    accountMap.set(account.duoAccountId, row.id);
  }

  await db.account.deleteMany({
    where: {
      duoAccountId: {
        notIn: Array.from(snapshotAccountIds),
      },
    },
  });

  for (const group of snapshot.groups) {
    const accountId = accountMap.get(group.accountDuoId);
    if (!accountId) {
      continue;
    }

    const row = await db.group.upsert({
      where: {
        accountId_duoGroupId: {
          accountId,
          duoGroupId: group.duoGroupId,
        },
      },
      update: {
        name: group.name,
        status: group.status,
      },
      create: {
        accountId,
        duoGroupId: group.duoGroupId,
        name: group.name,
        status: group.status,
      },
    });

    groupMap.set(group.duoGroupId, row.id);
  }

  for (const [duoAccountId, accountId] of accountMap.entries()) {
    const validGroupIds = snapshot.groups
      .filter((group) => group.accountDuoId === duoAccountId)
      .map((group) => group.duoGroupId);

    await db.group.deleteMany({
      where: {
        accountId,
        duoGroupId: {
          notIn: validGroupIds.length > 0 ? validGroupIds : ["__none__"],
        },
      },
    });
  }

  for (const user of snapshot.users) {
    const accountId = accountMap.get(user.accountDuoId);
    if (!accountId) {
      continue;
    }

    const accountGroups = snapshot.groups.filter((group) => group.accountDuoId === user.accountDuoId);
    const computed = computeEffectiveStatus(user, accountGroups);

    const row = await db.user.upsert({
      where: {
        accountId_duoUserId: {
          accountId,
          duoUserId: user.duoUserId,
        },
      },
      update: {
        username: user.username,
        email: user.email,
        realname: user.realname,
        rawUserStatus: user.rawUserStatus,
        effectiveStatus: computed.effectiveStatus,
        statusSource: computed.statusSource,
        statusReason: computed.statusReason,
        directorySource: user.directorySource,
        lastSeenAt: new Date(),
      },
      create: {
        accountId,
        duoUserId: user.duoUserId,
        username: user.username,
        email: user.email,
        realname: user.realname,
        rawUserStatus: user.rawUserStatus,
        effectiveStatus: computed.effectiveStatus,
        statusSource: computed.statusSource,
        statusReason: computed.statusReason,
        directorySource: user.directorySource,
        lastSeenAt: new Date(),
      },
    });

    userMap.set(user.duoUserId, row.id);

    await db.userStatusSnapshot.create({
      data: {
        syncRunId,
        accountId,
        userId: row.id,
        rawUserStatus: user.rawUserStatus,
        effectiveStatus: computed.effectiveStatus,
        statusSource: computed.statusSource,
        statusReason: computed.statusReason,
      },
    });
  }

  for (const [duoAccountId, accountId] of accountMap.entries()) {
    const validUserIds = snapshot.users
      .filter((user) => user.accountDuoId === duoAccountId)
      .map((user) => user.duoUserId);

    await db.user.deleteMany({
      where: {
        accountId,
        duoUserId: {
          notIn: validUserIds.length > 0 ? validUserIds : ["__none__"],
        },
      },
    });
  }

  await db.userGroupStatus.deleteMany();

  for (const user of snapshot.users) {
    const userId = userMap.get(user.duoUserId);
    if (!userId) {
      continue;
    }

    for (const duoGroupId of user.groups) {
      const groupId = groupMap.get(duoGroupId);
      const group = snapshot.groups.find((entry) => entry.duoGroupId === duoGroupId);
      if (!groupId || !group) {
        continue;
      }

      await db.userGroupStatus.create({
        data: {
          userId,
          groupId,
          groupStatus: group.status,
        },
      });
    }
  }

  for (const account of snapshot.accounts) {
    const accountId = accountMap.get(account.duoAccountId);
    if (!accountId) {
      continue;
    }

    const users = await db.user.findMany({
      where: { accountId },
      select: { effectiveStatus: true, statusSource: true },
    });

    const totalUsers = users.length;
    const bypassUsers = users.filter((user) => user.effectiveStatus === "bypass").length;
    const disabledUsers = users.filter((user) => user.effectiveStatus === "disabled").length;
    const activeUsers = users.filter((user) => user.effectiveStatus === "active").length;
    const groupBypassUsers = users.filter(
      (user) => user.effectiveStatus === "bypass" && user.statusSource === "group",
    ).length;
    const groupDisabledUsers = users.filter(
      (user) => user.effectiveStatus === "disabled" && user.statusSource === "group",
    ).length;

    await db.syncRunAccount.upsert({
      where: {
        syncRunId_accountId: {
          syncRunId,
          accountId,
        },
      },
      update: {
        status: "completed",
        totalUsers,
        activeUsers,
        bypassUsers,
        disabledUsers,
        groupBypassUsers,
        groupDisabledUsers,
      },
      create: {
        syncRunId,
        accountId,
        status: "completed",
        totalUsers,
        activeUsers,
        bypassUsers,
        disabledUsers,
        groupBypassUsers,
        groupDisabledUsers,
      },
    });
  }
}
