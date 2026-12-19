"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2Icon, PencilIcon, Trash2Icon } from "lucide-react";
import { AdminStatus, type AdminRole } from "@/generated/prisma/enums";
import { deleteAdminAction, updateAdminAction } from "@/app/admin/(portal)/admins/actions";
import { RoleSelect } from "@/components/admin/role-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function AdminRowActions({
  admin,
  isSelf,
  isLastAdmin,
}: {
  admin: { id: string; name: string; email: string; role: AdminRole; status: AdminStatus };
  isSelf: boolean;
  isLastAdmin: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState(admin.name);
  const [role, setRole] = useState(admin.role);
  const [active, setActive] = useState(admin.status === AdminStatus.ACTIVE);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const openEditor = () => {
    setName(admin.name);
    setRole(admin.role);
    setActive(admin.status === AdminStatus.ACTIVE);
    setError(null);
    setEditing(true);
  };

  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateAdminAction(admin.id, {
        name,
        role,
        status: active ? AdminStatus.ACTIVE : AdminStatus.DISABLED,
      });
      if (!result.ok) {
        setError(result.fieldErrors?.name ?? result.error);
        return;
      }
      toast.success(result.message);
      setEditing(false);
      router.refresh();
    });
  };

  const remove = () =>
    startTransition(async () => {
      const result = await deleteAdminAction(admin.id);
      setDeleting(false);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });

  const deleteBlocked = isSelf
    ? "You cannot delete your own account"
    : isLastAdmin
      ? "The last remaining admin cannot be deleted"
      : null;

  return (
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" size="icon" aria-label={`Edit ${admin.name}`} onClick={openEditor}>
        <PencilIcon aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="text-destructive"
        aria-label={deleteBlocked ?? `Delete ${admin.name}`}
        title={deleteBlocked ?? undefined}
        disabled={Boolean(deleteBlocked)}
        onClick={() => setDeleting(true)}
      >
        <Trash2Icon aria-hidden="true" />
      </Button>

      <Dialog open={editing} onOpenChange={(next) => !isPending && setEditing(next)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit {admin.name}</DialogTitle>
            <DialogDescription>{admin.email}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="flex flex-col gap-4">
            {error ? (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <div className="flex flex-col gap-2">
              <Label htmlFor={`name-${admin.id}`}>Name</Label>
              <Input
                id={`name-${admin.id}`}
                value={name}
                maxLength={120}
                required
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label id={`role-${admin.id}`}>Role</Label>
              <RoleSelect
                labelId={`role-${admin.id}`}
                value={role}
                onChange={setRole}
                disabled={isSelf}
              />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
              <div className="flex flex-col">
                <Label htmlFor={`status-${admin.id}`}>Active</Label>
                <span className="text-xs text-muted-foreground">
                  Disabled admins are signed out and cannot sign in.
                </span>
              </div>
              <Switch
                id={`status-${admin.id}`}
                checked={active}
                onCheckedChange={setActive}
                disabled={isSelf}
              />
            </div>
            {isSelf ? (
              <p className="text-sm text-muted-foreground">
                You can change your own name, but not your role or status.
              </p>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? <Loader2Icon aria-hidden="true" className="animate-spin" /> : null}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting} onOpenChange={(next) => !isPending && setDeleting(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {admin.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They lose access straight away. Their past reviews and audit entries are kept but no
              longer show their name. To block access for now instead, edit them and turn off
              Active.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <Button variant="destructive" onClick={remove} disabled={isPending}>
              {isPending ? <Loader2Icon aria-hidden="true" className="animate-spin" /> : null}
              Delete admin
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
