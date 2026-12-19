import "server-only";
import { z } from "zod";

export type Coordinates = { latitude: number; longitude: number };

const resultSchema = z.array(z.object({ lat: z.string(), lon: z.string() }));

const geocoderUrl = process.env.GEOCODER_URL || "https://nominatim.openstreetmap.org/search";
/** Nominatim's usage policy asks for an identifying user agent. */
const userAgent = process.env.GEOCODER_USER_AGENT || "resource-directory/1.0";

const lookup = async (params: Record<string, string>): Promise<Coordinates | null> => {
  const url = new URL(geocoderUrl);
  for (const [name, value] of Object.entries({ ...params, format: "jsonv2", limit: "1" })) {
    url.searchParams.set(name, value);
  }
  const response = await fetch(url, {
    headers: { "User-Agent": userAgent, Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const parsed = resultSchema.safeParse(await response.json());
  const first = parsed.success ? parsed.data[0] : undefined;
  if (!first) return null;
  const latitude = Number(first.lat);
  const longitude = Number(first.lon);
  return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
};

/**
 * Turns a US address into coordinates, trying the full street address first and then the
 * city and ZIP code. Returns null on any failure: the resource is still published, it
 * just has no distance until an admin saves it again with a findable address.
 */
export const geocodeAddress = async (address: {
  street: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
}): Promise<Coordinates | null> => {
  const base = {
    countrycodes: "us",
    ...(address.city ? { city: address.city } : {}),
    ...(address.state ? { state: address.state } : {}),
    ...(address.zip ? { postalcode: address.zip } : {}),
  };
  try {
    if (address.street) {
      const exact = await lookup({ ...base, street: address.street });
      if (exact) return exact;
    }
    return Object.keys(base).length > 1 ? await lookup(base) : null;
  } catch {
    return null;
  }
};
