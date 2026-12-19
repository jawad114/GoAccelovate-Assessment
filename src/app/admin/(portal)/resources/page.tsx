import type { Metadata } from "next";
import { MapPinnedIcon } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ListFilters } from "@/components/admin/list-filters";
import { ResourcesTable } from "@/components/admin/resources-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PagePagination } from "@/components/shared/page-pagination";
import { firstParam, listHref, parseChoice, parsePage, parseSearch } from "@/lib/admin/list-params";
import {
  listAdminResources,
  listAllCategories,
  resourceStatuses,
} from "@/lib/admin/resource-query";
import { can } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Resources" };

export default async function ResourcesPage({ searchParams }: PageProps<"/admin/resources">) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const categories = await listAllCategories();
  const categorySlug = firstParam(params, "category");
  const query = {
    search: parseSearch(params),
    category: categories.some((category) => category.slug === categorySlug)
      ? categorySlug
      : undefined,
    status: parseChoice(params, "status", resourceStatuses),
    page: parsePage(params),
  };
  const { items, total, page, pageCount } = await listAdminResources(query);
  const filtered =
    query.search !== "" || query.category !== undefined || query.status !== undefined;

  return (
    <>
      <AdminPageHeader
        title="Resources"
        description="Live entries in the directory. Inactive resources are hidden from the home page straight away."
      />
      <ListFilters
        searchLabel="Search resources"
        searchPlaceholder="Name, category or address"
        filters={[
          {
            name: "category",
            label: "Category",
            allLabel: "All categories",
            options: categories.map((category) => ({ value: category.slug, label: category.name })),
          },
          {
            name: "status",
            label: "Status",
            allLabel: "Active and inactive",
            options: [
              { value: "active", label: "Active only" },
              { value: "inactive", label: "Inactive only" },
            ],
          },
        ]}
      />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total === 1 ? "1 resource" : `${total} resources`}
        {filtered ? " match your filters" : ""}
      </p>
      {items.length === 0 ? (
        <EmptyState
          icon={MapPinnedIcon}
          title={filtered ? "No resources match" : "No resources yet"}
          description={
            filtered
              ? "Try a different search, category or status."
              : "Approve a survey response to publish the first resource."
          }
        />
      ) : (
        <ResourcesTable rows={items} canEdit={can(admin.role, "manageContent")} />
      )}
      <PagePagination
        page={page}
        pageCount={pageCount}
        label="Resource pages"
        hrefForPage={(target) =>
          listHref("/admin/resources", {
            q: query.search,
            category: query.category,
            status: query.status,
            page: target,
          })
        }
      />
    </>
  );
}
