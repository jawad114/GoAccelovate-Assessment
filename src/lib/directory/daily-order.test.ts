import { describe, expect, it } from "vitest";
import { dailySeed } from "@/lib/directory/daily-order";

describe("dailySeed", () => {
  it("stays the same for the whole UTC day", () => {
    expect(dailySeed(new Date("2026-12-18T00:00:00Z"))).toBe("2026-12-18");
    expect(dailySeed(new Date("2026-12-18T23:59:59Z"))).toBe("2026-12-18");
  });

  it("changes at midnight UTC", () => {
    expect(dailySeed(new Date("2026-12-19T00:00:00Z"))).toBe("2026-12-19");
  });
});
