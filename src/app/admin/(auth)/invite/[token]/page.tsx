import type { Metadata } from "next";
import Link from "next/link";
import { ClockAlertIcon, LinkIcon, MailCheckIcon } from "lucide-react";
import { AcceptInvitationForm } from "@/components/admin/accept-invitation-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { findInvitationByToken } from "@/lib/admin/admin-changes";
import type { InvitationState } from "@/lib/admin/invitation-tokens";
import { roleLabels } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Accept invitation", robots: { index: false } };

const problems: Record<
  Exclude<InvitationState, "valid">,
  { title: string; body: string; icon: typeof LinkIcon }
> = {
  expired: {
    title: "This invitation has expired",
    body: "Invitation links work for 72 hours. Ask an admin to send you a new one.",
    icon: ClockAlertIcon,
  },
  used: {
    title: "This invitation has already been used",
    body: "Each link works once. If you set up your account already, sign in with your email and password.",
    icon: MailCheckIcon,
  },
  revoked: {
    title: "This invitation was cancelled",
    body: "A newer invitation may have been sent to you. Check your email or ask an admin.",
    icon: LinkIcon,
  },
  invalid: {
    title: "This link is not valid",
    body: "Check that you copied the whole link from the email.",
    icon: LinkIcon,
  },
};

export default async function AcceptInvitationPage({ params }: PageProps<"/admin/invite/[token]">) {
  const { token } = await params;
  const { invitation, state } =
    token.length <= 100
      ? await findInvitationByToken(token)
      : { invitation: null, state: "invalid" as const };

  if (state !== "valid" || !invitation) {
    const problem = problems[state === "valid" ? "invalid" : state];
    return (
      <Card>
        <CardHeader className="items-center text-center">
          <problem.icon aria-hidden="true" className="mx-auto size-10 text-muted-foreground" />
          <CardTitle>
            <h1 className="font-heading text-xl font-semibold">{problem.title}</h1>
          </CardTitle>
          <CardDescription>{problem.body}</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button asChild>
            <Link href="/admin/login">Go to sign in</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="font-heading text-xl font-semibold">Join the admin portal</h1>
        </CardTitle>
        <CardDescription>
          {invitation.invitedBy?.name ?? "An admin"} invited <strong>{invitation.email}</strong> as{" "}
          {roleLabels[invitation.role].toLowerCase()}. Choose a password to finish.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AcceptInvitationForm
          token={token}
          defaultName={invitation.name ?? ""}
          email={invitation.email}
        />
      </CardContent>
    </Card>
  );
}
