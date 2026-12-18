import { Suspense } from "react";
import { DirectoryControls } from "@/components/directory/directory-controls";
import { DirectoryResults } from "@/components/directory/directory-results";
import { ResultsSkeleton } from "@/components/directory/results-skeleton";
import { PageContainer } from "@/components/layout/page-container";
import { listDirectoryCategories } from "@/lib/directory/resource-query";
import { parseDirectoryQuery, toDirectorySearch } from "@/lib/directory/search-params";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const raw = await searchParams;
  const query = parseDirectoryQuery(raw);
  const categories = await listDirectoryCategories();
  // Switching layout re-renders the same data, so it should not flash the skeleton.
  const resultsKey = toDirectorySearch({ ...query, view: "card" });

  return (
    <PageContainer className="flex flex-col gap-6 py-6 sm:py-10">
      <div className="flex max-w-3xl flex-col gap-2">
        <h1 className="font-heading text-[clamp(1.75rem,1.2rem+2vw,2.75rem)] leading-tight font-bold tracking-tight">
          Find care near you
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">
          Search approved practices and services by name, category or address, and see opening
          hours, ages served and typical waiting times at a glance.
        </p>
      </div>

      <DirectoryControls
        query={query}
        categories={categories}
        viewFromUrl={raw.view !== undefined}
      />

      <Suspense key={resultsKey} fallback={<ResultsSkeleton view={query.view} />}>
        <DirectoryResults query={query} />
      </Suspense>
    </PageContainer>
  );
}
