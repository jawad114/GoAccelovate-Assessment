import { daysOfWeek } from "@/lib/survey/definition";

export type OfficeHours = {
  startDay: string | null;
  endDay: string | null;
  startTime: string | null;
  endTime: string | null;
};

const shortDay = (day: string) => day.slice(0, 3);

const toMinutes = (time: string) => {
  const [hours = "0", minutes = "0"] = time.split(":");
  return Number(hours) * 60 + Number(minutes);
};

/** "13:30" -> "1:30 PM" */
export const formatTime = (time: string) => {
  const total = toMinutes(time);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
};

export const allDayLabel = "open 24 hours";

/**
 * "Mon–Fri, 9:00 AM – 5:00 PM", or "Mon–Sun, open 24 hours" when the opening and closing
 * times are the same. Null when the hours are incomplete.
 */
export const formatOfficeHours = ({ startDay, endDay, startTime, endTime }: OfficeHours) => {
  if (!startDay || !endDay || !startTime || !endTime) return null;
  const days =
    startDay === endDay ? shortDay(startDay) : `${shortDay(startDay)}–${shortDay(endDay)}`;
  if (startTime === endTime) return `${days}, ${allDayLabel}`;
  return `${days}, ${formatTime(startTime)} – ${formatTime(endTime)}`;
};

const dayIndex = (day: string) => daysOfWeek.findIndex((name) => name === day);

const isDayInRange = (day: number, start: number, end: number) =>
  start <= end ? day >= start && day <= end : day >= start || day <= end;

/** Weekday (0 = Monday) and minutes since midnight at `now` in the given time zone. */
const localDayAndMinutes = (now: Date, timeZone: string) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return {
    day: dayIndex(part("weekday")),
    minutes: Number(part("hour")) * 60 + Number(part("minute")),
  };
};

/**
 * Whether the practice is open at `now` in its own time zone. Day ranges may wrap
 * (Sat–Mon) and so may time ranges (10:00 PM – 6:00 AM). Returns null when the hours or
 * time zone are missing or invalid, so the card can hide the badge.
 */
export const isOpenAt = (hours: OfficeHours, timeZone: string | null, now: Date) => {
  const { startDay, endDay, startTime, endTime } = hours;
  if (!startDay || !endDay || !startTime || !endTime || !timeZone) return null;
  const start = dayIndex(startDay);
  const end = dayIndex(endDay);
  if (start < 0 || end < 0) return null;

  let local: { day: number; minutes: number };
  try {
    local = localDayAndMinutes(now, timeZone);
  } catch {
    return null;
  }

  const open = toMinutes(startTime);
  const close = toMinutes(endTime);
  if (open === close) return isDayInRange(local.day, start, end);
  if (open < close) {
    return isDayInRange(local.day, start, end) && local.minutes >= open && local.minutes < close;
  }
  // Overnight: the evening part belongs to today, the early-morning part to yesterday.
  if (local.minutes >= open) return isDayInRange(local.day, start, end);
  if (local.minutes < close) return isDayInRange((local.day + 6) % 7, start, end);
  return false;
};

/** Short zone name such as "EST" for display next to the hours. */
export const timeZoneAbbreviation = (timeZone: string | null, now = new Date()) => {
  if (!timeZone) return null;
  try {
    return (
      new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
        .formatToParts(now)
        .find((part) => part.type === "timeZoneName")?.value ?? null
    );
  } catch {
    return null;
  }
};
