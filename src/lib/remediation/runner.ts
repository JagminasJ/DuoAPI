import { db } from "@/lib/db";
import { REMEDIATION_STATUS, REMEDIATION_TYPE, USER_STATUS } from "@/lib/constants";
import { getDuoProvider } from "@/lib/duo/provider";
import { env } from "@/lib/env";

export async function runRemediation(actionId: string) {
  const provider = getDuoProvider();
  const action = await db.remediationAction.findUnique({
    where: { id: actionId },
    include: {
      account: true,
      targetUser: true,
      targetGroup: true,
    },
  });

  if (!action) {
    throw new Error("Remediation action not found.");
  }

  await db.remediationAction.update({
    where: { id: actionId },
    data: { status: REMEDIATION_STATUS.RUNNING },
  });

  try {
    switch (action.actionType) {
      case REMEDIATION_TYPE.CLEAR_USER_BYPASS:
        if (!action.targetUser) {
          throw new Error("Missing target user.");
        }
        await provider.clearUserBypass(
          action.targetUser.duoUserId,
          action.account.duoAccountId === "master" ? undefined : action.account.duoAccountId,
          action.account.apiHostname,
        );
        await db.user.update({
          where: { id: action.targetUser.id },
          data: {
            rawUserStatus: USER_STATUS.ACTIVE,
            effectiveStatus: USER_STATUS.ACTIVE,
            statusSource: "user",
            statusReason: "Direct user status",
          },
        });
        break;
      case REMEDIATION_TYPE.CLEAR_GROUP_BYPASS:
        if (!action.targetGroup) {
          throw new Error("Missing target group.");
        }
        await provider.clearGroupBypass(
          action.targetGroup.duoGroupId,
          action.account.duoAccountId === "master" ? undefined : action.account.duoAccountId,
          action.account.apiHostname,
        );
        await applyGroupStatus(action.targetGroup.id, USER_STATUS.ACTIVE, "Group bypass cleared");
        break;
      case REMEDIATION_TYPE.TRASH_USER:
        if (!action.targetUser) {
          throw new Error("Missing target user.");
        }
        await provider.trashUser(
          action.targetUser.duoUserId,
          action.account.duoAccountId === "master" ? undefined : action.account.duoAccountId,
          action.account.apiHostname,
        );
        await db.user.delete({
          where: { id: action.targetUser.id },
        });
        break;
      case REMEDIATION_TYPE.CLEAR_GROUP_DISABLED:
        if (!action.targetGroup) {
          throw new Error("Missing target group.");
        }
        await provider.clearGroupDisabled(
          action.targetGroup.duoGroupId,
          action.account.duoAccountId === "master" ? undefined : action.account.duoAccountId,
          action.account.apiHostname,
        );
        await applyGroupStatus(action.targetGroup.id, USER_STATUS.ACTIVE, "Group disabled status cleared");
        break;
      default:
        throw new Error("Unsupported remediation action.");
    }

    await db.remediationAction.update({
      where: { id: actionId },
      data: {
        status: REMEDIATION_STATUS.COMPLETED,
        completedAt: new Date(),
        responsePayloadJson: JSON.stringify({
          mode: env.duoSyncMode,
          result: "completed",
        }),
      },
    });
  } catch (error) {
    await db.remediationAction.update({
      where: { id: actionId },
      data: {
        status: REMEDIATION_STATUS.FAILED,
        completedAt: new Date(),
        responsePayloadJson: JSON.stringify({
          mode: env.duoSyncMode,
          error: error instanceof Error ? error.message : "Unknown remediation error",
        }),
      },
    });

    throw error;
  }
}

async function applyGroupStatus(groupId: string, nextStatus: string, reason: string) {
  await db.group.update({
    where: { id: groupId },
    data: { status: nextStatus },
  });

  const affected = await db.userGroupStatus.findMany({
    where: { groupId },
    include: { user: true },
  });

  for (const membership of affected) {
    await db.user.update({
      where: { id: membership.userId },
      data: {
        effectiveStatus: nextStatus === USER_STATUS.ACTIVE ? membership.user.rawUserStatus : nextStatus,
        statusSource: nextStatus === USER_STATUS.ACTIVE ? "user" : "group",
        statusReason: reason,
      },
    });
  }
}
