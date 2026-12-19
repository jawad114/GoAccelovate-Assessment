import { AnalyticsEventType } from "@/generated/prisma/enums";

/** How a visitor used a category on the home page. */
export const categorySources = ["filter", "search", "view"] as const;
export type CategorySource = (typeof categorySources)[number];

export const eventTypeForSource: Record<CategorySource, AnalyticsEventType> = {
  filter: AnalyticsEventType.CATEGORY_FILTER,
  search: AnalyticsEventType.CATEGORY_SEARCH,
  view: AnalyticsEventType.CATEGORY_VIEW,
};

export const eventTypeLabels: Record<AnalyticsEventType, string> = {
  [AnalyticsEventType.CATEGORY_FILTER]: "Filtered by",
  [AnalyticsEventType.CATEGORY_SEARCH]: "Searched for",
  [AnalyticsEventType.CATEGORY_VIEW]: "Viewed a resource in",
};
