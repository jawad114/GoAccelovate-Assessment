import "server-only";
import { AdminStatus, ResponseStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import type { DashboardRange } from "@/lib/analytics/date-range";
import { countSessions, isPostHogApiConfigured } from "@/lib/analytics/posthog-api";

export type CategoryUsage = { category: string; count: number };

/**
 * Category use in the range from our own events table, most used first. Categories with
 * no use in the range are included with zero, so the least used are visible too.
 */
export const getCategoryUsage = async (range: DashboardRange): Promise<CategoryUsage[]> => {
  const [grouped, categories] = await Promise.all([
    db.analyticsEvent.groupBy({
      by: ["categoryName"],
      where: { createdAt: { gte: range.start, lt: range.end } },
      _count: { _all: true },
    }),
    db.category.findMany({ select: { name: true } }),
  ]);
  const counts = new Map(grouped.map((row) => [row.categoryName, row._count._all]));
  for (const category of categories) if (!counts.has(category.name)) counts.set(category.name, 0);
  return [...counts]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
};

export const getDashboardStats = async (range: DashboardRange) => {
  const [activeResources, totalResources, pendingResponses, newResponses, activeAdmins, sessions] =
    await Promise.all([
      db.resource.count({ where: { isActive: true } }),
      db.resource.count(),
      db.surveyResponse.count({ where: { status: ResponseStatus.PENDING } }),
      db.surveyResponse.count({ where: { createdAt: { gte: range.start, lt: range.end } } }),
      db.admin.count({ where: { status: AdminStatus.ACTIVE } }),
      countSessions(range.start, range.end),
    ]);
  return {
    activeResources,
    totalResources,
    pendingResponses,
    newResponses,
    activeAdmins,
    sessions,
    sessionsConfigured: isPostHogApiConfigured(),
  };
};

/** Years that have events, for the year filter. Always includes the current year. */
export const getEventYears = async () => {
  const oldest = await db.analyticsEvent.findFirst({
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });
  const current = new Date().getUTCFullYear();
  const first = Math.min(oldest?.createdAt.getUTCFullYear() ?? current, current);
  return Array.from({ length: current - first + 1 }, (_, index) => current - index);
};
