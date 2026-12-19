import type { Metadata } from "next";
import Link from "next/link";
import { ActivityIcon, ClockIcon, MapPinnedIcon, UsersIcon } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CategoryUsageChart } from "@/components/dashboard/category-usage-chart";
import { DashboardFilters } from "@/components/dashboard/dashboard-filters";
import { StatTile } from "@/components/dashboard/stat-tile";
import { EmptyState } from "@/components/shared/empty-state";
import {
  getCategoryUsage,
  getDashboardStats,
  getEventYears,
} from "@/lib/analytics/dashboard-query";
import { parseDashboardRange } from "@/lib/analytics/date-range";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

const number = new Intl.NumberFormat("en-US");

export default async function AdminDashboardPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const range = parseDashboardRange(await searchParams);
  const [stats, usage, years] = await Promise.all([
    getDashboardStats(range),
    getCategoryUsage(range),
    getEventYears(),
  ]);
  const totalUses = usage.reduce((sum, row) => sum + row.count, 0);
  const used = usage.filter((row) => row.count > 0);
  const most = used[0];
  const least = used.at(-1);

  return (
    <>
      <AdminPageHeader title="Dashboard" description={`Showing ${range.label}.`} />
      <DashboardFilters filters={range.filters} years={years} />

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={ActivityIcon}
          label="Website sessions"
          value={stats.sessions === null ? "Not available" : number.format(stats.sessions)}
          note={
            stats.sessionsConfigured
              ? stats.sessions === null
                ? "PostHog could not be reached. Try again shortly."
                : `From PostHog, ${range.label.toLowerCase()}`
              : "Set the PostHog API variables to show sessions."
          }
        />
        <StatTile
          icon={MapPinnedIcon}
          label="Live resources"
          value={number.format(stats.activeResources)}
          note={`${number.format(stats.totalResources - stats.activeResources)} inactive`}
        />
        <StatTile
          icon={ClockIcon}
          label="Pending responses"
          value={number.format(stats.pendingResponses)}
          note={
            <>
              {number.format(stats.newResponses)} received in this period ·{" "}
              <Link
                href="/admin/responses?status=PENDING"
                className="-my-3 inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline"
              >
                Review
              </Link>
            </>
          }
        />
        <StatTile
          icon={UsersIcon}
          label="Active admins"
          value={number.format(stats.activeAdmins)}
        />
      </dl>

      <section
        aria-labelledby="usage-heading"
        className="flex flex-col gap-4 rounded-xl border p-4 sm:p-6"
      >
        <div className="flex flex-col gap-1">
          <h2 id="usage-heading" className="font-heading text-lg font-semibold">
            Category use on the home page
          </h2>
          <p className="text-sm text-muted-foreground">
            Filters, searches and Read more views per category, {range.label.toLowerCase()}.
            {most && least && most !== least
              ? ` Most used: ${most.category} (${number.format(most.count)}). Least used: ${least.category} (${number.format(least.count)}).`
              : ""}
          </p>
        </div>
        {totalUses === 0 ? (
          <EmptyState
            title="No category use in this period"
            description="Try a longer period. Use is recorded when visitors filter, search or open a resource."
          />
        ) : (
          <>
            <CategoryUsageChart data={usage} />
            <details className="text-sm">
              <summary className="min-h-11 cursor-pointer py-2 font-medium">
                Show as a table
              </summary>
              <table className="mt-2 w-full max-w-lg text-left">
                <caption className="sr-only">Category use, {range.label}</caption>
                <thead>
                  <tr className="border-b">
                    <th scope="col" className="py-2 font-medium">
                      Category
                    </th>
                    <th scope="col" className="py-2 text-right font-medium">
                      Times used
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {usage.map((row) => (
                    <tr key={row.category} className="border-b last:border-b-0">
                      <th scope="row" className="py-2 font-normal">
                        {row.category}
                      </th>
                      <td className="py-2 text-right tabular-nums">{number.format(row.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </section>
    </>
  );
}
