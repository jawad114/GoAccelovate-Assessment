import "server-only";
import { cache } from "react";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { AdminStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { authOptions } from "@/lib/auth/options";
import { can, type Permission } from "@/lib/auth/permissions";

export type CurrentAdmin = NonNullable<Awaited<ReturnType<typeof getCurrentAdmin>>>;

/**
 * The signed-in admin, loaded fresh from the database once per request. A disabled or
 * deleted admin is treated as signed out straight away, even with an unexpired session.
 */
export const getCurrentAdmin = cache(async () => {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id;
  if (!id) return null;
  return db.admin.findFirst({
    where: { id, status: AdminStatus.ACTIVE },
    select: { id: true, email: true, name: true, role: true },
  });
});

/** For pages and layouts: sends signed-out visitors to the login page. */
export const requireAdmin = async (permission: Permission = "view") => {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (!can(admin.role, permission)) redirect("/admin/access-denied");
  return admin;
};

export class AuthorisationError extends Error {
  constructor(
    message: string,
    readonly status: 401 | 403,
  ) {
    super(message);
    this.name = "AuthorisationError";
  }
}

/** For server actions and route handlers: throws instead of redirecting. */
export const assertAdmin = async (permission: Permission = "view") => {
  const admin = await getCurrentAdmin();
  if (!admin) throw new AuthorisationError("Please sign in again.", 401);
  if (!can(admin.role, permission)) {
    throw new AuthorisationError("Your role does not allow this action.", 403);
  }
  return admin;
};
