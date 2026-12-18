"use client";

import { RefreshCwIcon, TriangleAlertIcon } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";

export default function PublicError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageContainer className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
      <TriangleAlertIcon aria-hidden="true" className="size-10 text-destructive" />
      <h1 className="font-heading text-2xl font-semibold">Something went wrong</h1>
      <p className="max-w-prose text-muted-foreground">
        We could not load this page. Please check your connection and try again.
      </p>
      <Button onClick={reset}>
        <RefreshCwIcon aria-hidden="true" />
        Try again
      </Button>
    </PageContainer>
  );
}
