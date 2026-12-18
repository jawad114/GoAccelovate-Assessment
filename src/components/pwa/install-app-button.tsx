"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { DownloadIcon, ShareIcon, SquarePlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** The browser's install prompt event, which TypeScript's DOM types do not include yet. */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const subscribeToDisplayMode = (onChange: () => void) => {
  const query = window.matchMedia("(display-mode: standalone)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  ("standalone" in navigator &&
    (navigator as Navigator & { standalone?: boolean }).standalone === true);

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const subscribeNever = () => () => undefined;

/**
 * Uses the browser's install prompt where it exists (Chrome, Edge, Android). On iPhone and
 * iPad, where there is no prompt, it explains Add to Home Screen instead. Hidden once the
 * app is installed, and on browsers that offer neither.
 */
export function InstallAppButton() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const installed = useSyncExternalStore(subscribeToDisplayMode, isStandalone, () => true);
  const ios = useSyncExternalStore(subscribeNever, isIos, () => false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  if (promptEvent) {
    return (
      <Button
        variant="ghost"
        onClick={async () => {
          await promptEvent.prompt();
          await promptEvent.userChoice;
          setPromptEvent(null);
        }}
      >
        <DownloadIcon aria-hidden="true" />
        <span>Install app</span>
      </Button>
    );
  }

  if (!ios) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost">
          <DownloadIcon aria-hidden="true" />
          <span>Install app</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(20rem,calc(100vw-2rem))]">
        <h2 className="font-heading font-semibold">Add to your Home Screen</h2>
        <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-sm">
          <li>
            Tap <ShareIcon aria-label="Share" className="inline size-4 align-text-bottom" /> Share
            in Safari&apos;s toolbar.
          </li>
          <li>
            Choose <SquarePlusIcon aria-hidden="true" className="inline size-4 align-text-bottom" />{" "}
            Add to Home Screen.
          </li>
          <li>Tap Add. The directory opens like an app from your Home Screen.</li>
        </ol>
      </PopoverContent>
    </Popover>
  );
}
