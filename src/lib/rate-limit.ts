import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";

export type RateLimitResult = { allowed: boolean; remaining: number; resetAt: Date };

type RateLimitRow = { count: number; resetAt: Date };

/** First address in X-Forwarded-For (set by Railway's proxy), hashed so raw IPs are never stored. */
export const clientKey = (headers: Headers) => {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
};

/**
 * Fixed-window rate limit stored in PostgreSQL, so it holds across every app instance.
 * One upsert per call: the counter resets once its window has passed.
 */
export const rateLimit = async (
  bucket: string,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> => {
  const id = `${bucket}:${key}`;
  const [row] = await db.$queryRaw<RateLimitRow[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${id}, 1, now() + make_interval(secs => ${windowSeconds}))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= now()
        THEN now() + make_interval(secs => ${windowSeconds}) ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;

  // Occasionally clear out windows that ended a day ago so the table stays small.
  if (Math.random() < 0.01) {
    await db.rateLimit.deleteMany({
      where: { resetAt: { lt: new Date(Date.now() - 86_400_000) } },
    });
  }

  const count = row?.count ?? limit + 1;
  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    resetAt: row?.resetAt ?? new Date(Date.now() + windowSeconds * 1000),
  };
};

export const retryAfterSeconds = (result: RateLimitResult) =>
  Math.max(1, Math.ceil((result.resetAt.getTime() - Date.now()) / 1000));
