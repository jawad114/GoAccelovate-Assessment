import Link from "next/link";
import { ClipboardListIcon } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";

export default function SurveyNotFound() {
  return (
    <PageContainer className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
      <ClipboardListIcon aria-hidden="true" className="size-10 text-muted-foreground" />
      <h1 className="font-heading text-2xl font-semibold">
        This survey is not accepting responses
      </h1>
      <p className="max-w-prose text-muted-foreground">
        The link may be out of date, or the survey has been closed. Please contact the directory
        team if you think this is a mistake.
      </p>
      <Button asChild>
        <Link href="/">Back to the directory</Link>
      </Button>
    </PageContainer>
  );
}
