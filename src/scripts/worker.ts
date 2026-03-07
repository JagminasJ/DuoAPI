import { randomUUID } from "node:crypto";

import { QUEUE_JOB_TYPE } from "@/lib/constants";
import { claimNextJob, completeJob, failJob, parseJobPayload } from "@/lib/queue";
import { runRemediation } from "@/lib/remediation/runner";
import { runSync } from "@/lib/sync/runner";

async function processOnce() {
  const workerId = `worker-${randomUUID()}`;
  const job = await claimNextJob(workerId);
  if (!job) {
    return false;
  }

  try {
    if (job.jobType === QUEUE_JOB_TYPE.SYNC) {
      const payload = parseJobPayload<{ triggerType: "scheduled" | "manual" | "retry"; requestedByUserId?: string }>(
        job.payloadJson,
      );
      await runSync(payload);
    } else if (job.jobType === QUEUE_JOB_TYPE.REMEDIATION) {
      const payload = parseJobPayload<{ actionId: string }>(job.payloadJson);
      await runRemediation(payload.actionId);
    } else {
      throw new Error(`Unsupported job type: ${job.jobType}`);
    }

    await completeJob(job.id);
    return true;
  } catch (error) {
    await failJob(job.id, error instanceof Error ? error.message : "Unknown worker error");
    throw error;
  }
}

async function main() {
  const loop = process.env.WORKER_LOOP !== "false";

  do {
    const processed = await processOnce();
    if (!loop) {
      break;
    }

    if (!processed) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  } while (true);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
