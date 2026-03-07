import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LoginForm } from "@/components/dashboard/login-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600">
            Duo Operations
          </p>
          <CardTitle>Sign in</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-500">
            Release 1 uses internal development credentials. Microsoft Entra is scaffolded and can be
            enabled once tenant-side setup is ready.
          </p>
          <LoginForm />
          <p className="text-xs text-slate-400">Duo mode: {env.duoSyncMode}</p>
        </CardContent>
      </Card>
    </div>
  );
}
