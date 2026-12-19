import "server-only";

/**
 * Rejects cross-site requests to cookie-authenticated route handlers. The session cookie
 * is SameSite=Lax as well; this is a second, explicit check.
 */
export const isSameOrigin = (headers: Headers) => {
  const origin = headers.get("origin");
  if (!origin) return false;
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
};
