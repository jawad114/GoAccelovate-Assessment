import "server-only";
import { ResponseStatus } from "@/generated/prisma/enums";
import { recordAudit } from "@/lib/audit";
import { ensureCategoryIds } from "@/lib/categories";
import { db } from "@/lib/db";
import { geocodeAddress } from "@/lib/geocode";
import { answersSchema } from "@/lib/survey/answers";
import { parseSurveyDefinition } from "@/lib/survey/definition";
import { extractResourceFields } from "@/lib/survey/resource-fields";

export class ReviewConflictError extends Error {}

/**
 * Approves a pending (or previously rejected) response and publishes it as a live
 * resource. Geocoding runs before the transaction so a slow lookup never holds it open;
 * the status check inside the transaction stops two admins approving the same response.
 */
export const approveResponse = async (id: string, reviewerId: string, note: string | null) => {
  const response = await db.surveyResponse.findUnique({
    where: { id },
    include: { surveyVersion: { select: { definition: true } } },
  });
  if (!response || response.status === ResponseStatus.APPROVED) {
    throw new ReviewConflictError("This response has already been approved.");
  }
  const definition = parseSurveyDefinition(response.surveyVersion.definition);
  const answers = answersSchema.parse(response.answers);
  const { categoryNames, ...columns } = extractResourceFields(definition, answers);
  const coordinates = await geocodeAddress(columns);
  const reviewedAt = new Date();

  return db.$transaction(async (tx) => {
    const updated = await tx.surveyResponse.updateMany({
      where: { id, status: { not: ResponseStatus.APPROVED } },
      data: {
        status: ResponseStatus.APPROVED,
        reviewNote: note,
        reviewedById: reviewerId,
        reviewedAt,
      },
    });
    if (updated.count === 0) {
      throw new ReviewConflictError("This response has already been approved.");
    }
    const categoryIds = await ensureCategoryIds(tx, categoryNames);
    const resource = await tx.resource.create({
      data: {
        ...columns,
        responseId: id,
        surveyVersionId: response.surveyVersionId,
        answers,
        latitude: coordinates?.latitude ?? null,
        longitude: coordinates?.longitude ?? null,
        geocodedAt: coordinates ? reviewedAt : null,
        categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
      },
      select: { id: true, name: true },
    });
    await recordAudit(
      {
        actorId: reviewerId,
        action: "response.approved",
        entityType: "SurveyResponse",
        entityId: id,
        summary: `Approved "${resource.name}" and published it to the directory.`,
        metadata: { resourceId: resource.id, geocoded: coordinates !== null },
      },
      tx,
    );
    return { resource, geocoded: coordinates !== null };
  });
};

/** Rejects a pending response. Approved responses are managed from Resources instead. */
export const rejectResponse = async (id: string, reviewerId: string, note: string | null) =>
  db.$transaction(async (tx) => {
    const updated = await tx.surveyResponse.updateMany({
      where: { id, status: ResponseStatus.PENDING },
      data: {
        status: ResponseStatus.REJECTED,
        reviewNote: note,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
      },
    });
    if (updated.count === 0) {
      throw new ReviewConflictError("Only pending responses can be rejected.");
    }
    await recordAudit(
      {
        actorId: reviewerId,
        action: "response.rejected",
        entityType: "SurveyResponse",
        entityId: id,
        summary: note ? `Rejected a response: ${note}` : "Rejected a response.",
      },
      tx,
    );
  });
