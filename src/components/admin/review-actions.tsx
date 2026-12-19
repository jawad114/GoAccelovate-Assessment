"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CircleCheckIcon, CircleXIcon, Loader2Icon } from "lucide-react";
import {
  approveResponseAction,
  rejectResponseAction,
} from "@/app/admin/(portal)/responses/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Decision = "approve" | "reject";

const copy: Record<Decision, { title: string; description: string; confirm: string }> = {
  approve: {
    title: "Approve this response?",
    description:
      "It will be published as a live resource on the home page and in Resources straight away.",
    confirm: "Approve and publish",
  },
  reject: {
    title: "Reject this response?",
    description: "It will not be published. You can add a note explaining why.",
    confirm: "Reject response",
  },
};

export function ReviewActions({
  responseId,
  canApprove,
  canReject,
}: {
  responseId: string;
  canApprove: boolean;
  canReject: boolean;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const open = (next: Decision) => {
    setDecision(next);
    setError(null);
  };

  const confirm = () => {
    if (!decision) return;
    startTransition(async () => {
      const action = decision === "approve" ? approveResponseAction : rejectResponseAction;
      const result = await action({ id: responseId, note });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDecision(null);
      setNote("");
      toast.success(result.message ?? "Saved.");
      router.refresh();
    });
  };

  const text = decision ? copy[decision] : null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {canApprove ? (
          <Button onClick={() => open("approve")}>
            <CircleCheckIcon aria-hidden="true" />
            Approve
          </Button>
        ) : null}
        {canReject ? (
          <Button variant="outline" onClick={() => open("reject")}>
            <CircleXIcon aria-hidden="true" />
            Reject
          </Button>
        ) : null}
      </div>
      <Dialog
        open={decision !== null}
        onOpenChange={(next) => !next && !isPending && setDecision(null)}
      >
        <DialogContent>
          {text ? (
            <>
              <DialogHeader>
                <DialogTitle>{text.title}</DialogTitle>
                <DialogDescription>{text.description}</DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-2">
                <Label htmlFor="review-note">Note (optional)</Label>
                <Textarea
                  id="review-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={1000}
                  rows={4}
                  placeholder="Visible to other admins on this response"
                />
              </div>
              {error ? (
                <Alert variant="destructive" role="alert">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
              <DialogFooter>
                <Button variant="outline" onClick={() => setDecision(null)} disabled={isPending}>
                  Cancel
                </Button>
                <Button
                  variant={decision === "reject" ? "destructive" : "default"}
                  onClick={confirm}
                  disabled={isPending}
                >
                  {isPending ? <Loader2Icon aria-hidden="true" className="animate-spin" /> : null}
                  {text.confirm}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
