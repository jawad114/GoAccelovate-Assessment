"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, type ActionResult } from "@/lib/action-result";
import {
  AdminChangeError,
  adminUpdateSchema,
  deleteAdmin,
  inviteAdmin,
  inviteSchema,
  resendInvitation,
  revokeInvitation,
  updateAdmin,
  type InviteResult,
} from "@/lib/admin/admin-changes";
import { assertAdmin, AuthorisationError } from "@/lib/auth/session";

const idSchema = z.string().min(1).max(40);

const fieldErrorsFrom = (error: z.ZodError) =>
  Object.fromEntries(error.issues.map((issue) => [String(issue.path[0] ?? "form"), issue.message]));

const toError = (error: unknown) => {
  if (error instanceof AuthorisationError || error instanceof AdminChangeError) {
    return actionError(error.message);
  }
  if (error instanceof z.ZodError)
    return actionError("Please check the form.", fieldErrorsFrom(error));
  throw error;
};

const inviteMessage = (result: InviteResult, email: string) =>
  result.emailSent
    ? `Invitation emailed to ${email}.`
    : "The invitation was created, but the email could not be sent. Copy the link and share it securely.";

export async function inviteAdminAction(
  input: z.input<typeof inviteSchema>,
): Promise<ActionResult<InviteResult>> {
  try {
    const admin = await assertAdmin("manageAdmins");
    const parsed = inviteSchema.safeParse(input);
    if (!parsed.success)
      return actionError("Please check the form.", fieldErrorsFrom(parsed.error));
    const result = await inviteAdmin(input, admin);
    revalidatePath("/admin/admins");
    return {
      ok: true,
      message: inviteMessage(result, parsed.data.email),
      // The link is only returned when it could not be emailed.
      data: result.emailSent ? { emailSent: true, link: "" } : result,
    };
  } catch (error) {
    return toError(error);
  }
}

export async function resendInvitationAction(id: string): Promise<ActionResult<InviteResult>> {
  try {
    const admin = await assertAdmin("manageAdmins");
    const result = await resendInvitation(idSchema.parse(id), admin);
    revalidatePath("/admin/admins");
    return {
      ok: true,
      message: result.emailSent
        ? "A new link was emailed. The previous link no longer works."
        : inviteMessage(result, ""),
      data: result.emailSent ? { emailSent: true, link: "" } : result,
    };
  } catch (error) {
    return toError(error);
  }
}

export async function revokeInvitationAction(id: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin("manageAdmins");
    await revokeInvitation(idSchema.parse(id), admin.id);
    revalidatePath("/admin/admins");
    return { ok: true, message: "Invitation revoked. Its link no longer works." };
  } catch (error) {
    return toError(error);
  }
}

export async function updateAdminAction(
  id: string,
  input: z.input<typeof adminUpdateSchema>,
): Promise<ActionResult> {
  try {
    const admin = await assertAdmin("manageAdmins");
    await updateAdmin(idSchema.parse(id), input, admin.id);
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Admin updated." };
  } catch (error) {
    return toError(error);
  }
}

export async function deleteAdminAction(id: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin("manageAdmins");
    const deleted = await deleteAdmin(idSchema.parse(id), admin.id);
    revalidatePath("/admin/admins");
    return { ok: true, message: `${deleted.name} was deleted.` };
  } catch (error) {
    return toError(error);
  }
}
