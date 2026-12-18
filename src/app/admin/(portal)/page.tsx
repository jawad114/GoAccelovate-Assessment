import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();
  return (
    <AdminPageHeader
      title={`Welcome back, ${admin.name}`}
      description="Use the menu to review survey responses, manage resources and invite admins."
    />
  );
}
