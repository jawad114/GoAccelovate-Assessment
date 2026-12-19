import { z } from "zod";

export const directoryOrders = [
  "random",
  "name-asc",
  "name-desc",
  "distance-asc",
  "distance-desc",
] as const;
export type DirectoryOrder = (typeof directoryOrders)[number];

export const directoryViews = ["card", "list"] as const;
export type DirectoryView = (typeof directoryViews)[number];

export type GeoPoint = { lat: number; lng: number };

export type DirectoryQuery = {
  q: string;
  category: string | null;
  order: DirectoryOrder;
  location: GeoPoint | null;
  page: number;
  view: DirectoryView;
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const optional = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

const paramsSchema = z.object({
  q: optional(z.string().trim().max(100)),
  category: optional(z.string().regex(/^[a-z0-9-]{1,80}$/)),
  order: optional(z.enum(directoryOrders)),
  lat: optional(z.coerce.number().min(-90).max(90)),
  lng: optional(z.coerce.number().min(-180).max(180)),
  page: optional(z.coerce.number().int().min(1).max(100_000)),
  view: optional(z.enum(directoryViews)),
});

/** Rounds to about 100 m so the URL never holds a visitor's exact position. */
export const roundCoordinate = (value: number) => Math.round(value * 1000) / 1000;

/**
 * Reads the directory state from the URL. Anything invalid falls back to its default
 * instead of erroring, so a hand-edited link still shows results.
 */
export const parseDirectoryQuery = (raw: RawParams): DirectoryQuery => {
  const parsed = paramsSchema.parse({
    q: first(raw.q),
    category: first(raw.category),
    order: first(raw.order),
    lat: first(raw.lat),
    lng: first(raw.lng),
    page: first(raw.page),
    view: first(raw.view),
  });

  const location =
    parsed.lat !== undefined && parsed.lng !== undefined
      ? { lat: roundCoordinate(parsed.lat), lng: roundCoordinate(parsed.lng) }
      : null;

  let order: DirectoryOrder = parsed.order ?? (location ? "distance-asc" : "random");
  if (!location && order.startsWith("distance")) order = "random";

  return {
    q: parsed.q ?? "",
    category: parsed.category ?? null,
    order,
    location,
    page: parsed.page ?? 1,
    view: parsed.view ?? "card",
  };
};

/** Builds a query string for the directory, leaving out values that equal the default. */
export const toDirectorySearch = (query: DirectoryQuery) => {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.location) {
    params.set("lat", String(roundCoordinate(query.location.lat)));
    params.set("lng", String(roundCoordinate(query.location.lng)));
  }
  const defaultOrder = query.location ? "distance-asc" : "random";
  if (query.order !== defaultOrder) params.set("order", query.order);
  if (query.view !== "card") params.set("view", query.view);
  if (query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search ? `?${search}` : "";
};
