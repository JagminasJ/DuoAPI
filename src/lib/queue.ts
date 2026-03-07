import { db } from "@/lib/db";

import { QUEUE_STATUS } from "@/lib/constants";

type QueuePayload = Record<string, unknown>;

export async function enqueueJob(jobType: string, payload: QueuePayload, runAfter = new Date()) {
  return db.queueJob.create({
    data: {
      jobType,
      status: QUEUE_STATUS.PENDING,
      payloadJson: JSON.stringify(payload),
      runAfter,
    },
  });
}

export async function claimNextJob(workerId: string) {
  const now = new Date();
  const nextJob = await db.queueJob.findFirst({
    where: {
      status: QUEUE_STATUS.PENDING,
      runAfter: { lte: now },
    },
    orderBy: [{ runAfter: "asc" }, { createdAt: "asc" }],
  });

  if (!nextJob) {
    return null;
  }

  return db.queueJob.update({
    where: { id: nextJob.id },
    data: {
      status: QUEUE_STATUS.RUNNING,
      lockedAt: now,
      lockedBy: workerId,
      attemptCount: { increment: 1 },
    },
  });
}

export async function completeJob(jobId: string) {
  return db.queueJob.update({
    where: { id: jobId },
    data: {
      status: QUEUE_STATUS.COMPLETED,
      lockedAt: null,
      lockedBy: null,
      lastError: null,
    },
  });
}

export async function failJob(jobId: string, error: string) {
  return db.queueJob.update({
    where: { id: jobId },
    data: {
      status: QUEUE_STATUS.FAILED,
      lockedAt: null,
      lockedBy: null,
      lastError: error.slice(0, 4000),
    },
  });
}

export function parseJobPayload<T>(payloadJson: string) {
  return JSON.parse(payloadJson) as T;
}
