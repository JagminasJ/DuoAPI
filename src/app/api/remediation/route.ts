import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import { QUEUE_JOB_TYPE, REMEDIATION_STATUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { enqueueJob } from "@/lib/queue";

const schema = z.object({
  actionType: z.string().min(1),
  accountId: z.string().min(1),
  targetUserId: z.string().optional(),
  targetGroupId: z.string().optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const action = await db.remediationAction.create({
    data: {
      actionType: parsed.data.actionType,
      status: REMEDIATION_STATUS.PENDING,
      requestedByUserId: session.user.id,
      accountId: parsed.data.accountId,
      targetUserId: parsed.data.targetUserId,
      targetGroupId: parsed.data.targetGroupId,
      requestPayloadJson: JSON.stringify(parsed.data),
    },
  });

  const job = await enqueueJob(QUEUE_JOB_TYPE.REMEDIATION, {
    actionId: action.id,
  });

  await db.remediationAction.update({
    where: { id: action.id },
    data: { queueJobId: job.id },
  });

  return NextResponse.json({ actionId: action.id, jobId: job.id });
}
