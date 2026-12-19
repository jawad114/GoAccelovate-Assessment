import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlertIcon } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Access denied" };

export default function AccessDeniedPage() {
  return (
    <EmptyState
      icon={ShieldAlertIcon}
      title="Your role does not include this page"
      description="Ask a super admin to change your role if you need access."
      action={
        <Button asChild>
          <Link href="/admin">Back to the dashboard</Link>
        </Button>
      }
    />
  );
}
