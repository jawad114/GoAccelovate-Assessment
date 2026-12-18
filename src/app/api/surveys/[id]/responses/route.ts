import { NextResponse, type NextRequest } from "next/server";
import { FieldType, NotificationType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { notifyAdmins } from "@/lib/notifications";
import { clientKey, rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { answersSchema, cleanAnswers, validateAnswers, type Answers } from "@/lib/survey/answers";
import { findPublishedSurvey } from "@/lib/survey/public-survey";
import { extractResourceFields } from "@/lib/survey/resource-fields";
import {
  imageFieldName,
  minimumFillMilliseconds,
  submissionFieldNames,
  type SubmissionResult,
} from "@/lib/survey/submission";
import { ImageUploadError, saveImage } from "@/lib/uploads";

/** Answers JSON plus at most a few images; anything larger is rejected before parsing. */
const maxBodyBytes = 6 * 1024 * 1024;

const reply = (result: SubmissionResult, status: number, headers?: HeadersInit) =>
  NextResponse.json(result, { status, headers });

const parseAnswers = (raw: FormDataEntryValue | null): Answers | null => {
  if (typeof raw !== "string") return null;
  try {
    const parsed = answersSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

/**
 * Public survey submission. Rate limited per IP, protected by a honeypot field and a
 * minimum fill time, validated against the published version on the server, and stored
 * as PENDING until an admin reviews it.
 */
export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/api/surveys/[id]/responses">,
) {
  const { id } = await params;

  const limit = await rateLimit("survey-submit", clientKey(request.headers), 5, 600);
  if (!limit.allowed) {
    return reply(
      {
        ok: false,
        error: "You have sent several submissions in a short time. Please try again later.",
      },
      429,
      { "Retry-After": String(retryAfterSeconds(limit)) },
    );
  }

  if (Number(request.headers.get("content-length") ?? 0) > maxBodyBytes) {
    return reply({ ok: false, error: "The submission is too large." }, 413);
  }

  const survey = await findPublishedSurvey(id);
  if (!survey) {
    return reply({ ok: false, error: "This survey is not accepting responses." }, 404);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply({ ok: false, error: "The submission could not be read." }, 400);
  }

  const successMessage = survey.definition.closingMessage;
  const honeypot = form.get(submissionFieldNames.honeypot);
  const startedAt = Number(form.get(submissionFieldNames.startedAt));
  const tooFast = !Number.isFinite(startedAt) || Date.now() - startedAt < minimumFillMilliseconds;
  if ((typeof honeypot === "string" && honeypot.trim() !== "") || tooFast) {
    // Look successful so automated senders get no signal, but store nothing.
    return reply({ ok: true, message: successMessage }, 201);
  }

  const submitted = parseAnswers(form.get(submissionFieldNames.answers));
  if (!submitted) {
    return reply({ ok: false, error: "The answers could not be read. Please try again." }, 400);
  }

  const { fields } = survey.definition;
  const imageFields = fields.filter((field) => field.type === FieldType.IMAGE);
  const files = new Map<string, File>();
  const answers: Answers = { ...submitted };
  for (const field of imageFields) {
    // Image answers only ever come from an uploaded file, never from submitted text.
    delete answers[field.key];
    const file = form.get(imageFieldName(field.key));
    if (file instanceof File && file.size > 0) {
      files.set(field.key, file);
      answers[field.key] = { value: file.name };
    }
  }

  const fieldErrors = validateAnswers(fields, answers);
  if (Object.keys(fieldErrors).length > 0) {
    return reply({ ok: false, error: "Please correct the highlighted answers.", fieldErrors }, 422);
  }

  for (const [key, file] of files) {
    try {
      answers[key] = { value: await saveImage(file) };
    } catch (error) {
      if (!(error instanceof ImageUploadError)) throw error;
      return reply({ ok: false, error: error.message, fieldErrors: { [key]: error.message } }, 422);
    }
  }

  const cleaned = cleanAnswers(fields, answers);
  const card = extractResourceFields(survey.definition, cleaned);
  const firstImage = imageFields.map((field) => cleaned[field.key]?.value).find(Boolean);

  await db.surveyResponse.create({
    data: {
      surveyId: survey.surveyId,
      surveyVersionId: survey.versionId,
      answers: cleaned,
      searchText: card.searchText,
      imagePath: typeof firstImage === "string" ? firstImage : null,
    },
  });

  await notifyAdmins({
    type: NotificationType.NEW_RESPONSE,
    title: "New survey response",
    body: `${card.name} is waiting for review.`,
    link: "/admin/responses?status=PENDING",
  });

  return reply({ ok: true, message: successMessage }, 201);
}
