import "server-only";
import { SurveyStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { parseSurveyDefinition } from "@/lib/survey/definition";

/**
 * The live version of a published survey: the newest SurveyVersion. Draft edits made in
 * the builder are not visible here until the survey is published again.
 */
export const findPublishedSurvey = async (surveyId: string) => {
  const survey = await db.survey.findFirst({
    where: { id: surveyId, status: SurveyStatus.PUBLISHED, deletedAt: null },
    select: {
      id: true,
      versions: { orderBy: { version: "desc" }, take: 1, select: { id: true, definition: true } },
    },
  });
  const version = survey?.versions[0];
  if (!survey || !version) return null;
  return {
    surveyId: survey.id,
    versionId: version.id,
    definition: parseSurveyDefinition(version.definition),
  };
};
