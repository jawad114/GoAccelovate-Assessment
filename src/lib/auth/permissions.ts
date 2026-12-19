import { AdminRole } from "@/generated/prisma/enums";

/**
 * Role-based permissions.
 * - VIEWER can read everything in the admin portal but change nothing.
 * - ADMIN can also review responses, manage resources and edit surveys.
 * - SUPER_ADMIN can also invite, edit and delete admins.
 */
export type Permission = "view" | "manageContent" | "manageAdmins";

const rolePermissions: Record<AdminRole, readonly Permission[]> = {
  [AdminRole.VIEWER]: ["view"],
  [AdminRole.ADMIN]: ["view", "manageContent"],
  [AdminRole.SUPER_ADMIN]: ["view", "manageContent", "manageAdmins"],
};

export const can = (role: AdminRole, permission: Permission) =>
  rolePermissions[role].includes(permission);

export const roleLabels: Record<AdminRole, string> = {
  [AdminRole.SUPER_ADMIN]: "Super admin",
  [AdminRole.ADMIN]: "Admin",
  [AdminRole.VIEWER]: "Viewer",
};
