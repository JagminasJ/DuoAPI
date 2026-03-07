import { describe, expect, it } from "vitest";

import { isInternalEmail } from "@/lib/auth/access";

describe("isInternalEmail", () => {
  it("allows configured internal domains", () => {
    expect(isInternalEmail("admin@example.com")).toBe(true);
  });

  it("rejects external domains", () => {
    expect(isInternalEmail("admin@external.com")).toBe(false);
  });

  it("rejects empty values", () => {
    expect(isInternalEmail(undefined)).toBe(false);
    expect(isInternalEmail(null)).toBe(false);
  });
});
