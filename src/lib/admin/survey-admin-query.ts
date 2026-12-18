import "server-only";
import { SurveyStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import type { SurveyDraft } from "@/lib/survey/builder";
import { snapshotDefinition } from "@/lib/survey/snapshot";

export type SurveyListItem = {
  id: string;
  title: string;
  status: SurveyStatus;
  hasUnpublishedChanges: boolean;
  latestVersion: number | null;
  fieldCount: number;
  responseCount: number;
  pendingCount: number;
  updatedAt: string;
};

/** Every survey that has not been deleted, newest first, with counts in two grouped queries. */
export const listSurveys = async (): Promise<SurveyListItem[]> => {
  const surveys = await db.survey.findMany({
    where: { deletedAt: null },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      status: true,
      hasUnpublishedChanges: true,
      updatedAt: true,
      _count: { select: { fields: true, responses: true } },
      versions: { orderBy: { version: "desc" }, take: 1, select: { version: true } },
    },
  });
  const pending = await db.surveyResponse.groupBy({
    by: ["surveyId"],
    where: { status: "PENDING", surveyId: { in: surveys.map((survey) => survey.id) } },
    _count: { _all: true },
  });
  const pendingBySurvey = new Map(pending.map((row) => [row.surveyId, row._count._all]));
  return surveys.map((survey) => ({
    id: survey.id,
    title: survey.title,
    status: survey.status,
    hasUnpublishedChanges: survey.hasUnpublishedChanges,
    latestVersion: survey.versions[0]?.version ?? null,
    fieldCount: survey._count.fields,
    responseCount: survey._count.responses,
    pendingCount: pendingBySurvey.get(survey.id) ?? 0,
    updatedAt: survey.updatedAt.toISOString(),
  }));
};

export type SurveyForBuilder = {
  id: string;
  status: SurveyStatus;
  hasUnpublishedChanges: boolean;
  latestVersion: number | null;
  responseCount: number;
  updatedAt: string;
  draft: SurveyDraft;
};

/** The editable draft of a survey, in the same shape the builder edits. */
export const getSurveyForBuilder = async (id: string): Promise<SurveyForBuilder | null> => {
  const survey = await db.survey.findFirst({
    where: { id, deletedAt: null },
    include: {
      fields: { include: { options: true } },
      versions: { orderBy: { version: "desc" }, take: 1, select: { version: true } },
      _count: { select: { responses: true } },
    },
  });
  if (!survey) return null;
  return {
    id: survey.id,
    status: survey.status,
    hasUnpublishedChanges: survey.hasUnpublishedChanges,
    latestVersion: survey.versions[0]?.version ?? null,
    responseCount: survey._count.responses,
    updatedAt: survey.updatedAt.toISOString(),
    draft: snapshotDefinition(survey),
  };
};
