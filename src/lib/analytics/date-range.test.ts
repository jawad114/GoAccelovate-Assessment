import { describe, expect, it } from "vitest";
import { parseDashboardRange } from "@/lib/analytics/date-range";

const now = new Date("2026-12-18T15:00:00Z");
const iso = (date: Date) => date.toISOString();

describe("parseDashboardRange", () => {
  it("defaults to the last 30 days, today included", () => {
    const range = parseDashboardRange({}, now);
    expect(iso(range.start)).toBe("2026-11-19T00:00:00.000Z");
    expect(iso(range.end)).toBe("2026-12-19T00:00:00.000Z");
    expect(range.label).toBe("Last 30 days");
  });

  it("covers a whole year", () => {
    const range = parseDashboardRange({ year: "2025" }, now);
    expect(iso(range.start)).toBe("2025-01-01T00:00:00.000Z");
    expect(iso(range.end)).toBe("2026-01-01T00:00:00.000Z");
  });

  it("narrows a year to a month, including December", () => {
    const range = parseDashboardRange({ year: "2026", month: "12" }, now);
    expect(iso(range.start)).toBe("2026-12-01T00:00:00.000Z");
    expect(iso(range.end)).toBe("2027-01-01T00:00:00.000Z");
    expect(range.label).toBe("December 2026");
  });

  it("treats a single date as one whole day", () => {
    const range = parseDashboardRange({ from: "2026-03-05" }, now);
    expect(iso(range.end)).toBe("2026-03-06T00:00:00.000Z");
    expect(range.filters).toEqual({ from: "2026-03-05", to: "2026-03-05" });
  });

  it("lets a date range win over year and month", () => {
    const range = parseDashboardRange({ year: "2020", from: "2026-01-01", to: "2026-01-31" }, now);
    expect(iso(range.end)).toBe("2026-02-01T00:00:00.000Z");
  });

  it("ignores invalid dates and out-of-range values", () => {
    expect(parseDashboardRange({ from: "2026-02-30" }, now).label).toBe("Last 30 days");
    expect(parseDashboardRange({ year: "1800" }, now).label).toBe("Last 30 days");
    expect(parseDashboardRange({ year: "2026", month: "13" }, now).label).toBe("2026");
  });

  it("uses the start date when the end is before it", () => {
    const range = parseDashboardRange({ from: "2026-05-10", to: "2026-05-01" }, now);
    expect(range.filters).toEqual({ from: "2026-05-10", to: "2026-05-10" });
  });
});
