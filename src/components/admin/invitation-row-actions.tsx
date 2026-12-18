"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2Icon, RotateCwIcon, XIcon } from "lucide-react";
import {
  resendInvitationAction,
  revokeInvitationAction,
} from "@/app/admin/(portal)/admins/actions";
import { InviteLinkNotice } from "@/components/admin/invite-link-notice";
import { Button } from "@/components/ui/button";

export function InvitationRowActions({ id, email }: { id: string; email: string }) {
  const router = useRouter();
  const [link, setLink] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = (kind: "resend" | "revoke") =>
    startTransition(async () => {
      const result =
        kind === "resend" ? await resendInvitationAction(id) : await revokeInvitationAction(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (kind === "resend" && "data" in result && result.data?.link) setLink(result.data.link);
      else toast.success(result.message);
      router.refresh();
    });

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-1">
        <Button
          variant="ghost"
          onClick={() => run("resend")}
          disabled={isPending}
          aria-label={`Send a new link to ${email}`}
        >
          {isPending ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : (
            <RotateCwIcon aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Resend</span>
        </Button>
        <Button
          variant="ghost"
          onClick={() => run("revoke")}
          disabled={isPending}
          aria-label={`Revoke the invitation for ${email}`}
        >
          <XIcon aria-hidden="true" />
          <span className="hidden sm:inline">Revoke</span>
        </Button>
      </div>
      {link ? <InviteLinkNotice link={link} /> : null}
    </div>
  );
}
