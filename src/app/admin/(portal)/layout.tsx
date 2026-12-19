import type { Metadata } from "next";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
import { AdminNav } from "@/components/admin/admin-nav";
import { AdminUserMenu } from "@/components/admin/admin-user-menu";
import { NotificationCentre } from "@/components/admin/notification-centre";
import { SiteLogo } from "@/components/layout/site-logo";
import { Toaster } from "@/components/ui/sonner";
import { roleLabels } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";
import { loadNotificationFeed } from "@/lib/notification-query";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

/**
 * Admin portal shell: a fixed sidebar from the large breakpoint up, a drawer below it.
 * Every page under this layout is only rendered for a signed-in, active admin.
 */
export default async function AdminPortalLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const feed = await loadNotificationFeed(admin.id);

  return (
    <div className="flex min-h-full flex-1">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 overflow-y-auto border-r bg-muted/30 px-3 py-4 lg:flex">
        <SiteLogo href="/admin" className="px-2" />
        <AdminNav />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-2 border-b bg-background/95 px-[clamp(0.5rem,3vw,2rem)] backdrop-blur">
          <div className="flex items-center gap-1">
            <AdminMobileNav />
            <SiteLogo href="/admin" className="lg:hidden [&>span]:hidden sm:[&>span]:inline" />
          </div>
          <div className="flex items-center gap-1">
            <NotificationCentre initialFeed={feed} />
            <AdminUserMenu
              name={admin.name}
              email={admin.email}
              roleLabel={roleLabels[admin.role]}
            />
          </div>
        </header>
        <main id="main" className="flex flex-1 flex-col">
          <div className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-6 px-[clamp(1rem,3vw,2rem)] py-6">
            {children}
          </div>
        </main>
      </div>
      <Toaster richColors closeButton />
    </div>
  );
}
