import { describe, expect, it } from "vitest";
import { formatOfficeHours, formatTime, isOpenAt } from "@/lib/survey/office-hours";

const weekdayHours = {
  startDay: "Monday",
  endDay: "Friday",
  startTime: "09:00",
  endTime: "17:00",
};

// 2026-12-16 is a Wednesday.
const newYorkTime = (isoLocal: string) => new Date(`${isoLocal}-05:00`);

describe("formatTime and formatOfficeHours", () => {
  it("formats 24-hour times with AM/PM", () => {
    expect(formatTime("00:00")).toBe("12:00 AM");
    expect(formatTime("09:05")).toBe("9:05 AM");
    expect(formatTime("12:30")).toBe("12:30 PM");
    expect(formatTime("23:15")).toBe("11:15 PM");
  });

  it("formats a full set of office hours", () => {
    expect(formatOfficeHours(weekdayHours)).toBe("Mon–Fri, 9:00 AM – 5:00 PM");
    expect(formatOfficeHours({ ...weekdayHours, endDay: "Monday" })).toBe("Mon, 9:00 AM – 5:00 PM");
    expect(formatOfficeHours({ ...weekdayHours, endTime: null })).toBeNull();
  });
});

describe("isOpenAt", () => {
  it("is open during weekday hours in the practice's time zone", () => {
    expect(isOpenAt(weekdayHours, "America/New_York", newYorkTime("2026-12-16T10:00:00"))).toBe(
      true,
    );
    expect(isOpenAt(weekdayHours, "America/New_York", newYorkTime("2026-12-16T17:00:00"))).toBe(
      false,
    );
    expect(isOpenAt(weekdayHours, "America/New_York", newYorkTime("2026-12-19T10:00:00"))).toBe(
      false,
    );
  });

  it("uses the practice's zone rather than the server's", () => {
    // 10:00 in New York is 07:00 in Los Angeles, before a 9 AM opening.
    expect(isOpenAt(weekdayHours, "America/Los_Angeles", newYorkTime("2026-12-16T10:00:00"))).toBe(
      false,
    );
  });

  it("handles day ranges that wrap past Sunday", () => {
    const weekend = { ...weekdayHours, startDay: "Saturday", endDay: "Monday" };
    expect(isOpenAt(weekend, "America/New_York", newYorkTime("2026-12-20T10:00:00"))).toBe(true);
    expect(isOpenAt(weekend, "America/New_York", newYorkTime("2026-12-16T10:00:00"))).toBe(false);
  });

  it("handles overnight hours", () => {
    const overnight = {
      startDay: "Sunday",
      endDay: "Thursday",
      startTime: "19:00",
      endTime: "07:00",
    };
    expect(isOpenAt(overnight, "America/New_York", newYorkTime("2026-12-16T23:00:00"))).toBe(true);
    // Friday 02:00 still belongs to Thursday night.
    expect(isOpenAt(overnight, "America/New_York", newYorkTime("2026-12-18T02:00:00"))).toBe(true);
    // Saturday 02:00 belongs to Friday night, which is not in the range.
    expect(isOpenAt(overnight, "America/New_York", newYorkTime("2026-12-19T02:00:00"))).toBe(false);
    expect(isOpenAt(overnight, "America/New_York", newYorkTime("2026-12-16T12:00:00"))).toBe(false);
  });

  it("treats equal open and close times as open all day", () => {
    const allDay = { startDay: "Monday", endDay: "Sunday", startTime: "00:00", endTime: "00:00" };
    expect(isOpenAt(allDay, "America/Chicago", newYorkTime("2026-12-16T03:00:00"))).toBe(true);
  });

  it("returns null when hours or the zone are missing or invalid", () => {
    expect(
      isOpenAt({ ...weekdayHours, startDay: null }, "America/New_York", new Date()),
    ).toBeNull();
    expect(isOpenAt(weekdayHours, null, new Date())).toBeNull();
    expect(isOpenAt(weekdayHours, "Not/AZone", new Date())).toBeNull();
  });
});
