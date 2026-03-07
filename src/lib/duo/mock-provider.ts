import type { DuoProvider } from "@/lib/duo/types";
import { getMockSnapshot } from "@/lib/duo/mock-data";

export const mockDuoProvider: DuoProvider = {
  async fetchSnapshot() {
    return getMockSnapshot();
  },
  async clearUserBypass() {},
  async clearGroupBypass() {},
  async trashUser() {},
  async clearGroupDisabled() {},
};
