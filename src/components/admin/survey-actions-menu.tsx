"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CopyIcon,
  EllipsisVerticalIcon,
  ExternalLinkIcon,
  EyeOffIcon,
  Loader2Icon,
  PencilIcon,
  SendIcon,
  Trash2Icon,
} from "lucide-react";
import {
  deleteSurveyAction,
  duplicateSurveyAction,
  publishSurveyAction,
  unpublishSurveyAction,
} from "@/app/admin/(portal)/surveys/actions";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ActionResult } from "@/lib/action-result";

export function SurveyActionsMenu({
  id,
  title,
  isPublished,
  canEdit,
  onBuilderPage = false,
}: {
  id: string;
  title: string;
  isPublished: boolean;
  canEdit: boolean;
  onBuilderPage?: boolean;
}) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  const run = (
    action: () => Promise<ActionResult<{ id: string }>>,
    after?: (data?: { id: string }) => void,
  ) =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Done.");
      if (after) after(result.data);
      else router.refresh();
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${title}`}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2Icon aria-hidden="true" className="animate-spin" />
            ) : (
              <EllipsisVerticalIcon aria-hidden="true" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {onBuilderPage ? null : (
            <DropdownMenuItem asChild className="min-h-11">
              <Link href={`/admin/surveys/${id}`}>
                <PencilIcon aria-hidden="true" />
                {canEdit ? "Edit" : "View"}
              </Link>
            </DropdownMenuItem>
          )}
          {isPublished ? (
            <DropdownMenuItem asChild className="min-h-11">
              <Link href={`/survey/${id}`} target="_blank" rel="noopener">
                <ExternalLinkIcon aria-hidden="true" />
                Open the live form
              </Link>
            </DropdownMenuItem>
          ) : null}
          {canEdit ? (
            <>
              <DropdownMenuSeparator />
              {isPublished ? (
                <DropdownMenuItem
                  className="min-h-11"
                  onSelect={() => run(() => unpublishSurveyAction(id))}
                >
                  <EyeOffIcon aria-hidden="true" />
                  Unpublish
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  className="min-h-11"
                  onSelect={() => run(() => publishSurveyAction(id))}
                >
                  <SendIcon aria-hidden="true" />
                  Publish
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className="min-h-11"
                onSelect={() =>
                  run(
                    () => duplicateSurveyAction(id),
                    (data) => router.push(data ? `/admin/surveys/${data.id}` : "/admin/surveys"),
                  )
                }
              >
                <CopyIcon aria-hidden="true" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                className="min-h-11"
                onSelect={() => setConfirmDelete(true)}
              >
                <Trash2Icon aria-hidden="true" />
                Delete
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {title}?</AlertDialogTitle>
            <AlertDialogDescription>
              The survey is removed from the builder and the public site. Responses already
              submitted, and resources made from them, are kept and stay readable.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirmDelete(false);
                run(
                  () => deleteSurveyAction(id),
                  () => (onBuilderPage ? router.push("/admin/surveys") : router.refresh()),
                );
              }}
            >
              Delete survey
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
