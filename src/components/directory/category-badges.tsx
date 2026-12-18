import { Badge } from "@/components/ui/badge";
import type { CategorySummary } from "@/lib/directory/types";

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
    <ul aria-label="Categories" className="flex flex-wrap gap-1.5">
      {shown.map((category) => (
        <li key={category.slug}>
          <Badge variant="secondary" className="h-auto py-1 whitespace-normal">
            {category.name}
          </Badge>
        </li>
      ))}
      {hidden > 0 ? (
        <li>
          <Badge variant="outline" className="h-auto py-1">
            +{hidden} more
          </Badge>
        </li>
      ) : null}
    </ul>
  );
}
