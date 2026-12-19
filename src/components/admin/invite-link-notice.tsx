"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Shown only when an invitation email could not be sent, so the link can be shared by hand. */
export function InviteLinkNotice({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Alert>
      <AlertTitle>Email could not be sent</AlertTitle>
      <AlertDescription className="flex flex-col gap-2">
        <span>Share this single-use link with the invitee through a secure channel.</span>
        <span className="flex gap-2">
          <Input
            value={link}
            readOnly
            aria-label="Invitation link"
            onFocus={(event) => event.target.select()}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={copied ? "Link copied" : "Copy link"}
            onClick={async () => {
              await navigator.clipboard.writeText(link);
              setCopied(true);
            }}
          >
            {copied ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
          </Button>
        </span>
      </AlertDescription>
    </Alert>
  );
}
