import { GROUP_STATUS, USER_STATUS } from "@/lib/constants";
import type { DuoSyncSnapshot } from "@/lib/duo/types";

export function getMockSnapshot(): DuoSyncSnapshot {
  return {
    accounts: [
      {
        duoAccountId: "master-001",
        name: "Master Account",
        apiHostname: "api-master.mock.duosecurity.test",
        isMaster: true,
      },
      {
        duoAccountId: "child-101",
        name: "Client Alpha",
        apiHostname: "api-alpha.mock.duosecurity.test",
      },
      {
        duoAccountId: "child-202",
        name: "Client Bravo",
        apiHostname: "api-bravo.mock.duosecurity.test",
      },
    ],
    groups: [
      {
        duoGroupId: "grp-alpha-bypass",
        accountDuoId: "child-101",
        name: "Alpha Temporary Bypass",
        status: GROUP_STATUS.BYPASS,
        members: ["usr-alpha-02"],
      },
      {
        duoGroupId: "grp-bravo-disabled",
        accountDuoId: "child-202",
        name: "Bravo Disabled Users",
        status: GROUP_STATUS.DISABLED,
        members: ["usr-bravo-03"],
      },
      {
        duoGroupId: "grp-master-standard",
        accountDuoId: "master-001",
        name: "Master Standard Users",
        status: GROUP_STATUS.ACTIVE,
        members: ["usr-master-01", "usr-master-02"],
      },
    ],
    users: [
      {
        duoUserId: "usr-master-01",
        accountDuoId: "master-001",
        username: "alex.admin",
        email: "alex.admin@example.com",
        realname: "Alex Admin",
        rawUserStatus: USER_STATUS.ACTIVE,
        groups: ["grp-master-standard"],
      },
      {
        duoUserId: "usr-master-02",
        accountDuoId: "master-001",
        username: "jamie.disabled",
        email: "jamie.disabled@example.com",
        realname: "Jamie Disabled",
        rawUserStatus: USER_STATUS.DISABLED,
        groups: ["grp-master-standard"],
      },
      {
        duoUserId: "usr-alpha-01",
        accountDuoId: "child-101",
        username: "taylor.active",
        email: "taylor.active@example.com",
        realname: "Taylor Active",
        rawUserStatus: USER_STATUS.ACTIVE,
        groups: [],
      },
      {
        duoUserId: "usr-alpha-02",
        accountDuoId: "child-101",
        username: "morgan.bypass",
        email: "morgan.bypass@example.com",
        realname: "Morgan Bypass",
        rawUserStatus: USER_STATUS.ACTIVE,
        groups: ["grp-alpha-bypass"],
      },
      {
        duoUserId: "usr-bravo-03",
        accountDuoId: "child-202",
        username: "casey.groupdisabled",
        email: "casey.groupdisabled@example.com",
        realname: "Casey Group Disabled",
        rawUserStatus: USER_STATUS.ACTIVE,
        groups: ["grp-bravo-disabled"],
      },
      {
        duoUserId: "usr-bravo-04",
        accountDuoId: "child-202",
        username: "riley.bypassdirect",
        email: "riley.bypassdirect@example.com",
        realname: "Riley Direct Bypass",
        rawUserStatus: USER_STATUS.BYPASS,
        groups: [],
      },
    ],
  };
}
