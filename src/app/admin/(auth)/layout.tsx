import { SiteLogo } from "@/components/layout/site-logo";

/** Centred single-card layout for signing in and accepting an invitation. */
export default function AdminAuthLayout({ children }: LayoutProps<"/admin">) {
  return (
    <main
      id="main"
      className="flex flex-1 flex-col items-center justify-center gap-6 bg-muted/40 px-[clamp(1rem,4vw,2.5rem)] py-10"
    >
      <SiteLogo />
      <div className="w-full max-w-md">{children}</div>
    </main>
  );
}
