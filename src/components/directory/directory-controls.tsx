"use client";

import { useCallback, useEffect, useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutGridIcon,
  ListIcon,
  Loader2Icon,
  LocateFixedIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useGeolocation } from "@/hooks/use-geolocation";
import {
  directoryOrders,
  directoryViews,
  toDirectorySearch,
  type DirectoryOrder,
  type DirectoryQuery,
  type DirectoryView,
} from "@/lib/directory/search-params";
import type { CategorySummary } from "@/lib/directory/types";
import { trackCategoryUse } from "@/lib/analytics/track";

const viewStorageKey = "directory-view";
const allCategories = "all";

const orderLabels: Record<DirectoryOrder, string> = {
  random: "Recommended (changes daily)",
  "name-asc": "Name: A to Z",
  "name-desc": "Name: Z to A",
  "distance-asc": "Distance: nearest first",
  "distance-desc": "Distance: farthest first",
};

const isOrder = (value: string): value is DirectoryOrder =>
  directoryOrders.some((order) => order === value);
const isView = (value: string): value is DirectoryView =>
  directoryViews.some((view) => view === value);

export function DirectoryControls({
  query,
  categories,
  viewFromUrl,
  onCategoryUsed = trackCategoryUse,
}: {
  query: DirectoryQuery;
  categories: CategorySummary[];
  viewFromUrl: boolean;
  onCategoryUsed?: (category: CategorySummary, source: "filter" | "search") => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { status, message, locate, reset } = useGeolocation();
  const searchId = useId();
  const [text, setText] = useState(query.q);
  const [syncedQ, setSyncedQ] = useState(query.q);

  // Follow the URL when it changes from outside the box (back button, "clear filters"),
  // without overwriting what the visitor is still typing.
  if (query.q !== syncedQ) {
    setSyncedQ(query.q);
    if (query.q !== text.trim()) setText(query.q);
  }

  const navigate = useCallback(
    (changes: Partial<DirectoryQuery>, mode: "push" | "replace" = "push") => {
      const next = { ...query, page: 1, ...changes };
      const href = `/${toDirectorySearch(next)}`;
      startTransition(() => {
        if (mode === "push") router.push(href, { scroll: false });
        else router.replace(href, { scroll: false });
      });
    },
    [query, router],
  );

  const reportSearchCategory = useCallback(
    (term: string) => {
      const match = categories.find(
        (category) => category.name.toLowerCase() === term.toLowerCase(),
      );
      if (match) onCategoryUsed?.(match, "search");
    },
    [categories, onCategoryUsed],
  );

  // Search as the visitor types, 400 ms after they pause.
  useEffect(() => {
    const term = text.trim();
    if (term === query.q) return;
    const timer = window.setTimeout(() => {
      navigate({ q: term });
      reportSearchCategory(term);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [text, query.q, navigate, reportSearchCategory]);

  // Restore the visitor's preferred layout when the link does not say which one to use.
  useEffect(() => {
    if (viewFromUrl) return;
    const stored = window.localStorage.getItem(viewStorageKey);
    if (stored && isView(stored) && stored !== query.view) {
      navigate({ view: stored, page: query.page }, "replace");
    }
  }, [viewFromUrl, query.view, query.page, navigate]);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = text.trim();
    if (term !== query.q) {
      navigate({ q: term });
      reportSearchCategory(term);
    }
  };

  const onCategoryChange = (slug: string) => {
    const category = categories.find((item) => item.slug === slug) ?? null;
    navigate({ category: category?.slug ?? null });
    if (category) onCategoryUsed?.(category, "filter");
  };

  const onLocate = async () => {
    const point = await locate();
    if (point) navigate({ location: point, order: "distance-asc" });
  };

  const onClearLocation = () => {
    reset();
    navigate({
      location: null,
      order: query.order.startsWith("distance") ? "random" : query.order,
    });
  };

  const onViewChange = (value: string) => {
    if (!isView(value)) return;
    window.localStorage.setItem(viewStorageKey, value);
    navigate({ view: value, page: query.page });
  };

  const availableOrders = directoryOrders.filter(
    (order) => query.location || !order.startsWith("distance"),
  );

  return (
    <section aria-label="Search and filters" className="flex flex-col gap-4">
      <form role="search" onSubmit={onSubmit} className="flex flex-col gap-2">
        <Label htmlFor={searchId}>Search by name, category or address</Label>
        <div className="relative">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={searchId}
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="e.g. Primary Care, Columbus or 43215"
            maxLength={100}
            autoComplete="off"
            className="h-12 pr-12 pl-9 text-base"
          />
          {text ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-1/2 right-0.5 -translate-y-1/2"
              onClick={() => setText("")}
              aria-label="Clear search"
            >
              <XIcon aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </form>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
        <div className="flex flex-col gap-2 lg:w-60">
          <Label htmlFor={`${searchId}-category`}>Category</Label>
          <Select value={query.category ?? allCategories} onValueChange={onCategoryChange}>
            <SelectTrigger id={`${searchId}-category`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={allCategories}>All categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.slug} value={category.slug}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2 lg:w-64">
          <Label htmlFor={`${searchId}-order`}>Sort by</Label>
          <Select
            value={query.order}
            onValueChange={(value) => (isOrder(value) ? navigate({ order: value }) : undefined)}
          >
            <SelectTrigger id={`${searchId}-order`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableOrders.map((order) => (
                <SelectItem key={order} value={order}>
                  {orderLabels[order]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-1">
          {query.location ? (
            <>
              <ToggleGroup
                type="single"
                variant="outline"
                spacing={0}
                value={query.order === "distance-desc" ? "distance-desc" : "distance-asc"}
                onValueChange={(value) => (isOrder(value) ? navigate({ order: value }) : undefined)}
                aria-label="Distance order"
              >
                <ToggleGroupItem value="distance-asc" className="h-11 px-3">
                  Nearest first
                </ToggleGroupItem>
                <ToggleGroupItem value="distance-desc" className="h-11 px-3">
                  Farthest first
                </ToggleGroupItem>
              </ToggleGroup>
              <Button type="button" variant="ghost" onClick={onClearLocation}>
                <XIcon aria-hidden="true" />
                Clear location
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={onLocate}
              disabled={status === "locating"}
            >
              {status === "locating" ? (
                <Loader2Icon aria-hidden="true" className="animate-spin" />
              ) : (
                <LocateFixedIcon aria-hidden="true" />
              )}
              {status === "locating" ? "Finding you…" : "Use my location"}
            </Button>
          )}
        </div>

        <div className="flex items-end justify-between gap-3 sm:col-span-2 lg:ml-auto">
          <p
            aria-live="polite"
            className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground"
          >
            {isPending ? (
              <>
                <Loader2Icon aria-hidden="true" className="size-4 animate-spin" />
                Updating results…
              </>
            ) : null}
          </p>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={query.view}
            onValueChange={onViewChange}
            aria-label="Layout"
          >
            <ToggleGroupItem value="card" aria-label="Card grid" className="size-11">
              <LayoutGridIcon aria-hidden="true" />
            </ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label="List" className="size-11">
              <ListIcon aria-hidden="true" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {message ? (
        <Alert role="status">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}
    </section>
  );
}
