import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Page numbers to show: always the first and last, plus a window around the current page. */
export const visiblePages = (page: number, pageCount: number): (number | "gap")[] => {
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  const sorted = [...pages].filter((item) => item >= 1 && item <= pageCount).sort((a, b) => a - b);
  return sorted.flatMap((item, index) => {
    const previous = sorted[index - 1];
    return previous !== undefined && item - previous > 1 ? ["gap" as const, item] : [item];
  });
};

/** Server-rendered pagination made of real links, so it works without JavaScript. */
export function PagePagination({
  page,
  pageCount,
  hrefForPage,
  label = "Pagination",
}: {
  page: number;
  pageCount: number;
  hrefForPage: (page: number) => string;
  label?: string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label={label} className="flex justify-center">
      <ul className="flex flex-wrap items-center justify-center gap-1">
        <li>
          {page > 1 ? (
            <Button asChild variant="ghost">
              <Link href={hrefForPage(page - 1)} aria-label="Previous page" scroll={false}>
                <ChevronLeftIcon aria-hidden="true" />
                <span className="hidden sm:inline">Previous</span>
              </Link>
            </Button>
          ) : (
            <Button variant="ghost" disabled aria-label="Previous page">
              <ChevronLeftIcon aria-hidden="true" />
              <span className="hidden sm:inline">Previous</span>
            </Button>
          )}
        </li>
        {visiblePages(page, pageCount).map((item, index) =>
          item === "gap" ? (
            <li key={`gap-${index}`} aria-hidden="true" className="px-1 text-muted-foreground">
              …
            </li>
          ) : (
            <li key={item}>
              <Button asChild variant={item === page ? "outline" : "ghost"} size="icon">
                <Link
                  href={hrefForPage(item)}
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  scroll={false}
                >
                  {item}
                </Link>
              </Button>
            </li>
          ),
        )}
        <li>
          {page < pageCount ? (
            <Button asChild variant="ghost">
              <Link href={hrefForPage(page + 1)} aria-label="Next page" scroll={false}>
                <span className="hidden sm:inline">Next</span>
                <ChevronRightIcon aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button variant="ghost" disabled aria-label="Next page">
              <span className="hidden sm:inline">Next</span>
              <ChevronRightIcon aria-hidden="true" />
            </Button>
          )}
        </li>
      </ul>
    </nav>
  );
}
