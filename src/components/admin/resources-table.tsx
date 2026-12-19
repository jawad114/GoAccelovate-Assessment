import Link from "next/link";
import { MapPinOffIcon, PencilIcon } from "lucide-react";
import { DeleteResourceButton } from "@/components/admin/delete-resource-button";
import { ResourceActiveSwitch } from "@/components/admin/resource-active-switch";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminResourceRow } from "@/lib/admin/resource-query";
import { formatDate } from "@/lib/format-date";

function NotLocated() {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
      <MapPinOffIcon aria-hidden="true" className="size-3.5" />
      Address not located
    </span>
  );
}

/** Stacked cards on phones, a table that scrolls inside its own container from tablet up. */
export function ResourcesTable({ rows, canEdit }: { rows: AdminResourceRow[]; canEdit: boolean }) {
  const actions = (row: AdminResourceRow) =>
    canEdit ? (
      <div className="flex items-center justify-end gap-1">
        <Button asChild variant="ghost" size="icon">
          <Link href={`/admin/resources/${row.id}`} aria-label={`Edit ${row.name}`}>
            <PencilIcon aria-hidden="true" />
          </Link>
        </Button>
        <DeleteResourceButton id={row.id} name={row.name} iconOnly />
      </div>
    ) : null;

  return (
    <>
      <ul className="flex flex-col gap-3 md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-2 rounded-xl border p-4">
            <Link
              href={`/admin/resources/${row.id}`}
              className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:underline"
            >
              {row.name}
            </Link>
            <p className="text-sm break-words text-muted-foreground">{row.address}</p>
            <p className="text-sm text-muted-foreground">
              {row.categories.join(", ") || "No category"}
            </p>
            {row.located ? null : <NotLocated />}
            <div className="flex items-center justify-between gap-2">
              <ResourceActiveSwitch
                id={row.id}
                name={row.name}
                isActive={row.isActive}
                disabled={!canEdit}
                showLabel
              />
              {actions(row)}
            </div>
          </li>
        ))}
      </ul>
      <div className="hidden rounded-xl border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Resource</TableHead>
              <TableHead scope="col">Categories</TableHead>
              <TableHead scope="col">Active</TableHead>
              <TableHead scope="col">Updated</TableHead>
              <TableHead scope="col" className="text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="max-w-96 whitespace-normal">
                  <Link
                    href={`/admin/resources/${row.id}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {row.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{row.address}</p>
                  {row.located ? null : <NotLocated />}
                </TableCell>
                <TableCell className="max-w-64 whitespace-normal text-muted-foreground">
                  {row.categories.join(", ") || "None"}
                </TableCell>
                <TableCell>
                  <ResourceActiveSwitch
                    id={row.id}
                    name={row.name}
                    isActive={row.isActive}
                    disabled={!canEdit}
                  />
                </TableCell>
                <TableCell className="text-muted-foreground">{formatDate(row.updatedAt)}</TableCell>
                <TableCell>{actions(row)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
