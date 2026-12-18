import "server-only";
import { ResponseStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { pagination } from "@/lib/admin/list-params";
import { buildDetailSections } from "@/lib/directory/detail-sections";
import { answersSchema, type Answers } from "@/lib/survey/answers";
import { parseSurveyDefinition, type SurveyDefinition } from "@/lib/survey/definition";
import { extractResourceFields } from "@/lib/survey/resource-fields";

export const responseStatuses = [
  ResponseStatus.PENDING,
  ResponseStatus.APPROVED,
  ResponseStatus.REJECTED,
] as const;

export type ResponseListQuery = { search: string; status?: ResponseStatus; page: number };

export type ResponseRow = {
  id: string;
  name: string;
  address: string;
  categories: string[];
  status: ResponseStatus;
  surveyTitle: string;
  version: number;
  submittedAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
};

const parseAnswers = (value: unknown): Answers => {
  const parsed = answersSchema.safeParse(value);
  return parsed.success ? parsed.data : {};
};

/**
 * One page of responses with a count, filtered on the server. Versions are loaded once
 * for the whole page so the card name and address cost no extra query per row.
 */
export const listResponses = async (query: ResponseListQuery) => {
  const where: Prisma.SurveyResponseWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.search ? { searchText: { contains: query.search.toLowerCase() } } : {}),
  };
  const [total, counts] = await Promise.all([
    db.surveyResponse.count({ where }),
    db.surveyResponse.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const { page, pageCount, skip, take } = pagination(query.page, total);

  const rows = await db.surveyResponse.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
    select: {
      id: true,
      answers: true,
      status: true,
      createdAt: true,
      reviewedAt: true,
      surveyVersionId: true,
      reviewedBy: { select: { name: true } },
    },
  });

  const versionIds = [...new Set(rows.map((row) => row.surveyVersionId))];
  const versions = await db.surveyVersion.findMany({
    where: { id: { in: versionIds } },
    select: { id: true, version: true, definition: true },
  });
  const versionById = new Map(
    versions.map((version) => [
      version.id,
      { number: version.version, definition: parseSurveyDefinition(version.definition) },
    ]),
  );

  const items: ResponseRow[] = rows.flatMap((row) => {
    const version = versionById.get(row.surveyVersionId);
    if (!version) return [];
    const fields = extractResourceFields(version.definition, parseAnswers(row.answers));
    return [
      {
        id: row.id,
        name: fields.name,
        address: fields.address,
        categories: fields.categoryNames,
        status: row.status,
        surveyTitle: version.definition.title,
        version: version.number,
        submittedAt: row.createdAt.toISOString(),
        reviewedBy: row.reviewedBy?.name ?? null,
        reviewedAt: row.reviewedAt?.toISOString() ?? null,
      },
    ];
  });

  const statusCounts = Object.fromEntries(
    responseStatuses.map((status) => [
      status,
      counts.find((count) => count.status === status)?._count._all ?? 0,
    ]),
  ) as Record<ResponseStatus, number>;

  return { items, total, page, pageCount, statusCounts };
};

export type ResponseDetail = {
  id: string;
  status: ResponseStatus;
  name: string;
  address: string;
  categories: string[];
  imagePath: string | null;
  surveyTitle: string;
  version: number;
  submittedAt: string;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  resourceId: string | null;
  sections: ReturnType<typeof buildDetailSections>;
};

/** A response with every answer grouped by the sections of the version it was submitted with. */
export const getResponseDetail = async (id: string): Promise<ResponseDetail | null> => {
  const row = await db.surveyResponse.findUnique({
    where: { id },
    include: {
      surveyVersion: { select: { version: true, definition: true } },
      reviewedBy: { select: { name: true } },
      resource: { select: { id: true } },
    },
  });
  if (!row) return null;
  const definition: SurveyDefinition = parseSurveyDefinition(row.surveyVersion.definition);
  const answers = parseAnswers(row.answers);
  const fields = extractResourceFields(definition, answers);
  return {
    id: row.id,
    status: row.status,
    name: fields.name,
    address: fields.address,
    categories: fields.categoryNames,
    imagePath: row.imagePath,
    surveyTitle: definition.title,
    version: row.surveyVersion.version,
    submittedAt: row.createdAt.toISOString(),
    reviewNote: row.reviewNote,
    reviewedBy: row.reviewedBy?.name ?? null,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    resourceId: row.resource?.id ?? null,
    sections: buildDetailSections(definition, answers),
  };
};
