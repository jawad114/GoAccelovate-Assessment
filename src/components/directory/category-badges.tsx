import type { CategorySummary } from "@/lib/directory/types";

/** Categories as one quiet line of text, separated by dots. */
export function CategoryBadges({
  categories,
  limit,
}: {
  categories: CategorySummary[];
  limit?: number;
}) {
  if (categories.length === 0) return null;
  const shown = limit ? categories.slice(0, limit) : categories;
  const hidden = categories.length - shown.length;
  return (
    <ul
      aria-label="Categories"
      className="flex flex-wrap gap-x-1.5 text-sm font-medium text-primary [&>li+li]:before:mr-1.5 [&>li+li]:before:text-muted-foreground [&>li+li]:before:content-['·']"
    >
      {shown.map((category) => (
        <li key={category.slug}>{category.name}</li>
      ))}
      {hidden > 0 ? <li className="text-muted-foreground">+{hidden} more</li> : null}
    </ul>
  );
}
