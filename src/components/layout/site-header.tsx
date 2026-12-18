import Link from "next/link";
import { ClipboardListIcon, LockIcon } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { SiteLogo } from "@/components/layout/site-logo";
import { Button } from "@/components/ui/button";

export function SiteHeader({
  surveyId,
  actions,
}: {
  surveyId: string | null;
  actions?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <PageContainer className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
        <SiteLogo />
        <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
          {actions}
          {surveyId ? (
            <Button asChild variant="ghost">
              <Link href={`/survey/${surveyId}`}>
                <ClipboardListIcon aria-hidden="true" />
                <span>List your practice</span>
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link href="/admin">
              <LockIcon aria-hidden="true" />
              <span>Admin</span>
            </Link>
          </Button>
        </nav>
      </PageContainer>
    </header>
  );
}
