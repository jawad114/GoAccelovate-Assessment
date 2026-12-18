import Link from "next/link";
import { appName } from "@/constants/app";
import { PageContainer } from "@/components/layout/page-container";

export function SiteFooter({ surveyId }: { surveyId: string | null }) {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t bg-muted/40">
      <PageContainer className="flex flex-col gap-3 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {year} {appName}. Listings are submitted by providers and reviewed before publication.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-4">
          <Link
            className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
            href="/"
          >
            Directory
          </Link>
          {surveyId ? (
            <Link
              className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
              href={`/survey/${surveyId}`}
            >
              List your practice
            </Link>
          ) : null}
          <Link
            className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
            href="/admin"
          >
            Admin sign in
          </Link>
        </nav>
      </PageContainer>
    </footer>
  );
}
