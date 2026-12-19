type SearchParams = Record<string, string | string[] | undefined>;

export type DashboardRange = {
  /** Inclusive start, UTC midnight. */
  start: Date;
  /** Exclusive end, UTC midnight. */
  end: Date;
  label: string;
  filters: { year?: number; month?: number; from?: string; to?: string };
};

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const first = (params: SearchParams, name: string) => {
  const value = params[name];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
};

const parseDay = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
};

const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);

const dayLabel = (date: Date) =>
  date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export const toDayString = (date: Date) => date.toISOString().slice(0, 10);

/**
 * Reads the dashboard filters from the URL. A specific date or date range wins; otherwise
 * a year, optionally narrowed to a month. With no filters it shows the last 30 days.
 * Dates are whole UTC days.
 */
export const parseDashboardRange = (params: SearchParams, now = new Date()): DashboardRange => {
  const from = parseDay(first(params, "from"));
  const to = parseDay(first(params, "to"));
  if (from || to) {
    const start = from ?? to!;
    const lastDay = to && to >= start ? to : start;
    const sameDay = toDayString(start) === toDayString(lastDay);
    return {
      start,
      end: addDays(lastDay, 1),
      label: sameDay ? dayLabel(start) : `${dayLabel(start)} to ${dayLabel(lastDay)}`,
      filters: { from: toDayString(start), to: toDayString(lastDay) },
    };
  }

  const year = Number.parseInt(first(params, "year"), 10);
  if (Number.isInteger(year) && year >= 2000 && year <= 2100) {
    const month = Number.parseInt(first(params, "month"), 10);
    if (Number.isInteger(month) && month >= 1 && month <= 12) {
      return {
        start: new Date(Date.UTC(year, month - 1, 1)),
        end: new Date(Date.UTC(year, month, 1)),
        label: `${monthNames[month - 1]} ${year}`,
        filters: { year, month },
      };
    }
    return {
      start: new Date(Date.UTC(year, 0, 1)),
      end: new Date(Date.UTC(year + 1, 0, 1)),
      label: String(year),
      filters: { year },
    };
  }

  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return { start: addDays(today, -29), end: addDays(today, 1), label: "Last 30 days", filters: {} };
};

export const monthOptions = monthNames.map((name, index) => ({
  value: String(index + 1),
  label: name,
}));
