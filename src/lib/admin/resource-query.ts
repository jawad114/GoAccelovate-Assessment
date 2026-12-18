import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { pagination } from "@/lib/admin/list-params";
import { answersSchema, type Answers } from "@/lib/survey/answers";
import { parseSurveyDefinition, type SurveyDefinition } from "@/lib/survey/definition";

export const resourceStatuses = ["active", "inactive"] as const;
export type ResourceStatusFilter = (typeof resourceStatuses)[number];

export type ResourceListQuery = {
  search: string;
  category?: string;
  status?: ResourceStatusFilter;
  page: number;
};

export type AdminResourceRow = {
  id: string;
  name: string;
  address: string;
  categories: string[];
  isActive: boolean;
  located: boolean;
  updatedAt: string;
};

/** One page of resources (10 per page) with search, category and status filters. */
export const listAdminResources = async (query: ResourceListQuery) => {
  const where: Prisma.ResourceWhereInput = {
    ...(query.search ? { searchText: { contains: query.search.toLowerCase() } } : {}),
    ...(query.category ? { categories: { some: { category: { slug: query.category } } } } : {}),
    ...(query.status ? { isActive: query.status === "active" } : {}),
  };
  const total = await db.resource.count({ where });
  const { page, pageCount, skip, take } = pagination(query.page, total);
  const rows = await db.resource.findMany({
    where,
    orderBy: [{ name: "asc" }, { id: "asc" }],
    skip,
    take,
    select: {
      id: true,
      name: true,
      address: true,
      isActive: true,
      latitude: true,
      updatedAt: true,
      categories: { select: { category: { select: { name: true } } } },
    },
  });
  const items: AdminResourceRow[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    address: row.address,
    categories: row.categories.map((link) => link.category.name).sort(),
    isActive: row.isActive,
    located: row.latitude !== null,
    updatedAt: row.updatedAt.toISOString(),
  }));
  return { items, total, page, pageCount };
};

export const listAllCategories = () =>
  db.category.findMany({ select: { name: true, slug: true }, orderBy: { name: "asc" } });

export type ResourceForEdit = {
  id: string;
  name: string;
  isActive: boolean;
  located: boolean;
  responseId: string | null;
  definition: SurveyDefinition;
  answers: Answers;
};

/** A resource with the survey version it was created from, ready for the edit form. */
export const getResourceForEdit = async (id: string): Promise<ResourceForEdit | null> => {
  const row = await db.resource.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      isActive: true,
      latitude: true,
      responseId: true,
      answers: true,
      surveyVersion: { select: { definition: true } },
    },
  });
  if (!row) return null;
  const answers = answersSchema.safeParse(row.answers);
  return {
    id: row.id,
    name: row.name,
    isActive: row.isActive,
    located: row.latitude !== null,
    responseId: row.responseId,
    definition: parseSurveyDefinition(row.surveyVersion.definition),
    answers: answers.success ? answers.data : {},
  };
};
