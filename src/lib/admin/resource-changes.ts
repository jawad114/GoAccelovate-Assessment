import "server-only";
import { recordAudit } from "@/lib/audit";
import { ensureCategoryIds } from "@/lib/categories";
import { db } from "@/lib/db";
import { geocodeAddress } from "@/lib/geocode";
import type { Answers } from "@/lib/survey/answers";
import type { SurveyDefinition } from "@/lib/survey/definition";
import { extractResourceFields } from "@/lib/survey/resource-fields";

/**
 * Saves edited answers and rebuilds the card columns and categories from them. The
 * address is only geocoded again when it changed, or when the last lookup failed.
 */
export const updateResourceAnswers = async (
  id: string,
  definition: SurveyDefinition,
  answers: Answers,
  actorId: string,
) => {
  const current = await db.resource.findUniqueOrThrow({
    where: { id },
    select: { address: true, latitude: true, longitude: true, geocodedAt: true },
  });
  const { categoryNames, ...columns } = extractResourceFields(definition, answers);
  const needsLookup = columns.address !== current.address || current.latitude === null;
  const coordinates = needsLookup ? await geocodeAddress(columns) : null;
  const location = needsLookup
    ? {
        latitude: coordinates?.latitude ?? null,
        longitude: coordinates?.longitude ?? null,
        geocodedAt: coordinates ? new Date() : null,
      }
    : {};

  return db.$transaction(async (tx) => {
    const categoryIds = await ensureCategoryIds(tx, categoryNames);
    await tx.resourceCategory.deleteMany({ where: { resourceId: id } });
    const resource = await tx.resource.update({
      where: { id },
      data: {
        ...columns,
        ...location,
        answers,
        categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
      },
      select: { id: true, name: true, latitude: true },
    });
    await recordAudit(
      {
        actorId,
        action: "resource.updated",
        entityType: "Resource",
        entityId: id,
        summary: `Edited "${resource.name}".`,
      },
      tx,
    );
    return { name: resource.name, located: resource.latitude !== null };
  });
};

export const setResourceActive = (id: string, isActive: boolean, actorId: string) =>
  db.$transaction(async (tx) => {
    const resource = await tx.resource.update({
      where: { id },
      data: { isActive },
      select: { name: true },
    });
    await recordAudit(
      {
        actorId,
        action: isActive ? "resource.activated" : "resource.deactivated",
        entityType: "Resource",
        entityId: id,
        summary: `${isActive ? "Activated" : "Deactivated"} "${resource.name}".`,
      },
      tx,
    );
    return resource;
  });

/** Deletes the resource. The original survey response is kept for the record. */
export const deleteResource = (id: string, actorId: string) =>
  db.$transaction(async (tx) => {
    const resource = await tx.resource.delete({ where: { id }, select: { name: true } });
    await recordAudit(
      {
        actorId,
        action: "resource.deleted",
        entityType: "Resource",
        entityId: id,
        summary: `Deleted "${resource.name}".`,
      },
      tx,
    );
    return resource;
  });
