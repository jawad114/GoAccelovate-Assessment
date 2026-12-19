import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** Invitations expire three days after they are sent. */
export const invitationLifetimeHours = 72;

/** A 256-bit random token for the link. Only its hash is stored. */
export const createInvitationToken = () => {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashInvitationToken(token) };
};

export const hashInvitationToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export const invitationExpiry = (from = new Date()) =>
  new Date(from.getTime() + invitationLifetimeHours * 60 * 60 * 1000);

export type InvitationState = "valid" | "expired" | "used" | "revoked" | "invalid";

export const invitationState = (
  invitation: { used: boolean; revokedAt: Date | null; expiresAt: Date } | null,
  now = new Date(),
): InvitationState => {
  if (!invitation) return "invalid";
  if (invitation.used) return "used";
  if (invitation.revokedAt) return "revoked";
  if (invitation.expiresAt <= now) return "expired";
  return "valid";
};
