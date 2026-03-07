export type DuoAccountRecord = {
  duoAccountId: string;
  name: string;
  apiHostname: string;
  isMaster?: boolean;
};

export type DuoGroupRecord = {
  duoGroupId: string;
  accountDuoId: string;
  name: string;
  status: string;
  members: string[];
};

export type DuoUserRecord = {
  duoUserId: string;
  accountDuoId: string;
  username: string;
  email?: string;
  realname?: string;
  rawUserStatus: string;
  directorySource?: string;
  groups: string[];
};

export type DuoSyncSnapshot = {
  accounts: DuoAccountRecord[];
  groups: DuoGroupRecord[];
  users: DuoUserRecord[];
};

export type DuoProvider = {
  fetchSnapshot(): Promise<DuoSyncSnapshot>;
  clearUserBypass(userId: string, accountId?: string, apiHost?: string): Promise<void>;
  clearGroupBypass(groupId: string, accountId?: string, apiHost?: string): Promise<void>;
  trashUser(userId: string, accountId?: string, apiHost?: string): Promise<void>;
  clearGroupDisabled(groupId: string, accountId?: string, apiHost?: string): Promise<void>;
};
