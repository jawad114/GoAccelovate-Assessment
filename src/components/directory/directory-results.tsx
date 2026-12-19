import Link from "next/link";
import { SearchXIcon } from "lucide-react";
import { ResourceCard } from "@/components/directory/resource-card";
import { ResourceListRow } from "@/components/directory/resource-list-row";
import { EmptyState } from "@/components/shared/empty-state";
import { PagePagination } from "@/components/shared/page-pagination";
import { Button } from "@/components/ui/button";
import { pageSize } from "@/constants/app";
import { listDirectory } from "@/lib/directory/resource-query";
import { toDirectorySearch, type DirectoryQuery } from "@/lib/directory/search-params";

export async function DirectoryResults({ query }: { query: DirectoryQuery }) {
  const { resources, total, page, pageCount } = await listDirectory(query);
  const hasFilters = Boolean(query.q || query.category);

  if (total === 0) {
    return (
      <EmptyState
        icon={SearchXIcon}
        title={hasFilters ? "No resources match your search" : "No resources yet"}
        description={
          hasFilters
            ? "Try a different name, city or ZIP code, or clear the filters to see everything."
            : "Approved listings will appear here. Check back soon."
        }
        action={
          hasFilters ? (
            <Button asChild variant="outline">
              <Link href={toDirectorySearch({ ...query, q: "", category: null, page: 1 }) || "/"}>
                Clear search and filters
              </Link>
            </Button>
          ) : null
        }
      />
    );
  }

  const from = (page - 1) * pageSize + 1;
  const to = from + resources.length - 1;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing <strong className="text-foreground">{from}</strong>–
        <strong className="text-foreground">{to}</strong> of{" "}
        <strong className="text-foreground">{total}</strong> resources
      </p>

      {query.view === "card" ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {resources.map((resource, index) => (
            <li key={resource.id}>
              <ResourceCard resource={resource} priority={index < 2} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-col gap-3">
          {resources.map((resource) => (
            <li key={resource.id}>
              <ResourceListRow resource={resource} />
            </li>
          ))}
        </ul>
      )}

      <PagePagination
        page={page}
        pageCount={pageCount}
        label="Directory pages"
        hrefForPage={(target) => `/${toDirectorySearch({ ...query, page: target })}`}
      />
    </div>
  );
}
