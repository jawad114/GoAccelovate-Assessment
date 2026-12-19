"use client";

import { TriangleAlertIcon } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState
      icon={TriangleAlertIcon}
      title="Something went wrong"
      description="The page could not be loaded. Please try again."
      action={<Button onClick={reset}>Try again</Button>}
    />
  );
}
