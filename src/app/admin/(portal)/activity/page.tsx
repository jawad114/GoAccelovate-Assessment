import type { Metadata } from "next";
import { HistoryIcon } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { PagePagination } from "@/components/shared/page-pagination";
import { listAuditLog } from "@/lib/admin/admin-query";
import { listHref, parsePage } from "@/lib/admin/list-params";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format-date";

export const metadata: Metadata = { title: "Activity log" };

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  await requireAdmin();
  const { items, total, page, pageCount } = await listAuditLog(parsePage(await searchParams));

  return (
    <>
      <AdminPageHeader
        title="Activity log"
        description={`Every change made in the admin portal, newest first. ${total} entries.`}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="No activity yet"
          description="Admin actions will be listed here."
        />
      ) : (
        <ol className="flex flex-col divide-y rounded-xl border">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
            >
              <p className="min-w-0 break-words">
                <span className="font-medium">{item.actor?.name ?? "A removed admin"}</span>{" "}
                <span className="text-muted-foreground">·</span> {item.summary}
              </p>
              <time
                dateTime={item.createdAt.toISOString()}
                className="shrink-0 text-xs text-muted-foreground"
              >
                {formatDateTime(item.createdAt)}
              </time>
            </li>
          ))}
        </ol>
      )}
      <PagePagination
        page={page}
        pageCount={pageCount}
        label="Activity pages"
        hrefForPage={(target) => listHref("/admin/activity", { page: target })}
      />
    </>
  );
}
