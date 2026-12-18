import "server-only";
import { pageSize } from "@/constants/app";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { dailySeed } from "@/lib/directory/daily-order";
import { buildDetailSections } from "@/lib/directory/detail-sections";
import type { DirectoryQuery, GeoPoint } from "@/lib/directory/search-params";
import type { CategorySummary, DirectoryPage, ResourceSummary } from "@/lib/directory/types";
import { resourceImageUrl } from "@/lib/images";
import { answersSchema } from "@/lib/survey/answers";
import { parseSurveyDefinition, type SurveyDefinition } from "@/lib/survey/definition";
import { formatOfficeHours, isOpenAt, timeZoneAbbreviation } from "@/lib/survey/office-hours";

const earthRadiusMiles = 3958.8;

/** Great-circle (haversine) distance in miles from `point` to each resource, NULL when the
 * resource has no coordinates. */
const distanceSql = ({ lat, lng }: GeoPoint) => Prisma.sql`
  ${earthRadiusMiles}::float8 * 2 * asin(sqrt(
    power(sin(radians(r."latitude" - ${lat}::float8) / 2), 2) +
    cos(radians(${lat}::float8)) * cos(radians(r."latitude")) *
    power(sin(radians(r."longitude" - ${lng}::float8) / 2), 2)
  ))`;

/** Escapes LIKE wildcards so a search for "50%" matches the text literally. */
const likePattern = (text: string) => `%${text.toLowerCase().replace(/[\\%_]/g, "\\$&")}%`;

const whereSql = (query: DirectoryQuery) => {
  const conditions = [Prisma.sql`r."isActive" = true`];
  if (query.q) conditions.push(Prisma.sql`r."searchText" LIKE ${likePattern(query.q)}`);
  if (query.category) {
    conditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM "ResourceCategory" rc
      JOIN "Category" c ON c."id" = rc."categoryId"
      WHERE rc."resourceId" = r."id" AND c."slug" = ${query.category}
    )`);
  }
  return Prisma.join(conditions, " AND ");
};

const orderSql = (query: DirectoryQuery, seed: string) => {
  switch (query.order) {
    case "name-asc":
      return Prisma.sql`lower(r."name") ASC, r."id" ASC`;
    case "name-desc":
      return Prisma.sql`lower(r."name") DESC, r."id" ASC`;
    case "distance-asc":
      return Prisma.sql`"distance" ASC NULLS LAST, r."id" ASC`;
    case "distance-desc":
      return Prisma.sql`"distance" DESC NULLS LAST, r."id" ASC`;
    default:
      // md5 of id + today's date: a stable shuffle for the whole day that changes daily.
      return Prisma.sql`md5(r."id" || ${seed}) ASC, r."id" ASC`;
  }
};

type IdRow = { id: string; distance: number | null };
type CountRow = { count: bigint };

const toSummary = (
  resource: Prisma.ResourceGetPayload<{ include: { categories: { include: { category: true } } } }>,
  definition: SurveyDefinition | undefined,
  distanceMiles: number | null,
  now: Date,
): ResourceSummary => {
  const parsedAnswers = answersSchema.safeParse(resource.answers);
  const answers = parsedAnswers.success ? parsedAnswers.data : {};
  const hours = {
    startDay: resource.hoursStartDay,
    endDay: resource.hoursEndDay,
    startTime: resource.hoursStartTime,
    endTime: resource.hoursEndTime,
  };
  const categories: CategorySummary[] = resource.categories
    .map(({ category }) => ({ name: category.name, slug: category.slug }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    id: resource.id,
    name: resource.name,
    subtitle: resource.subtitle,
    description: resource.description,
    address: resource.address,
    phone: resource.phone,
    website: resource.website,
    hours: formatOfficeHours(hours),
    timeZoneLabel: timeZoneAbbreviation(resource.timeZone, now),
    openNow: isOpenAt(hours, resource.timeZone, now),
    ageRanges: resource.ageRanges,
    waitTime: resource.waitTime,
    imageUrl: resourceImageUrl(resource.imagePath),
    hasCustomImage: Boolean(resource.imagePath),
    categories,
    distanceMiles: distanceMiles === null ? null : Math.round(distanceMiles * 10) / 10,
    sections: definition ? buildDetailSections(definition, answers) : [],
  };
};

/**
 * One page of active resources. Search, category filter, ordering (daily shuffle, name or
 * distance) and pagination all run in PostgreSQL; the page is then loaded with three
 * queries in total (ids, resources with categories, survey versions), so there is no N+1.
 */
export const listDirectory = async (
  query: DirectoryQuery,
  now = new Date(),
): Promise<DirectoryPage> => {
  const where = whereSql(query);
  const [countRow] = await db.$queryRaw<CountRow[]>`
    SELECT count(*) AS count FROM "Resource" r WHERE ${where}`;
  const total = Number(countRow?.count ?? 0);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(query.page, pageCount);

  const distance = query.location ? distanceSql(query.location) : Prisma.sql`NULL::float8`;
  const rows = await db.$queryRaw<IdRow[]>`
    SELECT r."id", ${distance} AS "distance"
    FROM "Resource" r
    WHERE ${where}
    ORDER BY ${orderSql(query, dailySeed(now))}
    LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`;

  if (rows.length === 0) return { resources: [], total, page, pageCount };

  const resources = await db.resource.findMany({
    where: { id: { in: rows.map((row) => row.id) } },
    include: { categories: { include: { category: true } } },
  });
  const versionIds = [...new Set(resources.map((resource) => resource.surveyVersionId))];
  const versions = await db.surveyVersion.findMany({
    where: { id: { in: versionIds } },
    select: { id: true, definition: true },
  });
  const definitions = new Map(
    versions.map((version) => [version.id, parseSurveyDefinition(version.definition)]),
  );
  const byId = new Map(resources.map((resource) => [resource.id, resource]));

  return {
    resources: rows.flatMap((row) => {
      const resource = byId.get(row.id);
      if (!resource) return [];
      return [toSummary(resource, definitions.get(resource.surveyVersionId), row.distance, now)];
    }),
    total,
    page,
    pageCount,
  };
};

/** Categories that have at least one active resource, for the filter dropdown. */
export const listDirectoryCategories = () =>
  db.category.findMany({
    where: { resources: { some: { resource: { isActive: true } } } },
    select: { name: true, slug: true },
    orderBy: { name: "asc" },
  });
