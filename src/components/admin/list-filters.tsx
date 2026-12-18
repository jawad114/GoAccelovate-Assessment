"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2Icon, SearchIcon, XIcon } from "lucide-react";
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

const allValue = "all";

export type ListFilter = {
  name: string;
  label: string;
  allLabel: string;
  options: readonly { value: string; label: string }[];
};

/**
 * Search box plus optional dropdown filters for admin tables. Every change goes into the
 * URL, so the server does the filtering and a filtered view can be bookmarked or shared.
 */
export function ListFilters({
  searchLabel,
  searchPlaceholder,
  filters = [],
}: {
  searchLabel: string;
  searchPlaceholder: string;
  filters?: readonly ListFilter[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const searchId = useId();
  const currentQ = params.get("q") ?? "";
  const [text, setText] = useState(currentQ);
  const [syncedQ, setSyncedQ] = useState(currentQ);

  if (currentQ !== syncedQ) {
    setSyncedQ(currentQ);
    if (currentQ !== text.trim()) setText(currentQ);
  }

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [name, value] of Object.entries(changes)) {
      if (value && value !== allValue) next.set(name, value);
      else next.delete(name);
    }
    next.delete("page");
    const query = next.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname));
  };

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === currentQ) return;
    const timer = window.setTimeout(() => update({ q: trimmed }), 400);
    return () => window.clearTimeout(timer);
    // Only the typed text should restart the debounce.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const hasFilters = currentQ !== "" || filters.some((filter) => params.get(filter.name));

  return (
    <div
      role="search"
      className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end"
      aria-busy={isPending}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 md:min-w-64">
        <Label htmlFor={searchId}>{searchLabel}</Label>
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
            placeholder={searchPlaceholder}
            className="pl-9"
            maxLength={100}
          />
        </div>
      </div>
      {filters.map((filter) => (
        <div key={filter.name} className="flex flex-col gap-1.5 md:w-56">
          <Label id={`${searchId}-${filter.name}`}>{filter.label}</Label>
          <Select
            value={params.get(filter.name) ?? allValue}
            onValueChange={(value) => update({ [filter.name]: value })}
          >
            <SelectTrigger aria-labelledby={`${searchId}-${filter.name}`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={allValue}>{filter.allLabel}</SelectItem>
              {filter.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ))}
      <div className="flex items-center gap-2">
        {hasFilters ? (
          <Button
            variant="ghost"
            onClick={() => {
              setText("");
              update({ q: "", ...Object.fromEntries(filters.map((filter) => [filter.name, ""])) });
            }}
          >
            <XIcon aria-hidden="true" />
            Clear
          </Button>
        ) : null}
        {isPending ? (
          <Loader2Icon aria-label="Updating results" className="size-5 animate-spin" />
        ) : null}
      </div>
    </div>
  );
}
