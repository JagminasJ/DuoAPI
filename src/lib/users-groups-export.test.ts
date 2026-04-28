import { describe, expect, it } from "vitest";

import {
  buildUsersGroupsExportFilename,
  buildUsersGroupsXls,
  parseUsersGroupsExportScope,
} from "@/lib/users-groups-export";
import type { UsersGroupsInventory } from "@/lib/users-groups";

const inventory: UsersGroupsInventory = {
  parentAccount: {
    id: "parent",
    duoAccountId: "parent-duo",
    name: "Version2llc",
    apiHostname: "api-parent.duo.test",
    userCount: 1,
    groupCount: 1,
    groups: [
      {
        id: "group-1",
        duoGroupId: "duo-group-1",
        name: "Finance & Ops",
        status: "active",
        userCount: 1,
        users: [
          {
            id: "user-1",
            duoUserId: "duo-user-1",
            username: "alex",
            email: "alex@example.com",
            realname: "Alex Admin",
            rawUserStatus: "active",
            effectiveStatus: "active",
            statusSource: "user",
          },
        ],
      },
    ],
  },
  subaccounts: [
    {
      id: "account-1",
      duoAccountId: "duo-account-1",
      name: "Client One",
      apiHostname: "api-child.duo.test",
      isMaster: false,
      userCount: 1,
      users: [
        {
          id: "user-2",
          duoUserId: "duo-user-2",
          username: "taylor",
          email: null,
          realname: "Taylor Tech",
          rawUserStatus: "bypass",
          effectiveStatus: "bypass",
          statusSource: "group",
        },
      ],
    },
  ],
  totalSubaccountUsers: 1,
};

describe("users and groups exports", () => {
  it("builds a parent groups workbook with summary and users sheets", () => {
    const workbook = buildUsersGroupsXls({ inventory, scope: "parent-groups" });

    expect(workbook).toContain('Worksheet ss:Name="Parent Groups"');
    expect(workbook).toContain('Worksheet ss:Name="Users"');
    expect(workbook).toContain("Finance &amp; Ops");
    expect(workbook).toContain("alex@example.com");
  });

  it("builds a single subaccount workbook", () => {
    const workbook = buildUsersGroupsXls({
      inventory,
      scope: "account",
      id: "account-1",
    });

    expect(workbook).toContain('Worksheet ss:Name="Subaccounts"');
    expect(workbook).toContain("Client One");
    expect(workbook).toContain("Taylor Tech");
  });

  it("rejects unknown export scopes", () => {
    expect(() => parseUsersGroupsExportScope("unknown")).toThrow(
      "Unsupported users and groups export scope.",
    );
  });

  it("creates a stable xls filename", () => {
    expect(buildUsersGroupsExportFilename("group", "Finance & Ops")).toMatch(
      /^duo-users-groups-group-Finance-Ops-\d{8}\.xls$/,
    );
  });
});
