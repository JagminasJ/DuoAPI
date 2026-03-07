import { env } from "@/lib/env";

import { createLiveDuoProvider } from "@/lib/duo/live-client";
import { mockDuoProvider } from "@/lib/duo/mock-provider";

export function getDuoProvider() {
  return env.duoSyncMode === "live" ? createLiveDuoProvider() : mockDuoProvider;
}
