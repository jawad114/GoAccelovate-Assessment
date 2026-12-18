import "server-only";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { AdminRole, AdminStatus, NotificationType } from "@/generated/prisma/enums";
import { appName } from "@/constants/app";
import {
  createInvitationToken,
  hashInvitationToken,
  invitationExpiry,
  invitationLifetimeHours,
  invitationState,
} from "@/lib/admin/invitation-tokens";
import { recordAudit } from "@/lib/audit";
import { hashPassword, passwordSchema } from "@/lib/auth/password";
import { roleLabels } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { appUrl, emailLayout, sendEmail } from "@/lib/email";
import { notifyAdmins } from "@/lib/notifications";

export class AdminChangeError extends Error {}

export const inviteSchema = z.object({
  email: z
    .email("Enter a valid email address.")
    .max(254)
    .transform((email) => email.trim().toLowerCase()),
  name: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((name) => name || null),
  role: z.enum(AdminRole),
});

export const adminUpdateSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(120),
  role: z.enum(AdminRole),
  status: z.enum(AdminStatus),
});

export const acceptSchema = z
  .object({
    token: z.string().min(20).max(100),
    name: z.string().trim().min(1, "Enter your name.").max(120),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "The passwords do not match.",
    path: ["confirmPassword"],
  });

export type InviteResult = { emailSent: boolean; link: string };

const sendInvitationEmail = (email: string, inviterName: string, role: AdminRole, link: string) =>
  sendEmail({
    to: email,
    subject: `You have been invited to the ${appName} admin portal`,
    text: `${inviterName} invited you to join the ${appName} admin portal as ${roleLabels[role].toLowerCase()}.\n\nSet your password here (the link works once and expires in ${invitationLifetimeHours} hours):\n${link}\n\nIf you were not expecting this, you can ignore this email.`,
    html: emailLayout(
      "You have been invited",
      [
        `${inviterName} invited you to join the ${appName} admin portal as ${roleLabels[role].toLowerCase()}.`,
        `The link works once and expires in ${invitationLifetimeHours} hours. If you were not expecting this, you can ignore this email.`,
      ],
      { label: "Set your password", url: link },
    ),
  });

/**
 * Creates an invitation and emails the link. Any earlier pending invitation for the same
 * address is revoked, so only the newest link works.
 */
export const inviteAdmin = async (
  input: z.input<typeof inviteSchema>,
  inviter: { id: string; name: string },
): Promise<InviteResult> => {
  const { email, name, role } = inviteSchema.parse(input);
  if (await db.admin.findUnique({ where: { email }, select: { id: true } })) {
    throw new AdminChangeError("An admin with this email address already exists.");
  }
  const { token, tokenHash } = createInvitationToken();
  await db.$transaction(async (tx) => {
    await tx.adminInvitation.updateMany({
      where: { email, used: false, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const invitation = await tx.adminInvitation.create({
      data: {
        email,
        name,
        role,
        tokenHash,
        expiresAt: invitationExpiry(),
        invitedById: inviter.id,
      },
      select: { id: true },
    });
    await recordAudit(
      {
        actorId: inviter.id,
        action: "admin.invited",
        entityType: "AdminInvitation",
        entityId: invitation.id,
        summary: `Invited ${email} as ${roleLabels[role].toLowerCase()}.`,
      },
      tx,
    );
  });
  const link = `${appUrl()}/admin/invite/${token}`;
  const emailSent = await sendInvitationEmail(email, inviter.name, role, link);
  return { emailSent, link };
};

/** Sends a fresh link for a pending invitation (the old link stops working). */
export const resendInvitation = async (
  invitationId: string,
  inviter: { id: string; name: string },
) => {
  const invitation = await db.adminInvitation.findUnique({ where: { id: invitationId } });
  if (!invitation || invitation.used)
    throw new AdminChangeError("This invitation is no longer pending.");
  return inviteAdmin(
    { email: invitation.email, name: invitation.name ?? undefined, role: invitation.role },
    inviter,
  );
};

export const revokeInvitation = (invitationId: string, actorId: string) =>
  db.$transaction(async (tx) => {
    const { count } = await tx.adminInvitation.updateMany({
      where: { id: invitationId, used: false, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) throw new AdminChangeError("This invitation is no longer pending.");
    await recordAudit(
      {
        actorId,
        action: "invitation.revoked",
        entityType: "AdminInvitation",
        entityId: invitationId,
        summary: "Revoked an invitation.",
      },
      tx,
    );
  });

export const findInvitationByToken = async (token: string) => {
  const invitation = await db.adminInvitation.findUnique({
    where: { tokenHash: hashInvitationToken(token) },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      used: true,
      revokedAt: true,
      expiresAt: true,
      invitedBy: { select: { name: true } },
    },
  });
  return { invitation, state: invitationState(invitation) };
};

/**
 * Turns a valid invitation into an admin account. Marking the invitation used is a
 * conditional update inside the transaction, so a link can never be used twice even if
 * it is submitted twice at once. Existing admins are then notified in the app and by email.
 */
export const acceptInvitation = async (input: z.input<typeof acceptSchema>) => {
  const { token, name, password } = acceptSchema.parse(input);
  const tokenHash = hashInvitationToken(token);
  const passwordHash = await hashPassword(password);

  const admin = await db.$transaction(async (tx) => {
    const invitation = await tx.adminInvitation.findUnique({ where: { tokenHash } });
    const state = invitationState(invitation);
    if (!invitation || state !== "valid") throw new AdminChangeError(state);
    const claimed = await tx.adminInvitation.updateMany({
      where: { id: invitation.id, used: false, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { used: true, usedAt: new Date() },
    });
    if (claimed.count === 0) throw new AdminChangeError("used");
    if (await tx.admin.findUnique({ where: { email: invitation.email }, select: { id: true } })) {
      throw new AdminChangeError("used");
    }
    const created = await tx.admin.create({
      data: { email: invitation.email, name, passwordHash, role: invitation.role },
      select: { id: true, name: true, email: true, role: true },
    });
    await tx.adminInvitation.update({
      where: { id: invitation.id },
      data: { acceptedAdminId: created.id },
    });
    await recordAudit(
      {
        actorId: created.id,
        action: "admin.joined",
        entityType: "Admin",
        entityId: created.id,
        summary: `${created.name} accepted an invitation and joined as ${roleLabels[created.role].toLowerCase()}.`,
      },
      tx,
    );
    return created;
  });

  const recipients = await notifyAdmins(
    {
      type: NotificationType.ADMIN_JOINED,
      title: "A new admin joined",
      body: `${admin.name} (${admin.email}) joined as ${roleLabels[admin.role].toLowerCase()}.`,
      link: "/admin/admins",
    },
    { excludeAdminId: admin.id },
  );
  if (recipients.length > 0) {
    await sendEmail({
      to: recipients.map((recipient) => recipient.email),
      subject: `${admin.name} joined the ${appName} admin portal`,
      text: `${admin.name} (${admin.email}) accepted their invitation and joined as ${roleLabels[admin.role].toLowerCase()}.\n\n${appUrl()}/admin/admins`,
      html: emailLayout(
        "A new admin joined",
        [
          `${admin.name} (${admin.email}) accepted their invitation and joined as ${roleLabels[admin.role].toLowerCase()}.`,
        ],
        { label: "View admins", url: `${appUrl()}/admin/admins` },
      ),
    });
  }
  return admin;
};

/** Checks that at least one active super admin would remain after a change. */
const keepsASuperAdmin = async (tx: Prisma.TransactionClient, excludingId: string) =>
  (await tx.admin.count({
    where: { id: { not: excludingId }, role: AdminRole.SUPER_ADMIN, status: AdminStatus.ACTIVE },
  })) > 0;

export const updateAdmin = (
  id: string,
  input: z.input<typeof adminUpdateSchema>,
  actorId: string,
) =>
  db.$transaction(async (tx) => {
    const changes = adminUpdateSchema.parse(input);
    const target = await tx.admin.findUnique({ where: { id } });
    if (!target) throw new AdminChangeError("This admin no longer exists.");
    if (id === actorId && (changes.role !== target.role || changes.status !== target.status)) {
      throw new AdminChangeError(
        "You cannot change your own role or status. Ask another super admin.",
      );
    }
    const losesSuperAdmin =
      target.role === AdminRole.SUPER_ADMIN &&
      target.status === AdminStatus.ACTIVE &&
      (changes.role !== AdminRole.SUPER_ADMIN || changes.status !== AdminStatus.ACTIVE);
    if (losesSuperAdmin && !(await keepsASuperAdmin(tx, id))) {
      throw new AdminChangeError("At least one active super admin must remain.");
    }
    const updated = await tx.admin.update({ where: { id }, data: changes, select: { name: true } });
    await recordAudit(
      {
        actorId,
        action: "admin.updated",
        entityType: "Admin",
        entityId: id,
        summary: `Updated ${updated.name}: ${roleLabels[changes.role].toLowerCase()}, ${changes.status.toLowerCase()}.`,
      },
      tx,
    );
  });

export const deleteAdmin = (id: string, actorId: string) =>
  db.$transaction(async (tx) => {
    if (id === actorId) throw new AdminChangeError("You cannot delete your own account.");
    const target = await tx.admin.findUnique({ where: { id } });
    if (!target) throw new AdminChangeError("This admin no longer exists.");
    if ((await tx.admin.count()) <= 1) {
      throw new AdminChangeError("The last remaining admin cannot be deleted.");
    }
    if (
      target.role === AdminRole.SUPER_ADMIN &&
      target.status === AdminStatus.ACTIVE &&
      !(await keepsASuperAdmin(tx, id))
    ) {
      throw new AdminChangeError("At least one active super admin must remain.");
    }
    await tx.admin.delete({ where: { id } });
    await recordAudit(
      {
        actorId,
        action: "admin.deleted",
        entityType: "Admin",
        entityId: id,
        summary: `Deleted ${target.name} (${target.email}).`,
      },
      tx,
    );
    return target;
  });
