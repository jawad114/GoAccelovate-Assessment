import "server-only";
import { SurveyStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

/** The most recently published survey, linked from the site header as "List your practice". */
export const findFeaturedSurveyId = async () => {
  const survey = await db.survey.findFirst({
    where: { status: SurveyStatus.PUBLISHED, deletedAt: null },
    orderBy: { publishedAt: "desc" },
    select: { id: true },
  });
  return survey?.id ?? null;
};
