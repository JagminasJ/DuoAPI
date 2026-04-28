import type {
  InventoryAccount,
  InventoryGroup,
  InventoryUser,
  UsersGroupsInventory,
} from "@/lib/users-groups";

export type ExportScope = "parent-groups" | "subaccounts" | "group" | "account";

const EXPORT_SCOPES = new Set<ExportScope>([
  "parent-groups",
  "subaccounts",
  "group",
  "account",
]);

type Sheet = {
  name: string;
  rows: Array<Array<string | number | boolean | null | undefined>>;
};

export function buildUsersGroupsXls({
  inventory,
  scope,
  id,
}: {
  inventory: UsersGroupsInventory;
  scope: ExportScope;
  id?: string | null;
}) {
  const sheets: Sheet[] = [];

  if (scope === "parent-groups") {
    const groups = inventory.parentAccount?.groups ?? [];
    sheets.push(parentGroupsSheet(groups));
    sheets.push(groupUsersSheet(groups));
  } else if (scope === "subaccounts") {
    sheets.push(subaccountsSheet(inventory.subaccounts));
    sheets.push(accountUsersSheet(inventory.subaccounts));
  } else if (scope === "group") {
    const group = findGroup(inventory, id);
    sheets.push(parentGroupsSheet([group]));
    sheets.push(groupUsersSheet([group]));
  } else if (scope === "account") {
    const account = findAccount(inventory, id);
    sheets.push(subaccountsSheet([account]));
    sheets.push(accountUsersSheet([account]));
  } else {
    throw new Error("Unsupported users and groups export scope.");
  }

  return workbookXml(sheets);
}

export function buildUsersGroupsExportFilename(
  scope: string,
  id?: string | null,
) {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = id ? `-${safeFilenamePart(id)}` : "";
  return `duo-users-groups-${safeFilenamePart(scope)}${suffix}-${date}.xls`;
}

export function parseUsersGroupsExportScope(scope: string | null): ExportScope {
  if (scope && EXPORT_SCOPES.has(scope as ExportScope)) {
    return scope as ExportScope;
  }

  throw new Error("Unsupported users and groups export scope.");
}

function findGroup(inventory: UsersGroupsInventory, id?: string | null) {
  const group = inventory.parentAccount?.groups.find(
    (entry) => entry.id === id || entry.duoGroupId === id,
  );
  if (!group) {
    throw new Error("Requested group was not found.");
  }
  return group;
}

function findAccount(inventory: UsersGroupsInventory, id?: string | null) {
  const account = inventory.subaccounts.find(
    (entry) => entry.id === id || entry.duoAccountId === id,
  );
  if (!account) {
    throw new Error("Requested account was not found.");
  }
  return account;
}

function parentGroupsSheet(groups: InventoryGroup[]): Sheet {
  return {
    name: "Parent Groups",
    rows: [
      ["Group Name", "Duo Group ID", "Status", "User Count"],
      ...groups.map((group) => [
        group.name,
        group.duoGroupId,
        group.status,
        group.userCount,
      ]),
    ],
  };
}

function subaccountsSheet(accounts: InventoryAccount[]): Sheet {
  return {
    name: "Subaccounts",
    rows: [
      ["Account Name", "Duo Account ID", "API Hostname", "User Count"],
      ...accounts.map((account) => [
        account.name,
        account.duoAccountId,
        account.apiHostname,
        account.userCount,
      ]),
    ],
  };
}

function groupUsersSheet(groups: InventoryGroup[]): Sheet {
  return {
    name: "Users",
    rows: [
      [
        "Group Name",
        "Duo Group ID",
        "Username",
        "Email",
        "Real Name",
        "Raw Status",
        "Effective Status",
        "Status Source",
        "Duo User ID",
      ],
      ...groups.flatMap((group) =>
        group.users.map((user) => [
          group.name,
          group.duoGroupId,
          ...userColumns(user),
        ]),
      ),
    ],
  };
}

function accountUsersSheet(accounts: InventoryAccount[]): Sheet {
  return {
    name: "Users",
    rows: [
      [
        "Account Name",
        "Duo Account ID",
        "Username",
        "Email",
        "Real Name",
        "Raw Status",
        "Effective Status",
        "Status Source",
        "Duo User ID",
      ],
      ...accounts.flatMap((account) =>
        account.users.map((user) => [
          account.name,
          account.duoAccountId,
          ...userColumns(user),
        ]),
      ),
    ],
  };
}

function userColumns(user: InventoryUser) {
  return [
    user.username,
    user.email ?? "",
    user.realname ?? "",
    user.rawUserStatus,
    user.effectiveStatus,
    user.statusSource,
    user.duoUserId,
  ];
}

function workbookXml(sheets: Sheet[]) {
  return `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="header"><Font ss:Bold="1"/><Interior ss:Color="#E2E8F0" ss:Pattern="Solid"/></Style>
 </Styles>
 ${sheets.map(sheetXml).join("")}
</Workbook>`;
}

function sheetXml(sheet: Sheet) {
  return `<Worksheet ss:Name="${xmlAttr(sheet.name)}"><Table>${sheet.rows
    .map(rowXml)
    .join("")}</Table></Worksheet>`;
}

function rowXml(
  row: Array<string | number | boolean | null | undefined>,
  index: number,
) {
  const style = index === 0 ? ' ss:StyleID="header"' : "";
  return `<Row${style}>${row.map(cellXml).join("")}</Row>`;
}

function cellXml(value: string | number | boolean | null | undefined) {
  const normalized = value ?? "";
  const isNumber = typeof normalized === "number";
  const type = isNumber ? "Number" : "String";
  return `<Cell><Data ss:Type="${type}">${xmlText(String(normalized))}</Data></Cell>`;
}

function xmlText(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function xmlAttr(value: string) {
  return xmlText(value).replaceAll('"', "&quot;");
}

function safeFilenamePart(value: string) {
  return value
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
