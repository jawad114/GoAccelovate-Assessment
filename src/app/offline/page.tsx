import type { Metadata } from "next";
import { WifiOffIcon } from "lucide-react";
import { RetryButton } from "@/components/pwa/retry-button";
import { SiteLogo } from "@/components/layout/site-logo";

export const metadata: Metadata = { title: "You are offline" };
export const dynamic = "force-static";

/** Cached by the service worker and shown when a page cannot be loaded. */
export default function OfflinePage() {
  return (
    <main
      id="main"
      className="flex flex-1 flex-col items-center justify-center gap-6 px-[clamp(1rem,4vw,2.5rem)] py-16 text-center"
    >
      <SiteLogo />
      <WifiOffIcon aria-hidden="true" className="size-12 text-muted-foreground" />
      <div className="flex max-w-prose flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">You are offline</h1>
        <p className="text-muted-foreground">
          This page needs an internet connection. Check your connection, then try again. Pages you
          opened recently may still load.
        </p>
      </div>
      <RetryButton />
    </main>
  );
}
