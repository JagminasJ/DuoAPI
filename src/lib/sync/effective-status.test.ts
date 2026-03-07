import { describe, expect, it } from "vitest";

import { GROUP_STATUS, USER_STATUS } from "@/lib/constants";
import { computeEffectiveStatus } from "@/lib/sync/effective-status";
import type { DuoGroupRecord, DuoUserRecord } from "@/lib/duo/types";

describe("computeEffectiveStatus", () => {
  const baseUser: DuoUserRecord = {
    duoUserId: "user-1",
    accountDuoId: "account-1",
    username: "operator",
    rawUserStatus: USER_STATUS.ACTIVE,
    groups: [],
  };

  it("keeps direct user status when no group override exists", () => {
    expect(computeEffectiveStatus(baseUser, [])).toEqual({
      effectiveStatus: USER_STATUS.ACTIVE,
      statusSource: "user",
      statusReason: "Direct user status",
    });
  });

  it("applies bypass from a governing group", () => {
    const groups: DuoGroupRecord[] = [
      {
        duoGroupId: "group-bypass",
        accountDuoId: "account-1",
        name: "Temporary bypass",
        status: GROUP_STATUS.BYPASS,
        members: ["user-1"],
      },
    ];

    expect(
      computeEffectiveStatus(
        {
          ...baseUser,
          groups: ["group-bypass"],
        },
        groups,
      ),
    ).toEqual({
      effectiveStatus: USER_STATUS.BYPASS,
      statusSource: "group",
      statusReason: "Inherited from group: Temporary bypass",
    });
  });

  it("prioritizes disabled over bypass when both group statuses exist", () => {
    const groups: DuoGroupRecord[] = [
      {
        duoGroupId: "group-bypass",
        accountDuoId: "account-1",
        name: "Temporary bypass",
        status: GROUP_STATUS.BYPASS,
        members: ["user-1"],
      },
      {
        duoGroupId: "group-disabled",
        accountDuoId: "account-1",
        name: "Disabled",
        status: GROUP_STATUS.DISABLED,
        members: ["user-1"],
      },
    ];

    expect(
      computeEffectiveStatus(
        {
          ...baseUser,
          groups: ["group-bypass", "group-disabled"],
        },
        groups,
      ),
    ).toEqual({
      effectiveStatus: USER_STATUS.DISABLED,
      statusSource: "group",
      statusReason: "Inherited from group: Disabled",
    });
  });
});
