"use client";

import { AdminRole } from "@/generated/prisma/enums";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { roleLabels } from "@/lib/auth/permissions";

export const roleDescriptions: Record<AdminRole, string> = {
  [AdminRole.SUPER_ADMIN]: "Everything, including inviting and managing admins",
  [AdminRole.ADMIN]: "Review responses, manage resources and edit surveys",
  [AdminRole.VIEWER]: "Read-only access to the admin portal",
};

export function RoleSelect({
  labelId,
  value,
  onChange,
  disabled,
}: {
  labelId: string;
  value: AdminRole;
  onChange: (role: AdminRole) => void;
  disabled?: boolean;
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as AdminRole)} disabled={disabled}>
      <SelectTrigger aria-labelledby={labelId} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.values(AdminRole).map((role) => (
          <SelectItem key={role} value={role}>
            <span className="flex flex-col">
              <span>{roleLabels[role]}</span>
              <span className="text-xs text-muted-foreground">{roleDescriptions[role]}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
