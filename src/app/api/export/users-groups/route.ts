import { auth } from "@/auth";
import {
  buildUsersGroupsExportFilename,
  buildUsersGroupsXls,
  parseUsersGroupsExportScope,
} from "@/lib/users-groups-export";
import { getUsersGroupsInventory } from "@/lib/users-groups";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(request.url);

  try {
    const scope = parseUsersGroupsExportScope(searchParams.get("scope"));
    const id = searchParams.get("id");
    const inventory = await getUsersGroupsInventory();
    const workbook = buildUsersGroupsXls({ inventory, scope, id });
    const filename = buildUsersGroupsExportFilename(scope, id);

    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename=${filename}`,
      },
    });
  } catch (error) {
    return new Response(
      error instanceof Error ? error.message : "Export failed.",
      {
        status: 400,
      },
    );
  }
}
