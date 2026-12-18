/**
 * The seed for the home page's default order: today's date in UTC, e.g. "2026-12-18".
 * Results are ordered by md5(id || seed) in SQL, which gives every visitor the same
 * shuffled order all day (so paging never repeats or skips a record) and a new order
 * each day.
 */
export const dailySeed = (now: Date = new Date()) => now.toISOString().slice(0, 10);
