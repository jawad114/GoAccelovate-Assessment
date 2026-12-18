import { pageSize } from "@/constants/app";

type SearchParams = Record<string, string | string[] | undefined>;

export const firstParam = (params: SearchParams, name: string) => {
  const value = params[name];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
};

/** Page number from the URL, at least 1. */
export const parsePage = (params: SearchParams) => {
  const page = Number.parseInt(firstParam(params, "page"), 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
};

/** Search text from the URL, capped so it cannot be abused. */
export const parseSearch = (params: SearchParams) => firstParam(params, "q").slice(0, 100);

/** Value from the URL if it is one of the allowed values, otherwise undefined. */
export const parseChoice = <T extends string>(
  params: SearchParams,
  name: string,
  allowed: readonly T[],
): T | undefined => {
  const value = firstParam(params, name);
  return (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
};

export const pagination = (page: number, total: number) => {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount);
  return { page: current, pageCount, skip: (current - 1) * pageSize, take: pageSize };
};

/** Builds an admin list URL, dropping empty values and page 1. */
export const listHref = (path: string, params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value === undefined || value === "" || (name === "page" && value === 1)) continue;
    search.set(name, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
};
