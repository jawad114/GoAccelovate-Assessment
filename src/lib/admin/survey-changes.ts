import "server-only";
import { SurveyStatus } from "@/generated/prisma/enums";
import { recordAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import {
  assignOptionValues,
  findDraftIssues,
  surveyDraftSchema,
  type SurveyDraft,
} from "@/lib/survey/builder";
import { fieldCreateInput, snapshotDefinition } from "@/lib/survey/snapshot";

export class SurveyChangeError extends Error {}

const issuesMessage = (draft: SurveyDraft, forPublishing: boolean) => {
  const issues = findDraftIssues(draft, forPublishing);
  return issues.length > 0 ? issues.map((issue) => issue.message).join(" ") : null;
};

const loadSurvey = (id: string) =>
  db.survey.findFirst({
    where: { id, deletedAt: null },
    include: { fields: { include: { options: true } } },
  });

export const createSurvey = async (actorId: string) =>
  db.$transaction(async (tx) => {
    const survey = await tx.survey.create({
      data: {
        title: "Untitled survey",
        introText: "",
        closingMessage: "Thank you for completing the survey.",
        termsText: "",
      },
      select: { id: true },
    });
    await recordAudit(
      {
        actorId,
        action: "survey.created",
        entityType: "Survey",
        entityId: survey.id,
        summary: "Created a new survey.",
      },
      tx,
    );
    return survey;
  });

/**
 * Replaces the survey's editable draft. Fields are matched by their stable key so a field
 * keeps its identity when it is renamed or moved; published versions are never touched,
 * so existing responses stay readable.
 */
export const saveSurveyDraft = async (id: string, input: SurveyDraft, actorId: string) => {
  const problem = issuesMessage(input, false);
  if (problem) throw new SurveyChangeError(problem);
  const draft = surveyDraftSchema.parse(input);
  const survey = await loadSurvey(id);
  if (!survey) throw new SurveyChangeError("This survey no longer exists.");

  const incomingKeys = new Set(draft.fields.map((field) => field.key));
  await db.$transaction(async (tx) => {
    await tx.surveyField.deleteMany({ where: { surveyId: id, key: { notIn: [...incomingKeys] } } });
    for (const [position, field] of draft.fields.entries()) {
      const create = fieldCreateInput(
        { ...field, options: assignOptionValues(field.options) },
        position,
      );
      const { options, key, ...columns } = create;
      const saved = await tx.surveyField.upsert({
        where: { surveyId_key: { surveyId: id, key } },
        create: { ...create, surveyId: id },
        update: columns,
        select: { id: true },
      });
      // Options are cheap to rebuild; their values (what answers store) stay the same.
      await tx.fieldOption.deleteMany({ where: { fieldId: saved.id } });
      if (options.create.length > 0) {
        await tx.fieldOption.createMany({
          data: options.create.map((option) => ({ ...option, fieldId: saved.id })),
        });
      }
    }
    await tx.survey.update({
      where: { id },
      data: {
        title: draft.title,
        introText: draft.introText,
        deadlineText: draft.deadlineText,
        contactName: draft.contactName,
        contactEmail: draft.contactEmail,
        closingMessage: draft.closingMessage,
        termsText: draft.termsText,
        hasUnpublishedChanges: true,
      },
    });
    await recordAudit(
      {
        actorId,
        action: "survey.saved",
        entityType: "Survey",
        entityId: id,
        summary: `Saved changes to "${draft.title}".`,
      },
      tx,
    );
  });
};

/** Freezes the current draft as a new version and makes it the live form. */
export const publishSurvey = async (id: string, actorId: string) => {
  const survey = await loadSurvey(id);
  if (!survey) throw new SurveyChangeError("This survey no longer exists.");
  const definition = snapshotDefinition(survey);
  const problem = issuesMessage(definition, true);
  if (problem) throw new SurveyChangeError(problem);

  return db.$transaction(async (tx) => {
    const latest = await tx.surveyVersion.findFirst({
      where: { surveyId: id },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    const version = (latest?.version ?? 0) + 1;
    await tx.surveyVersion.create({
      data: { surveyId: id, version, definition, publishedById: actorId },
    });
    await tx.survey.update({
      where: { id },
      data: {
        status: SurveyStatus.PUBLISHED,
        hasUnpublishedChanges: false,
        publishedAt: new Date(),
      },
    });
    await recordAudit(
      {
        actorId,
        action: "survey.published",
        entityType: "Survey",
        entityId: id,
        summary: `Published "${definition.title}" as version ${version}.`,
      },
      tx,
    );
    return { version };
  });
};

export const unpublishSurvey = (id: string, actorId: string) =>
  db.$transaction(async (tx) => {
    const survey = await tx.survey.update({
      where: { id },
      data: { status: SurveyStatus.DRAFT },
      select: { title: true },
    });
    await recordAudit(
      {
        actorId,
        action: "survey.unpublished",
        entityType: "Survey",
        entityId: id,
        summary: `Unpublished "${survey.title}".`,
      },
      tx,
    );
  });

/** Copies the draft (not the responses) into a new unpublished survey. */
export const duplicateSurvey = async (id: string, actorId: string) => {
  const survey = await loadSurvey(id);
  if (!survey) throw new SurveyChangeError("This survey no longer exists.");
  const definition = snapshotDefinition(survey);
  return db.$transaction(async (tx) => {
    const { fields, ...texts } = definition;
    const copy = await tx.survey.create({
      data: {
        ...texts,
        title: `${definition.title} (copy)`.slice(0, 200),
        fields: { create: fields.map((field, position) => fieldCreateInput(field, position)) },
      },
      select: { id: true },
    });
    await recordAudit(
      {
        actorId,
        action: "survey.duplicated",
        entityType: "Survey",
        entityId: copy.id,
        summary: `Duplicated "${definition.title}".`,
      },
      tx,
    );
    return copy;
  });
};

/**
 * Soft delete: the survey disappears from the builder and the public site, but its
 * versions stay so existing responses and resources remain readable.
 */
export const deleteSurvey = (id: string, actorId: string) =>
  db.$transaction(async (tx) => {
    const survey = await tx.survey.update({
      where: { id },
      data: { deletedAt: new Date(), status: SurveyStatus.DRAFT },
      select: { title: true },
    });
    await recordAudit(
      {
        actorId,
        action: "survey.deleted",
        entityType: "Survey",
        entityId: id,
        summary: `Deleted "${survey.title}".`,
      },
      tx,
    );
  });
