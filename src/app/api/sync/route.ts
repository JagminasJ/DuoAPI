import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { QUEUE_JOB_TYPE } from "@/lib/constants";
import { enqueueJob } from "@/lib/queue";

export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const job = await enqueueJob(QUEUE_JOB_TYPE.SYNC, {
    triggerType: "manual",
    requestedByUserId: session.user.id,
  });

  return NextResponse.json({ jobId: job.id });
}
