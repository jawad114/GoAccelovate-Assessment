import { ResultsSkeleton } from "@/components/directory/results-skeleton";
import { PageContainer } from "@/components/layout/page-container";

export default function PublicLoading() {
  return (
    <PageContainer className="py-10">
      <ResultsSkeleton view="card" />
    </PageContainer>
  );
}
