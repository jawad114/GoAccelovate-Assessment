import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { safeCallbackUrl } from "@/lib/auth/callback-url";
import { getCurrentAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { callbackUrl } = await searchParams;
  const destination = safeCallbackUrl(typeof callbackUrl === "string" ? callbackUrl : null);
  if (await getCurrentAdmin()) redirect(destination);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="font-heading text-xl font-semibold">Sign in to the admin portal</h1>
        </CardTitle>
        <CardDescription>Use the email address your invitation was sent to.</CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm callbackUrl={destination} />
      </CardContent>
    </Card>
  );
}
