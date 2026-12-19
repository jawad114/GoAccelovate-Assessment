import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Open or closed right now, worked out on the server in the resource's own time zone. */
export function OpenStatusBadge({ openNow }: { openNow: boolean | null }) {
  if (openNow === null) return null;
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5",
        openNow
          ? "border-emerald-700/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
          : "border-border bg-muted text-muted-foreground",
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", openNow ? "bg-emerald-600" : "bg-muted-foreground")}
      />
      {openNow ? "Open now" : "Closed"}
    </Badge>
  );
}
