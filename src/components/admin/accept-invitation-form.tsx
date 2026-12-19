"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CircleCheckIcon, Loader2Icon } from "lucide-react";
import { acceptInvitationAction } from "@/app/admin/(auth)/invite/[token]/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  ) : null;
}

export function AcceptInvitationForm({
  token,
  defaultName,
  email,
}: {
  token: string;
  defaultName: string;
  email: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await acceptInvitationAction({
        token,
        name: String(form.get("name") ?? ""),
        password: String(form.get("password") ?? ""),
        confirmPassword: String(form.get("confirmPassword") ?? ""),
      });
      if (result.ok) {
        setDone(result.message ?? "Your account is ready.");
        return;
      }
      setError(result.error);
      setFieldErrors(result.fieldErrors ?? {});
    });
  };

  if (done) {
    return (
      <div role="status" className="flex flex-col items-center gap-4 text-center">
        <CircleCheckIcon aria-hidden="true" className="size-10 text-emerald-600" />
        <p>{done}</p>
        <Button asChild>
          <Link href="/admin/login">Sign in</Link>
        </Button>
      </div>
    );
  }

  const describedBy = (name: string) => (fieldErrors[name] ? `${name}-error` : undefined);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {error ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {/* Lets password managers save the login against the right email. */}
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Your name</Label>
        <Input
          id="name"
          name="name"
          defaultValue={defaultName}
          autoComplete="name"
          required
          maxLength={120}
          aria-invalid={Boolean(fieldErrors.name) || undefined}
          aria-describedby={describedBy("name")}
        />
        <FieldError id="name-error" message={fieldErrors.name} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          aria-invalid={Boolean(fieldErrors.password) || undefined}
          aria-describedby={["password-hint", describedBy("password")].filter(Boolean).join(" ")}
        />
        <p id="password-hint" className="text-xs text-muted-foreground">
          At least 12 characters. A short phrase is easier to remember than a complex word.
        </p>
        <FieldError id="password-error" message={fieldErrors.password} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(fieldErrors.confirmPassword) || undefined}
          aria-describedby={describedBy("confirmPassword")}
        />
        <FieldError id="confirmPassword-error" message={fieldErrors.confirmPassword} />
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? <Loader2Icon aria-hidden="true" className="animate-spin" /> : null}
        Create my account
      </Button>
    </form>
  );
}
