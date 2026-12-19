import type { Metadata } from "next";
import Link from "next/link";
import { SearchXIcon } from "lucide-react";
import { SiteLogo } from "@/components/layout/site-logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

/** Shown for any address that does not match a page. */
export default function NotFound() {
  return (
    <main
      id="main"
      className="flex flex-1 flex-col items-center justify-center gap-6 px-[clamp(1rem,4vw,2.5rem)] py-16 text-center"
    >
      <SiteLogo />
      <SearchXIcon aria-hidden="true" className="size-12 text-muted-foreground" />
      <div className="flex max-w-prose flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">Page not found</h1>
        <p className="text-muted-foreground">
          The link may be out of date, or the page has moved. You can find every listing from the
          directory home page.
        </p>
      </div>
      <Button asChild>
        <Link href="/">Back to the directory</Link>
      </Button>
    </main>
  );
}
