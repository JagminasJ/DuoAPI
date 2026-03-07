import { startOfDay } from "date-fns";
import { toZonedTime } from "date-fns-tz";

import { QUEUE_JOB_TYPE } from "@/lib/constants";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { enqueueJob } from "@/lib/queue";

async function main() {
  const now = new Date();
  const localNow = toZonedTime(now, env.appTimezone);

  if (localNow.getHours() < 17) {
    return;
  }

  const localDayStart = startOfDay(localNow);
  const existing = await db.queueJob.findFirst({
    where: {
      jobType: QUEUE_JOB_TYPE.SYNC,
      payloadJson: {
        contains: "\"triggerType\":\"scheduled\"",
      },
      createdAt: {
        gte: localDayStart,
      },
    },
  });

  if (existing) {
    return;
  }

  await enqueueJob(QUEUE_JOB_TYPE.SYNC, {
    triggerType: "scheduled",
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
