"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BellIcon, CheckCheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatRelative } from "@/lib/format-date";
import type { NotificationFeed, NotificationItem } from "@/lib/notification-query";
import { cn } from "@/lib/utils";

const pollMilliseconds = 30_000;

const markRead = (ids?: string[]) =>
  fetch("/api/admin/notifications/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(ids ? { ids } : {}),
  });

/** Bell with an unread badge. Polls while the tab is visible and refreshes when opened. */
export function NotificationCentre({ initialFeed }: { initialFeed: NotificationFeed }) {
  const router = useRouter();
  const [feed, setFeed] = useState(initialFeed);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/admin/notifications", { cache: "no-store" });
    if (response.ok) setFeed((await response.json()) as NotificationFeed);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, pollMilliseconds);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) void refresh();
  };

  const markAllRead = async () => {
    setFeed((current) => ({
      unreadCount: 0,
      items: current.items.map((item) => ({ ...item, read: true })),
    }));
    await markRead();
  };

  const openItem = async (item: NotificationItem) => {
    if (!item.read) {
      setFeed((current) => ({
        unreadCount: Math.max(0, current.unreadCount - 1),
        items: current.items.map((entry) =>
          entry.id === item.id ? { ...entry, read: true } : entry,
        ),
      }));
      await markRead([item.id]);
    }
    setOpen(false);
    if (item.link) router.push(item.link);
  };

  const { unreadCount, items } = feed;
  const label =
    unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications, none unread";

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} className="relative">
          <BellIcon aria-hidden="true" />
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute top-1.5 right-1.5 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[0.7rem] leading-5 font-semibold text-white"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
          <h2 className="font-heading font-semibold">Notifications</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void markAllRead()}
            disabled={unreadCount === 0}
          >
            <CheckCheckIcon aria-hidden="true" />
            Mark all read
          </Button>
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            You have no notifications yet.
          </p>
        ) : (
          <ul className="max-h-[min(28rem,70vh)] overflow-y-auto" aria-live="polite">
            {items.map((item) => (
              <li key={item.id} className="border-b last:border-b-0">
                <button
                  type="button"
                  onClick={() => void openItem(item)}
                  className={cn(
                    "flex min-h-11 w-full flex-col gap-0.5 px-4 py-3 text-left outline-none hover:bg-muted focus-visible:bg-muted",
                    !item.read && "bg-primary/5",
                  )}
                >
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {!item.read ? (
                      <span className="size-2 shrink-0 rounded-full bg-primary">
                        <span className="sr-only">Unread: </span>
                      </span>
                    ) : null}
                    {item.title}
                  </span>
                  <span className="text-sm text-muted-foreground">{item.body}</span>
                  <time dateTime={item.createdAt} className="text-xs text-muted-foreground">
                    {formatRelative(item.createdAt)}
                  </time>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
