"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SurveyDraft } from "@/lib/survey/builder";

type Texts = Omit<SurveyDraft, "fields">;

function TextRow({
  label,
  hint,
  value,
  onChange,
  multiline,
  rows = 3,
  type = "text",
  maxLength,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  rows?: number;
  type?: string;
  maxLength: number;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea
          id={id}
          rows={rows}
          value={value}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
      ) : (
        <Input
          id={id}
          type={type}
          value={value}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
      )}
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** The survey's own texts: title, intro, deadline, contact, closing message and terms. */
export function SurveyTextEditor({
  texts,
  onChange,
}: {
  texts: Texts;
  onChange: (patch: Partial<Texts>) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <TextRow
        label="Title"
        value={texts.title}
        maxLength={200}
        onChange={(title) => onChange({ title })}
      />
      <TextRow
        label="Intro text"
        multiline
        rows={5}
        maxLength={5000}
        value={texts.introText}
        onChange={(introText) => onChange({ introText })}
      />
      <TextRow
        label="Submission deadline"
        hint="Shown under the intro, for example “Please respond by March 31.”"
        value={texts.deadlineText ?? ""}
        maxLength={300}
        onChange={(deadlineText) => onChange({ deadlineText: deadlineText || null })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextRow
          label="Contact name"
          value={texts.contactName ?? ""}
          maxLength={200}
          onChange={(contactName) => onChange({ contactName: contactName || null })}
        />
        <TextRow
          label="Contact email"
          type="email"
          value={texts.contactEmail ?? ""}
          maxLength={254}
          onChange={(contactEmail) => onChange({ contactEmail: contactEmail || null })}
        />
      </div>
      <TextRow
        label="Closing message"
        hint="Shown after someone submits the form."
        multiline
        maxLength={2000}
        value={texts.closingMessage}
        onChange={(closingMessage) => onChange({ closingMessage })}
      />
      <TextRow
        label="Terms and conditions"
        hint="Shown above the terms acknowledgement field."
        multiline
        rows={6}
        maxLength={20000}
        value={texts.termsText}
        onChange={(termsText) => onChange({ termsText })}
      />
    </div>
  );
}
