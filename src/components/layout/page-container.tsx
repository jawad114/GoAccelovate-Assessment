import { cn } from "@/lib/utils";

/**
 * Centred content column. Fluid padding on small screens and a 90rem (1440px) cap so
 * lines and card grids never stretch across ultra-wide monitors.
 */
export function PageContainer({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[90rem] px-[clamp(1rem,4vw,2.5rem)]", className)}
      {...props}
    />
  );
}
