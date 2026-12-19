import { NextResponse, type NextRequest } from "next/server";
import { FieldType } from "@/generated/prisma/enums";
import { updateResourceAnswers } from "@/lib/admin/resource-changes";
import { getResourceForEdit } from "@/lib/admin/resource-query";
import { handleApiError } from "@/lib/api-errors";
import { assertAdmin } from "@/lib/auth/session";
import { isSameOrigin } from "@/lib/same-origin";
import { answersSchema, cleanAnswers, validateAnswers, type Answers } from "@/lib/survey/answers";
import { imageFieldName, submissionFieldNames } from "@/lib/survey/submission";
import { ImageUploadError, saveImage } from "@/lib/uploads";

const maxBodyBytes = 6 * 1024 * 1024;

const parseAnswers = (raw: FormDataEntryValue | null): Answers | null => {
  if (typeof raw !== "string") return null;
  try {
    const parsed = answersSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

/** Saves an admin's edits to a resource's answers, validated against its survey version. */
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext<"/api/admin/resources/[id]">,
) {
  try {
    const admin = await assertAdmin("manageContent");
    if (!isSameOrigin(request.headers)) {
      return NextResponse.json(
        { ok: false, error: "Cross-site request refused." },
        { status: 403 },
      );
    }
    if (Number(request.headers.get("content-length") ?? 0) > maxBodyBytes) {
      return NextResponse.json({ ok: false, error: "The upload is too large." }, { status: 413 });
    }
    const { id } = await params;
    const resource = await getResourceForEdit(id);
    if (!resource) {
      return NextResponse.json(
        { ok: false, error: "This resource no longer exists." },
        { status: 404 },
      );
    }

    const form = await request.formData();
    const submitted = parseAnswers(form.get(submissionFieldNames.answers));
    if (!submitted) {
      return NextResponse.json(
        { ok: false, error: "The answers could not be read." },
        { status: 400 },
      );
    }

    const { fields } = resource.definition;
    const answers: Answers = { ...submitted };
    const files = new Map<string, File>();
    for (const field of fields.filter((item) => item.type === FieldType.IMAGE)) {
      const file = form.get(imageFieldName(field.key));
      const existing = resource.answers[field.key]?.value;
      delete answers[field.key];
      if (file instanceof File && file.size > 0) {
        files.set(field.key, file);
        answers[field.key] = { value: file.name };
      } else if (typeof existing === "string" && submitted[field.key]?.value === existing) {
        // Keep the stored image only if the client sent back exactly the stored name.
        answers[field.key] = { value: existing };
      }
    }

    const fieldErrors = validateAnswers(fields, answers);
    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        { ok: false, error: "Please correct the highlighted answers.", fieldErrors },
        { status: 422 },
      );
    }
    for (const [key, file] of files) {
      try {
        answers[key] = { value: await saveImage(file) };
      } catch (error) {
        if (!(error instanceof ImageUploadError)) throw error;
        return NextResponse.json(
          { ok: false, error: error.message, fieldErrors: { [key]: error.message } },
          { status: 422 },
        );
      }
    }

    const result = await updateResourceAnswers(
      id,
      resource.definition,
      cleanAnswers(fields, answers),
      admin.id,
    );
    return NextResponse.json({
      ok: true,
      message: result.located
        ? `${result.name} was saved.`
        : `${result.name} was saved, but its address could not be located, so it has no distance.`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
