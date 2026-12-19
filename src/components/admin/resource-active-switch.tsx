"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { setResourceActiveAction } from "@/app/admin/(portal)/resources/actions";
import { Switch } from "@/components/ui/switch";

/** Shows and changes whether a resource is live. Updates instantly, rolls back on error. */
export function ResourceActiveSwitch({
  id,
  name,
  isActive,
  disabled,
  showLabel = false,
}: {
  id: string;
  name: string;
  isActive: boolean;
  disabled?: boolean;
  showLabel?: boolean;
}) {
  const [optimistic, setOptimistic] = useOptimistic(isActive);
  const [isPending, startTransition] = useTransition();

  const onChange = (next: boolean) => {
    startTransition(async () => {
      setOptimistic(next);
      const result = await setResourceActiveAction(id, next);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
    });
  };

  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
      <Switch
        checked={optimistic}
        onCheckedChange={onChange}
        disabled={disabled || isPending}
        aria-label={showLabel ? undefined : `${name} is ${optimistic ? "active" : "inactive"}`}
      />
      <span className={showLabel ? undefined : "sr-only"}>
        {optimistic ? "Active" : "Inactive"}
      </span>
    </label>
  );
}
