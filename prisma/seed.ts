import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { getMockSnapshot } from "@/lib/duo/mock-data";
import { computeEffectiveStatus } from "@/lib/sync/effective-status";

async function main() {
  await db.userGroupStatus.deleteMany();
  await db.userStatusSnapshot.deleteMany();
  await db.syncRunAccount.deleteMany();
  await db.syncRun.deleteMany();
  await db.remediationAction.deleteMany();
  await db.queueJob.deleteMany();
  await db.user.deleteMany();
  await db.group.deleteMany();
  await db.account.deleteMany();
  await db.appUser.deleteMany();

  const passwordHash = await hashPassword("password123");
  await db.appUser.create({
    data: {
      email: "admin@example.com",
      name: "Internal Admin",
      passwordHash,
      role: "admin",
    },
  });

  const snapshot = getMockSnapshot();
  const syncRun = await db.syncRun.create({
    data: {
      triggerType: "scheduled",
      status: "completed",
      startedAt: new Date(),
      finishedAt: new Date(),
    },
  });

  const accountIdMap = new Map<string, string>();
  const groupIdMap = new Map<string, string>();

  for (const account of snapshot.accounts) {
    const created = await db.account.create({
      data: {
        duoAccountId: account.duoAccountId,
        name: account.name,
        apiHostname: account.apiHostname,
        isMaster: account.isMaster ?? false,
        lastDiscoveredAt: new Date(),
      },
    });
    accountIdMap.set(account.duoAccountId, created.id);
  }

  for (const group of snapshot.groups) {
    const accountId = accountIdMap.get(group.accountDuoId);
    if (!accountId) {
      continue;
    }

    const created = await db.group.create({
      data: {
        accountId,
        duoGroupId: group.duoGroupId,
        name: group.name,
        status: group.status,
      },
    });
    groupIdMap.set(group.duoGroupId, created.id);
  }

  for (const user of snapshot.users) {
    const accountId = accountIdMap.get(user.accountDuoId);
    if (!accountId) {
      continue;
    }

    const accountGroups = snapshot.groups.filter((group) => group.accountDuoId === user.accountDuoId);
    const computed = computeEffectiveStatus(user, accountGroups);

    const created = await db.user.create({
      data: {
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

    for (const groupId of user.groups) {
      const mappedGroupId = groupIdMap.get(groupId);
      const group = snapshot.groups.find((entry) => entry.duoGroupId === groupId);
      if (!mappedGroupId || !group) {
        continue;
      }

      await db.userGroupStatus.create({
        data: {
          userId: created.id,
          groupId: mappedGroupId,
          groupStatus: group.status,
        },
      });
    }

    await db.userStatusSnapshot.create({
      data: {
        syncRunId: syncRun.id,
        accountId,
        userId: created.id,
        rawUserStatus: user.rawUserStatus,
        effectiveStatus: computed.effectiveStatus,
        statusSource: computed.statusSource,
        statusReason: computed.statusReason,
      },
    });
  }

  const accounts = await db.account.findMany({
    include: { users: true },
  });

  for (const account of accounts) {
    const stats = {
      totalUsers: account.users.length,
      activeUsers: account.users.filter((user) => user.effectiveStatus === "active").length,
      bypassUsers: account.users.filter((user) => user.effectiveStatus === "bypass").length,
      disabledUsers: account.users.filter((user) => user.effectiveStatus === "disabled").length,
      groupBypassUsers: account.users.filter(
        (user) => user.effectiveStatus === "bypass" && user.statusSource === "group",
      ).length,
      groupDisabledUsers: account.users.filter(
        (user) => user.effectiveStatus === "disabled" && user.statusSource === "group",
      ).length,
    };

    await db.syncRunAccount.create({
      data: {
        syncRunId: syncRun.id,
        accountId: account.id,
        status: "completed",
        ...stats,
      },
    });
  }
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
