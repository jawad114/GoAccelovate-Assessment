"use server";

import { headers } from "next/headers";
import { actionError, type ActionResult } from "@/lib/action-result";
import { acceptInvitation, acceptSchema, AdminChangeError } from "@/lib/admin/admin-changes";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const stateMessages: Record<string, string> = {
  expired: "This invitation has expired. Ask an admin to send you a new one.",
  used: "This invitation has already been used. Sign in instead.",
  revoked: "This invitation was cancelled. Ask an admin to send you a new one.",
  invalid: "This invitation link is not valid.",
};

export async function acceptInvitationAction(input: {
  token: string;
  name: string;
  password: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const limit = await rateLimit("invite-accept", clientKey(await headers()), 10, 900);
  if (!limit.allowed)
    return actionError("Too many attempts. Please wait 15 minutes and try again.");

  const parsed = acceptSchema.safeParse(input);
  if (!parsed.success) {
    return actionError(
      "Please check the form.",
      Object.fromEntries(
        parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
      ),
    );
  }
  try {
    await acceptInvitation(parsed.data);
    return {
      ok: true,
      message: "Your account is ready. Sign in with your email and new password.",
    };
  } catch (error) {
    if (error instanceof AdminChangeError) {
      return actionError(stateMessages[error.message] ?? error.message);
    }
    throw error;
  }
}
