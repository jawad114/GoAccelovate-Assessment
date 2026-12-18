import { CircleCheckIcon, CircleXIcon, ClockIcon } from "lucide-react";
import { ResponseStatus } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";

export const responseStatusLabels: Record<ResponseStatus, string> = {
  [ResponseStatus.PENDING]: "Pending",
  [ResponseStatus.APPROVED]: "Approved",
  [ResponseStatus.REJECTED]: "Rejected",
};

const styles: Record<
  ResponseStatus,
  { variant: "secondary" | "default" | "destructive"; icon: typeof ClockIcon }
> = {
  [ResponseStatus.PENDING]: { variant: "secondary", icon: ClockIcon },
  [ResponseStatus.APPROVED]: { variant: "default", icon: CircleCheckIcon },
  [ResponseStatus.REJECTED]: { variant: "destructive", icon: CircleXIcon },
};

export function ResponseStatusBadge({ status }: { status: ResponseStatus }) {
  const { variant, icon: Icon } = styles[status];
  return (
    <Badge variant={variant}>
      <Icon aria-hidden="true" />
      {responseStatusLabels[status]}
    </Badge>
  );
}
