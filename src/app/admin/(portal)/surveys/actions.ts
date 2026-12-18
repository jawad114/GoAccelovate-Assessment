"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { actionError, type ActionResult } from "@/lib/action-result";
import {
  createSurvey,
  deleteSurvey,
  duplicateSurvey,
  publishSurvey,
  saveSurveyDraft,
  SurveyChangeError,
  unpublishSurvey,
} from "@/lib/admin/survey-changes";
import { assertAdmin, AuthorisationError } from "@/lib/auth/session";
import type { SurveyDraft } from "@/lib/survey/builder";

const idSchema = z.string().min(1).max(40);

const refreshPages = (id?: string) => {
  revalidatePath("/admin/surveys");
  if (id) revalidatePath(`/admin/surveys/${id}`);
  // The public header links to the newest published survey.
  revalidatePath("/", "layout");
};

const toError = (error: unknown) => {
  if (error instanceof AuthorisationError || error instanceof SurveyChangeError) {
    return actionError(error.message);
  }
  if (error instanceof z.ZodError) return actionError("The request was not valid.");
  throw error;
};

export async function createSurveyAction() {
  const admin = await assertAdmin("manageContent");
  const survey = await createSurvey(admin.id);
  refreshPages();
  redirect(`/admin/surveys/${survey.id}`);
}

export async function saveSurveyDraftAction(id: string, draft: SurveyDraft): Promise<ActionResult> {
  try {
    const admin = await assertAdmin("manageContent");
    await saveSurveyDraft(idSchema.parse(id), draft, admin.id);
    refreshPages(id);
    return { ok: true, message: "Draft saved. Publish to update the live form." };
  } catch (error) {
    return toError(error);
  }
}

export async function publishSurveyAction(id: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin("manageContent");
    const { version } = await publishSurvey(idSchema.parse(id), admin.id);
    refreshPages(id);
    return { ok: true, message: `Published as version ${version}. The live form now uses it.` };
  } catch (error) {
    return toError(error);
  }
}

export async function unpublishSurveyAction(id: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin("manageContent");
    await unpublishSurvey(idSchema.parse(id), admin.id);
    refreshPages(id);
    return { ok: true, message: "Unpublished. The public form no longer accepts responses." };
  } catch (error) {
    return toError(error);
  }
}

export async function duplicateSurveyAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const admin = await assertAdmin("manageContent");
    const copy = await duplicateSurvey(idSchema.parse(id), admin.id);
    refreshPages();
    return {
      ok: true,
      message: "Survey duplicated as an unpublished draft.",
      data: { id: copy.id },
    };
  } catch (error) {
    return toError(error);
  }
}

export async function deleteSurveyAction(id: string): Promise<ActionResult> {
  try {
    const admin = await assertAdmin("manageContent");
    await deleteSurvey(idSchema.parse(id), admin.id);
    refreshPages(id);
    return { ok: true, message: "Survey deleted. Its existing responses are kept." };
  } catch (error) {
    return toError(error);
  }
}
