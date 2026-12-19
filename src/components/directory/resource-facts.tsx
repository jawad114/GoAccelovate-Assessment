import {
  ClockIcon,
  GlobeIcon,
  HourglassIcon,
  MapPinIcon,
  NavigationIcon,
  PhoneIcon,
  UsersIcon,
} from "lucide-react";
import { OpenStatusBadge } from "@/components/directory/open-status-badge";
import type { ResourceSummary } from "@/lib/directory/types";
import { allDayLabel } from "@/lib/survey/office-hours";
import { cn } from "@/lib/utils";

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

const milesFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const wholeMilesFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** "0.4 miles", "12.3 miles", "6,642 miles": decimals only where they help. */
const formatDistance = (miles: number) =>
  `${(miles < 100 ? milesFormat : wholeMilesFormat).format(miles)} ${miles === 1 ? "mile" : "miles"}`;

const displayUrl = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

function Fact({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 gap-2">
      <dt className="shrink-0 pt-0.5">
        <Icon aria-hidden className="size-4 text-muted-foreground" />
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

/** The at-a-glance details shared by cards, list rows and the Read more header. */
export function ResourceFacts({
  resource,
  className,
}: {
  resource: ResourceSummary;
  className?: string;
}) {
  return (
    <dl className={cn("grid gap-2 text-sm [&>div:has(a)]:py-2", className)}>
      {resource.address ? (
        <Fact icon={MapPinIcon} label="Address">
          {resource.address}
        </Fact>
      ) : null}
      {resource.distanceMiles !== null ? (
        <Fact icon={NavigationIcon} label="Distance">
          {formatDistance(resource.distanceMiles)} away
        </Fact>
      ) : null}
      {resource.phone ? (
        <Fact icon={PhoneIcon} label="Phone">
          <a
            className="-my-3 inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline"
            href={telHref(resource.phone)}
          >
            {resource.phone}
          </a>
        </Fact>
      ) : null}
      <Fact icon={GlobeIcon} label="Website">
        {resource.website ? (
          <a
            className="-my-3 inline-flex min-h-11 items-center font-medium break-all text-primary underline-offset-4 hover:underline"
            href={resource.website}
            target="_blank"
            rel="noopener noreferrer"
          >
            {displayUrl(resource.website)}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <span className="text-muted-foreground">No website</span>
        )}
      </Fact>
      <Fact icon={ClockIcon} label="Office hours">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>
            {resource.hours ?? <span className="text-muted-foreground">Hours not provided</span>}
            {resource.hours && resource.timeZoneLabel && !resource.hours.endsWith(allDayLabel)
              ? ` ${resource.timeZoneLabel}`
              : null}
          </span>
          <OpenStatusBadge openNow={resource.openNow} />
        </span>
      </Fact>
      <Fact icon={UsersIcon} label="Ages served">
        {resource.ageRanges.length > 0 ? (
          resource.ageRanges.join(", ")
        ) : (
          <span className="text-muted-foreground">Ages not provided</span>
        )}
      </Fact>
      <Fact icon={HourglassIcon} label="Average wait">
        {resource.waitTime ? (
          `Average wait: ${resource.waitTime}`
        ) : (
          <span className="text-muted-foreground">Wait time not provided</span>
        )}
      </Fact>
    </dl>
  );
}
