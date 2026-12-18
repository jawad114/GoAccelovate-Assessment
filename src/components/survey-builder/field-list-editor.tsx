"use client";

import { useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  CopyIcon,
  GripVerticalIcon,
  Trash2Icon,
} from "lucide-react";
import { FieldType } from "@/generated/prisma/enums";
import { AddFieldMenu } from "@/components/survey-builder/add-field-menu";
import { FieldEditor } from "@/components/survey-builder/field-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { blankField, newFieldKey, type FieldDraft } from "@/lib/survey/builder";
import { displayRoleLabels, fieldTypeLabels } from "@/lib/survey/field-types";
import { cn } from "@/lib/utils";

const move = <T,>(items: T[], from: number, to: number) => {
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
};

/**
 * The ordered list of fields. Drag a card by its handle to reorder it, or use the arrow
 * buttons, which also work with a keyboard and on touch screens.
 */
export function FieldListEditor({
  fields,
  onChange,
  issueKeys,
}: {
  fields: FieldDraft[];
  onChange: (fields: FieldDraft[]) => void;
  issueKeys: Set<string>;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const keys = fields.map((field) => field.key);

  const update = (index: number, patch: Partial<FieldDraft>) =>
    onChange(
      fields.map((field, position) => (position === index ? { ...field, ...patch } : field)),
    );

  const moveField = (from: number, to: number) => {
    if (to < 0 || to >= fields.length || from === to) return;
    onChange(move(fields, from, to));
    setAnnouncement(
      `${fields[from]?.label ?? "Field"} moved to position ${to + 1} of ${fields.length}.`,
    );
  };

  const add = (type: FieldType) => {
    const field = blankField(type, keys);
    onChange([...fields, field]);
    setExpanded(field.key);
    window.requestAnimationFrame(() =>
      document
        .getElementById(`builder-field-${field.key}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  };

  const duplicate = (index: number) => {
    const source = fields[index];
    if (!source) return;
    const copy: FieldDraft = {
      ...source,
      key: newFieldKey(`${source.label} copy`, keys),
      label: `${source.label} (copy)`,
      // A copy must not claim a card slot that the original already fills.
      displayRole: null,
      options: source.options.map((option) => ({ label: option.label, value: "" })),
    };
    onChange([...fields.slice(0, index + 1), copy, ...fields.slice(index + 1)]);
    setExpanded(copy.key);
  };

  const remove = (index: number) => {
    const field = fields[index];
    onChange(fields.filter((_, position) => position !== index));
    setAnnouncement(`${field?.label ?? "Field"} removed.`);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {fields.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No fields yet. Add the first question below.
        </p>
      ) : null}
      <ol className="flex flex-col gap-2">
        {fields.map((field, index) => {
          const open = expanded === field.key;
          const isHeading = field.type === FieldType.SECTION_HEADING;
          return (
            <li
              key={field.key}
              id={`builder-field-${field.key}`}
              onDragOver={(event) => {
                if (dragging === null) return;
                event.preventDefault();
                setDropTarget(index);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragging !== null) moveField(dragging, index);
                setDragging(null);
                setDropTarget(null);
              }}
              className={cn(
                "rounded-xl border bg-card transition-shadow",
                isHeading && "border-primary/40 bg-primary/5",
                issueKeys.has(field.key) && "border-destructive",
                dropTarget === index && dragging !== index && "ring-2 ring-primary",
                dragging === index && "opacity-50",
              )}
            >
              <div className="flex items-center gap-1 p-1.5">
                <span
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", field.key);
                    setDragging(index);
                  }}
                  onDragEnd={() => {
                    setDragging(null);
                    setDropTarget(null);
                  }}
                  className="hidden size-11 shrink-0 cursor-grab items-center justify-center rounded-lg text-muted-foreground hover:bg-muted active:cursor-grabbing sm:flex"
                  title="Drag to reorder"
                  aria-hidden="true"
                >
                  <GripVerticalIcon className="size-4" />
                </span>
                <button
                  type="button"
                  onClick={() => setExpanded(open ? null : field.key)}
                  aria-expanded={open}
                  aria-controls={`builder-panel-${field.key}`}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span
                      className={cn(
                        "truncate",
                        isHeading ? "font-heading font-semibold" : "font-medium",
                      )}
                    >
                      {index + 1}. {field.label || "Untitled field"}
                      {field.required ? <span className="text-destructive"> *</span> : null}
                    </span>
                    <span className="flex flex-wrap gap-1 pt-0.5">
                      <Badge variant="outline">{fieldTypeLabels[field.type]}</Badge>
                      {field.displayRole ? (
                        <Badge variant="secondary">{displayRoleLabels[field.displayRole]}</Badge>
                      ) : null}
                    </span>
                  </span>
                  <ChevronDownIcon
                    aria-hidden="true"
                    className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")}
                  />
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${field.label} up`}
                  disabled={index === 0}
                  onClick={() => moveField(index, index - 1)}
                >
                  <ArrowUpIcon aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${field.label} down`}
                  disabled={index === fields.length - 1}
                  onClick={() => moveField(index, index + 1)}
                >
                  <ArrowDownIcon aria-hidden="true" />
                </Button>
              </div>
              {open ? (
                <div id={`builder-panel-${field.key}`} className="flex flex-col gap-4 border-t p-4">
                  <FieldEditor field={field} onChange={(patch) => update(index, patch)} />
                  <div className="flex flex-wrap gap-2 border-t pt-4">
                    <Button type="button" variant="outline" onClick={() => duplicate(index)}>
                      <CopyIcon aria-hidden="true" />
                      Duplicate field
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="text-destructive"
                      onClick={() => remove(index)}
                    >
                      <Trash2Icon aria-hidden="true" />
                      Remove field
                    </Button>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div>
        <AddFieldMenu onAdd={add} />
      </div>
    </div>
  );
}
