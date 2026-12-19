import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { ResponseStatusBadge } from "@/components/admin/response-status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ResponseRow } from "@/lib/admin/response-query";
import { formatDate } from "@/lib/format-date";

/** Stacked cards on phones, a table that scrolls inside its own container from tablet up. */
export function ResponsesTable({ rows }: { rows: ResponseRow[] }) {
  return (
    <>
      <ul className="flex flex-col gap-3 md:hidden">
        {rows.map((row) => (
          <li key={row.id}>
            <Link
              href={`/admin/responses/${row.id}`}
              className="flex flex-col gap-2 rounded-xl border p-4 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="flex items-start justify-between gap-2">
                <span className="font-medium break-words">{row.name}</span>
                <ResponseStatusBadge status={row.status} />
              </span>
              <span className="text-sm break-words text-muted-foreground">
                {row.address || "No address"}
              </span>
              <span className="text-xs text-muted-foreground">
                Submitted {formatDate(row.submittedAt)}
                {row.reviewedBy ? ` · Reviewed by ${row.reviewedBy}` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="hidden rounded-xl border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Practice</TableHead>
              <TableHead scope="col">Categories</TableHead>
              <TableHead scope="col">Status</TableHead>
              <TableHead scope="col">Submitted</TableHead>
              <TableHead scope="col">Reviewed</TableHead>
              <TableHead scope="col">
                <span className="sr-only">Open</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="max-w-80 whitespace-normal">
                  <Link
                    href={`/admin/responses/${row.id}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {row.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{row.address || "No address"}</p>
                </TableCell>
                <TableCell className="max-w-64 whitespace-normal text-muted-foreground">
                  {row.categories.join(", ") || "None"}
                </TableCell>
                <TableCell>
                  <ResponseStatusBadge status={row.status} />
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDate(row.submittedAt)}
                  <p className="text-xs">
                    {row.surveyTitle} · v{row.version}
                  </p>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {row.reviewedAt ? (
                    <>
                      {formatDate(row.reviewedAt)}
                      <p className="text-xs">{row.reviewedBy ?? "Removed admin"}</p>
                    </>
                  ) : (
                    "Not yet"
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Link
                    href={`/admin/responses/${row.id}`}
                    aria-label={`Open response from ${row.name}`}
                    className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-muted"
                  >
                    <ChevronRightIcon aria-hidden="true" className="size-4" />
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
