import posthog from "posthog-js";
import type { CategorySource } from "@/lib/analytics/category-events";
import type { CategorySummary } from "@/lib/directory/types";

/**
 * Records that a visitor used a category: once in PostHog (when it is configured) and
 * once in our own events table, which feeds the admin dashboard chart. Fire and forget,
 * so tracking can never slow down or break the page.
 */
export const trackCategoryUse = (category: CategorySummary, source: CategorySource) => {
  if (posthog.__loaded) {
    posthog.capture("category_used", {
      category: category.name,
      categorySlug: category.slug,
      source,
    });
  }
  void fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category: category.slug, source }),
    keepalive: true,
  }).catch(() => undefined);
};
