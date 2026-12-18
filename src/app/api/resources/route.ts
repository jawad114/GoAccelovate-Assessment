import { NextResponse, type NextRequest } from "next/server";
import { listDirectory } from "@/lib/directory/resource-query";
import { parseDirectoryQuery } from "@/lib/directory/search-params";
import { clientKey, rateLimit, retryAfterSeconds } from "@/lib/rate-limit";

/**
 * Public JSON version of the directory. Takes the same query parameters as the home page
 * (q, category, order, lat, lng, page) and only ever returns active resources.
 */
export async function GET(request: NextRequest) {
  const limit = await rateLimit("public-resources", clientKey(request.headers), 60, 60);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds(limit)) } },
    );
  }

  const query = parseDirectoryQuery(Object.fromEntries(request.nextUrl.searchParams));
  const page = await listDirectory(query);
  return NextResponse.json(page, { headers: { "Cache-Control": "no-store" } });
}
