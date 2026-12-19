"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { actionError, type ActionResult } from "@/lib/action-result";
import { deleteResource, setResourceActive } from "@/lib/admin/resource-changes";
import { assertAdmin, AuthorisationError } from "@/lib/auth/session";

const idSchema = z.string().min(1).max(40);

const refreshPages = () => {
  revalidatePath("/admin/resources", "layout");
  revalidatePath("/");
};

const toError = (error: unknown) => {
  if (error instanceof AuthorisationError) return actionError(error.message);
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    return actionError("This resource no longer exists.");
  }
  throw error;
};

export async function setResourceActiveAction(
  id: string,
  isActive: boolean,
): Promise<ActionResult> {
  try {
    const admin = await assertAdmin("manageContent");
    const resource = await setResourceActive(
      idSchema.parse(id),
      z.boolean().parse(isActive),
      admin.id,
    );
    refreshPages();
    return {
      ok: true,
      message: isActive
        ? `${resource.name} is visible on the home page again.`
        : `${resource.name} is hidden from the home page.`,
    };
  } catch (error) {
    return toError(error);
  }
}

export async function deleteResourceAction(id: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin("manageContent");
    const resource = await deleteResource(idSchema.parse(id), admin.id);
    refreshPages();
    return { ok: true, message: `${resource.name} was deleted.` };
  } catch (error) {
    return toError(error);
  }
}
