"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2Icon, XIcon } from "lucide-react";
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
import { monthOptions, type DashboardRange } from "@/lib/analytics/date-range";

const anyValue = "any";

/**
 * Year and month dropdowns, or a specific date range. Choosing one kind clears the other,
 * so the URL always describes exactly one period.
 */
export function DashboardFilters({
  filters,
  years,
}: {
  filters: DashboardRange["filters"];
  years: number[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [from, setFrom] = useState(filters.from ?? "");
  const [to, setTo] = useState(filters.to ?? "");

  const go = (params: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    for (const [name, value] of Object.entries(params)) if (value) search.set(name, value);
    const query = search.toString();
    startTransition(() =>
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }),
    );
  };

  const year = filters.year ? String(filters.year) : anyValue;
  const month = filters.month ? String(filters.month) : anyValue;
  const hasFilters = Object.keys(filters).length > 0;

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border p-4 lg:flex-row lg:flex-wrap lg:items-end"
      aria-busy={isPending}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:items-end">
        <div className="flex flex-col gap-1.5 lg:w-36">
          <Label id="filter-year">Year</Label>
          <Select
            value={year}
            onValueChange={(value) => {
              setFrom("");
              setTo("");
              go({
                year: value === anyValue ? undefined : value,
                month:
                  value === anyValue
                    ? undefined
                    : filters.month
                      ? String(filters.month)
                      : undefined,
              });
            }}
          >
            <SelectTrigger aria-labelledby="filter-year" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={anyValue}>Last 30 days</SelectItem>
              {years.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5 lg:w-40">
          <Label id="filter-month">Month</Label>
          <Select
            value={month}
            disabled={!filters.year}
            onValueChange={(value) =>
              go({ year: String(filters.year), month: value === anyValue ? undefined : value })
            }
          >
            <SelectTrigger aria-labelledby="filter-month" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={anyValue}>Whole year</SelectItem>
              {monthOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <p className="text-sm text-muted-foreground lg:self-center lg:pb-0">or</p>
      <form
        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] lg:flex lg:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          if (from || to) go({ from: from || to, to: to || from });
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-from">From date</Label>
          <Input
            id="filter-from"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-to">To date (optional)</Label>
          <Input
            id="filter-to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>
        <Button type="submit" variant="outline" disabled={!from && !to}>
          Apply dates
        </Button>
      </form>
      <div className="flex items-center gap-2">
        {hasFilters ? (
          <Button
            variant="ghost"
            onClick={() => {
              setFrom("");
              setTo("");
              go({});
            }}
          >
            <XIcon aria-hidden="true" />
            Reset
          </Button>
        ) : null}
        {isPending ? <Loader2Icon aria-label="Updating" className="size-5 animate-spin" /> : null}
      </div>
    </div>
  );
}
