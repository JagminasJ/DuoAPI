import { auth } from "@/auth";
import { getExceptions } from "@/lib/dashboard";

function csvEscape(value: string | null | undefined) {
  const normalized = value ?? "";
  return `"${normalized.replaceAll("\"", "\"\"")}"`;
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rows = await getExceptions({
    status: searchParams.get("status") ?? undefined,
    source: searchParams.get("source") ?? undefined,
    search: searchParams.get("search") ?? undefined,
  });

  const csv = [
    ["Account", "Username", "Email", "Real Name", "Raw Status", "Effective Status", "Status Source", "Status Reason"]
      .map(csvEscape)
      .join(","),
    ...rows.map((row) =>
      [
        row.account.name,
        row.username,
        row.email,
        row.realname,
        row.rawUserStatus,
        row.effectiveStatus,
        row.statusSource,
        row.statusReason,
      ]
        .map(csvEscape)
        .join(","),
    ),
  ].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=duo-exceptions.csv",
    },
  });
}
