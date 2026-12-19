"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, type ActionResult } from "@/lib/action-result";
import { approveResponse, rejectResponse, ReviewConflictError } from "@/lib/admin/review-response";
import { assertAdmin, AuthorisationError } from "@/lib/auth/session";

const reviewSchema = z.object({
  id: z.string().min(1).max(40),
  note: z
    .string()
    .trim()
    .max(1000, "Keep the note under 1,000 characters.")
    .transform((note) => note || null),
});

const refreshPages = (id: string) => {
  revalidatePath("/admin/responses");
  revalidatePath(`/admin/responses/${id}`);
  revalidatePath("/admin/resources");
  revalidatePath("/");
};

const toError = (error: unknown) => {
  if (error instanceof AuthorisationError || error instanceof ReviewConflictError) {
    return actionError(error.message);
  }
  throw error;
};

export async function approveResponseAction(input: {
  id: string;
  note: string;
}): Promise<ActionResult<{ resourceId: string }>> {
  try {
    const admin = await assertAdmin("manageContent");
    const parsed = reviewSchema.safeParse(input);
    if (!parsed.success) return actionError(parsed.error.issues[0]?.message ?? "Invalid note.");
    const { resource, geocoded } = await approveResponse(
      parsed.data.id,
      admin.id,
      parsed.data.note,
    );
    refreshPages(parsed.data.id);
    return {
      ok: true,
      data: { resourceId: resource.id },
      message: geocoded
        ? `${resource.name} is now live in the directory.`
        : `${resource.name} is live, but its address could not be located, so it has no distance yet.`,
    };
  } catch (error) {
    return toError(error);
  }
}

export async function rejectResponseAction(input: {
  id: string;
  note: string;
}): Promise<ActionResult> {
  try {
    const admin = await assertAdmin("manageContent");
    const parsed = reviewSchema.safeParse(input);
    if (!parsed.success) return actionError(parsed.error.issues[0]?.message ?? "Invalid note.");
    await rejectResponse(parsed.data.id, admin.id, parsed.data.note);
    refreshPages(parsed.data.id);
    return { ok: true, message: "The response was rejected." };
  } catch (error) {
    return toError(error);
  }
}
