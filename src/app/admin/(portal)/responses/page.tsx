import type { Metadata } from "next";
import { InboxIcon } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ListFilters } from "@/components/admin/list-filters";
import { responseStatusLabels } from "@/components/admin/response-status-badge";
import { ResponsesTable } from "@/components/admin/responses-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PagePagination } from "@/components/shared/page-pagination";
import { listHref, parseChoice, parsePage, parseSearch } from "@/lib/admin/list-params";
import { listResponses, responseStatuses } from "@/lib/admin/response-query";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Survey responses" };

export default async function ResponsesPage({ searchParams }: PageProps<"/admin/responses">) {
  await requireAdmin();
  const params = await searchParams;
  const query = {
    search: parseSearch(params),
    status: parseChoice(params, "status", responseStatuses),
    page: parsePage(params),
  };
  const { items, total, page, pageCount, statusCounts } = await listResponses(query);
  const filtered = query.search !== "" || query.status !== undefined;

  return (
    <>
      <AdminPageHeader
        title="Survey responses"
        description={`${statusCounts.PENDING} waiting for review · ${statusCounts.APPROVED} approved · ${statusCounts.REJECTED} rejected`}
      />
      <ListFilters
        searchLabel="Search responses"
        searchPlaceholder="Practice name, category or address"
        filters={[
          {
            name: "status",
            label: "Status",
            allLabel: "All statuses",
            options: responseStatuses.map((status) => ({
              value: status,
              label: `${responseStatusLabels[status]} (${statusCounts[status]})`,
            })),
          },
        ]}
      />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total === 1 ? "1 response" : `${total} responses`}
        {filtered ? " match your filters" : ""}
      </p>
      {items.length === 0 ? (
        <EmptyState
          icon={InboxIcon}
          title={filtered ? "No responses match" : "No responses yet"}
          description={
            filtered
              ? "Try a different search or status."
              : "Responses appear here as soon as someone submits the public survey."
          }
        />
      ) : (
        <ResponsesTable rows={items} />
      )}
      <PagePagination
        page={page}
        pageCount={pageCount}
        label="Response pages"
        hrefForPage={(target) =>
          listHref("/admin/responses", { q: query.search, status: query.status, page: target })
        }
      />
    </>
  );
}
