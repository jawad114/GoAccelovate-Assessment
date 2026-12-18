import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

/** Admin pages a signed-out visitor still needs: sign in and accepting an invitation. */
const publicAdminPaths = ["/admin/login", "/admin/invite"];

const isPublicAdminPath = (pathname: string) =>
  publicAdminPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/**
 * A fast first check that turns away requests without a valid session cookie. It is not
 * the only check: every admin page, server action and API route also loads the admin from
 * the database, so a disabled account loses access immediately.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isPublicAdminPath(pathname)) return NextResponse.next();

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (token) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }
  const loginUrl = new URL("/admin/login", request.url);
  loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
