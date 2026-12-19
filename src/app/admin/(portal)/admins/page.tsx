import type { Metadata } from "next";
import { AdminStatus } from "@/generated/prisma/enums";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminRowActions } from "@/components/admin/admin-row-actions";
import { InvitationRowActions } from "@/components/admin/invitation-row-actions";
import { InviteAdminDialog } from "@/components/admin/invite-admin-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listAdmins, listPendingInvitations } from "@/lib/admin/admin-query";
import { can, roleLabels } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate, formatRelative } from "@/lib/format-date";

export const metadata: Metadata = { title: "Admins" };

export default async function AdminsPage() {
  const currentAdmin = await requireAdmin();
  const [admins, invitations] = await Promise.all([listAdmins(), listPendingInvitations()]);
  const canManage = can(currentAdmin.role, "manageAdmins");

  return (
    <>
      <AdminPageHeader
        title="Admins"
        description={
          canManage
            ? "Invite people to the admin portal and manage their roles."
            : "People with access to the admin portal. Only super admins can make changes."
        }
        actions={canManage ? <InviteAdminDialog /> : null}
      />

      <section aria-labelledby="admins-heading" className="flex flex-col gap-3">
        <h2 id="admins-heading" className="font-heading text-lg font-semibold">
          {admins.length === 1 ? "1 admin" : `${admins.length} admins`}
        </h2>
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Name</TableHead>
                <TableHead scope="col">Role</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col">Last sign in</TableHead>
                {canManage ? (
                  <TableHead scope="col" className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.map((admin) => (
                <TableRow key={admin.id}>
                  <TableCell className="min-w-48 whitespace-normal">
                    <span className="font-medium">{admin.name}</span>
                    {admin.id === currentAdmin.id ? (
                      <span className="text-muted-foreground"> (you)</span>
                    ) : null}
                    <p className="text-xs break-all text-muted-foreground">{admin.email}</p>
                  </TableCell>
                  <TableCell>{roleLabels[admin.role]}</TableCell>
                  <TableCell>
                    {admin.status === AdminStatus.ACTIVE ? (
                      <Badge variant="secondary">Active</Badge>
                    ) : (
                      <Badge variant="destructive">Disabled</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {admin.lastLoginAt ? formatRelative(admin.lastLoginAt) : "Never"}
                  </TableCell>
                  {canManage ? (
                    <TableCell>
                      <AdminRowActions
                        admin={admin}
                        isSelf={admin.id === currentAdmin.id}
                        isLastAdmin={admins.length <= 1}
                      />
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section aria-labelledby="invitations-heading" className="flex flex-col gap-3">
        <h2 id="invitations-heading" className="font-heading text-lg font-semibold">
          Pending invitations
        </h2>
        {invitations.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No invitations are waiting to be accepted.
          </p>
        ) : (
          <ul className="flex flex-col divide-y rounded-xl border">
            {invitations.map((invitation) => {
              return (
                <li
                  key={invitation.id}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium break-all">{invitation.email}</span>
                    <span className="text-xs text-muted-foreground">
                      {roleLabels[invitation.role]} · invited by{" "}
                      {invitation.invitedBy?.name ?? "a removed admin"} on{" "}
                      {formatDate(invitation.createdAt)} ·{" "}
                      {invitation.expired ? (
                        <span className="text-destructive">expired</span>
                      ) : (
                        `expires ${formatRelative(invitation.expiresAt)}`
                      )}
                    </span>
                  </div>
                  {canManage ? (
                    <InvitationRowActions id={invitation.id} email={invitation.email} />
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
