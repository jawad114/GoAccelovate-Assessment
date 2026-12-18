import Link from "next/link";
import { appName } from "@/constants/app";
import { cn } from "@/lib/utils";

/** Placeholder brand mark: a map pin with a cross, followed by the app name. */
export function SiteLogo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-lg font-heading text-lg font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 shrink-0">
        <path
          d="M16 2C10.2 2 5.5 6.6 5.5 12.4 5.5 20.2 16 30 16 30s10.5-9.8 10.5-17.6C26.5 6.6 21.8 2 16 2Z"
          className="fill-primary"
        />
        <path
          d="M14.4 7.5h3.2v3.3h3.3V14h-3.3v3.3h-3.2V14h-3.3v-3.2h3.3z"
          className="fill-primary-foreground"
        />
      </svg>
      <span>{appName}</span>
    </Link>
  );
}
