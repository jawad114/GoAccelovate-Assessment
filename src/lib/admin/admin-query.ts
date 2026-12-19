import "server-only";
import { db } from "@/lib/db";
import { pagination } from "@/lib/admin/list-params";

export const listAdmins = () =>
  db.admin.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });

export type AdminRow = Awaited<ReturnType<typeof listAdmins>>[number];

/** Invitations that can still be accepted, newest first. */
export const listPendingInvitations = async () => {
  const rows = await db.adminInvitation.findMany({
    where: { used: false, revokedAt: null },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      expiresAt: true,
      createdAt: true,
      invitedBy: { select: { name: true } },
    },
  });
  const now = Date.now();
  return rows.map((row) => ({ ...row, expired: row.expiresAt.getTime() <= now }));
};

export type InvitationRow = Awaited<ReturnType<typeof listPendingInvitations>>[number];

/** One page of the audit log, newest first. */
export const listAuditLog = async (requestedPage: number) => {
  const total = await db.auditLog.count();
  const { page, pageCount, skip, take } = pagination(requestedPage, total);
  const items = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    skip,
    take,
    select: {
      id: true,
      action: true,
      summary: true,
      createdAt: true,
      actor: { select: { name: true } },
    },
  });
  return { items, total, page, pageCount };
};
