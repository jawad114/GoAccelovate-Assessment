"use client";

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FieldDraft } from "@/lib/survey/builder";

type OptionDraft = FieldDraft["options"][number];

const move = <T,>(items: T[], from: number, to: number) => {
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
};

/** Editable list of a field's options. Saved option values never change, only labels. */
export function OptionsEditor({
  fieldKey,
  options,
  onChange,
}: {
  fieldKey: string;
  options: OptionDraft[];
  onChange: (options: OptionDraft[]) => void;
}) {
  const update = (index: number, label: string) =>
    onChange(
      options.map((option, position) => (position === index ? { ...option, label } : option)),
    );

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">Options</legend>
      <ol className="flex flex-col gap-2">
        {options.map((option, index) => (
          <li key={`${option.value || "new"}-${index}`} className="flex items-center gap-1">
            <span className="w-6 shrink-0 text-right text-xs text-muted-foreground">
              {index + 1}.
            </span>
            <Input
              value={option.label}
              onChange={(event) => update(index, event.target.value)}
              aria-label={`Option ${index + 1} label`}
              maxLength={200}
              id={`${fieldKey}-option-${index}`}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Move option ${index + 1} up`}
              disabled={index === 0}
              onClick={() => onChange(move(options, index, index - 1))}
            >
              <ArrowUpIcon aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Move option ${index + 1} down`}
              disabled={index === options.length - 1}
              onClick={() => onChange(move(options, index, index + 1))}
            >
              <ArrowDownIcon aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove option ${index + 1}`}
              onClick={() => onChange(options.filter((_, position) => position !== index))}
            >
              <XIcon aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ol>
      <Button
        type="button"
        variant="outline"
        className="self-start"
        onClick={() => {
          onChange([...options, { label: `Option ${options.length + 1}`, value: "" }]);
          // Focus the new option's label once it renders.
          window.requestAnimationFrame(() =>
            document.getElementById(`${fieldKey}-option-${options.length}`)?.focus(),
          );
        }}
      >
        <PlusIcon aria-hidden="true" />
        Add option
      </Button>
      <p className="text-xs text-muted-foreground">
        Renaming an option keeps existing answers linked to it. Removing one leaves older answers
        readable, because each response keeps the version it was submitted with.
      </p>
    </fieldset>
  );
}
