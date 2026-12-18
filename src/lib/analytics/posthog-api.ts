import "server-only";
import { z } from "zod";

const resultSchema = z.object({
  results: z.array(z.array(z.union([z.number(), z.string(), z.null()]))),
});

export const isPostHogApiConfigured = () =>
  Boolean(process.env.POSTHOG_PERSONAL_API_KEY && process.env.POSTHOG_PROJECT_ID);

/**
 * Website sessions in a date range, read from PostHog's query API on the server with a
 * personal API key that never reaches the browser. Cached for five minutes. Returns null
 * when PostHog is not configured or the request fails, so the dashboard still loads.
 */
export const countSessions = async (start: Date, end: Date): Promise<number | null> => {
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  const projectId = process.env.POSTHOG_PROJECT_ID;
  if (!apiKey || !projectId) return null;
  const host = (process.env.POSTHOG_API_HOST || "https://us.posthog.com").replace(/\/+$/, "");
  const format = (date: Date) => date.toISOString().slice(0, 19).replace("T", " ");
  try {
    const response = await fetch(`${host}/api/projects/${encodeURIComponent(projectId)}/query/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        query: {
          kind: "HogQLQuery",
          query: `SELECT count(DISTINCT $session_id) FROM events WHERE event = '$pageview' AND timestamp >= toDateTime('${format(start)}') AND timestamp < toDateTime('${format(end)}')`,
        },
      }),
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 300 },
    });
    if (!response.ok) return null;
    const parsed = resultSchema.safeParse(await response.json());
    const value = parsed.success ? parsed.data.results[0]?.[0] : null;
    return typeof value === "number" ? value : value ? Number(value) || 0 : null;
  } catch {
    return null;
  }
};
