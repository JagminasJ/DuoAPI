import { GROUP_STATUS, USER_STATUS } from "@/lib/constants";
import type { DuoGroupRecord, DuoUserRecord } from "@/lib/duo/types";

export function computeEffectiveStatus(user: DuoUserRecord, groups: DuoGroupRecord[]) {
  const userGroups = groups.filter((group) => user.groups.includes(group.duoGroupId));
  const disabledGroup = userGroups.find((group) => group.status === GROUP_STATUS.DISABLED);
  if (disabledGroup) {
    return {
      effectiveStatus: USER_STATUS.DISABLED,
      statusSource: "group",
      statusReason: `Inherited from group: ${disabledGroup.name}`,
    };
  }

  const bypassGroup = userGroups.find((group) => group.status === GROUP_STATUS.BYPASS);
  if (bypassGroup) {
    return {
      effectiveStatus: USER_STATUS.BYPASS,
      statusSource: "group",
      statusReason: `Inherited from group: ${bypassGroup.name}`,
    };
  }

  return {
    effectiveStatus: user.rawUserStatus,
    statusSource: "user",
    statusReason: "Direct user status",
  };
}
