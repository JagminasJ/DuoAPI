import { db } from "@/lib/db";

export async function getOverviewStats() {
  const [accounts, users, bypassUsers, disabledUsers, latestRun] = await Promise.all([
    db.account.count({ where: { active: true } }),
    db.user.count(),
    db.user.count({ where: { effectiveStatus: "bypass" } }),
    db.user.count({ where: { effectiveStatus: "disabled" } }),
    db.syncRun.findFirst({ orderBy: { createdAt: "desc" } }),
  ]);

  return {
    accounts,
    users,
    bypassUsers,
    disabledUsers,
    latestRun,
  };
}

export async function getAccountsWithUsers() {
  return db.account.findMany({
    orderBy: [{ isMaster: "desc" }, { name: "asc" }],
    include: {
      users: {
        orderBy: [{ effectiveStatus: "desc" }, { username: "asc" }],
      },
      groups: {
        orderBy: { name: "asc" },
      },
    },
  });
}

export async function getExceptions(filters?: { status?: string; source?: string; search?: string }) {
  return db.user.findMany({
    where: {
      effectiveStatus: filters?.status ? filters.status : { in: ["bypass", "disabled"] },
      statusSource: filters?.source ?? undefined,
      OR: filters?.search
        ? [
            { username: { contains: filters.search } },
            { email: { contains: filters.search } },
            { realname: { contains: filters.search } },
          ]
        : undefined,
    },
    include: {
      account: true,
      groupStatuses: {
        include: {
          group: true,
        },
      },
    },
    orderBy: [{ effectiveStatus: "desc" }, { username: "asc" }],
  });
}

export async function getSyncRuns() {
  return db.syncRun.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      accountStats: {
        include: {
          account: true,
        },
      },
    },
  });
}

export async function getAuditLog() {
  return db.remediationAction.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      account: true,
      targetUser: true,
      targetGroup: true,
    },
  });
}
