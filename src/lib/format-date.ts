const relativeFormatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const units: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

/** "5 minutes ago", "yesterday" and so on. */
export const formatRelative = (date: Date | string, now = Date.now()) => {
  const seconds = Math.round((new Date(date).getTime() - now) / 1000);
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size)
      return relativeFormatter.format(Math.round(seconds / size), unit);
  }
  return "just now";
};

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

/** Fixed to UTC so the server and the browser render the same text. */
export const formatDateTime = (date: Date | string) =>
  `${dateTimeFormatter.format(new Date(date))} UTC`;

export const formatDate = (date: Date | string) => dateFormatter.format(new Date(date));
