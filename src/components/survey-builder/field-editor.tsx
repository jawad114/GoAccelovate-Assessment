"use client";

import { useId } from "react";
import { FieldType, type DisplayRole } from "@/generated/prisma/enums";
import { OptionsEditor } from "@/components/survey-builder/options-editor";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { FieldDraft } from "@/lib/survey/builder";
import type { FieldValidation } from "@/lib/survey/definition";
import {
  displayRoleLabels,
  noPlaceholderTypes,
  optionFieldTypes,
  otherFieldTypes,
  rolesForType,
  textFieldTypes,
} from "@/lib/survey/field-types";

const noRole = "none";
const noFormat = "none";

function NumberRule({
  label,
  value,
  onChange,
  min,
}: {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  min?: number;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        value={value ?? ""}
        onChange={(event) => {
          const next = event.target.value === "" ? undefined : Number(event.target.value);
          onChange(next === undefined || Number.isFinite(next) ? next : undefined);
        }}
      />
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col">
        <Label htmlFor={id}>{label}</Label>
        {description ? <span className="text-xs text-muted-foreground">{description}</span> : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

/** Settings for one field: text, required, options, Other and N/A, validation and card mapping. */
export function FieldEditor({
  field,
  onChange,
}: {
  field: FieldDraft;
  onChange: (patch: Partial<FieldDraft>) => void;
}) {
  const id = useId();
  const isHeading = field.type === FieldType.SECTION_HEADING;
  const isTerms = field.type === FieldType.TERMS;
  const setRule = (patch: Partial<FieldValidation>) => {
    const next: FieldValidation = { ...field.validation, ...patch };
    for (const key of Object.keys(next) as (keyof FieldValidation)[]) {
      if (next[key] === undefined) delete next[key];
    }
    onChange({ validation: next });
  };
  const roles = rolesForType(field.type);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-label`}>{isHeading ? "Heading" : "Question label"}</Label>
        <Input
          id={`${id}-label`}
          value={field.label}
          maxLength={300}
          onChange={(event) => onChange({ label: event.target.value })}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-help`}>{isHeading ? "Text under the heading" : "Helper text"}</Label>
        <Textarea
          id={`${id}-help`}
          rows={2}
          maxLength={1000}
          value={field.helperText ?? ""}
          onChange={(event) => onChange({ helperText: event.target.value || null })}
        />
      </div>
      {noPlaceholderTypes.includes(field.type) ? null : (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-placeholder`}>Placeholder</Label>
          <Input
            id={`${id}-placeholder`}
            value={field.placeholder ?? ""}
            maxLength={200}
            onChange={(event) => onChange({ placeholder: event.target.value || null })}
          />
        </div>
      )}

      {isHeading ? null : (
        <div className="flex flex-col gap-4 rounded-lg border p-4">
          <ToggleRow
            label="Required"
            description={isTerms ? "Submitters must tick the box to send the form." : undefined}
            checked={field.required}
            onChange={(required) => onChange({ required })}
          />
          {otherFieldTypes.includes(field.type) ? (
            <>
              <ToggleRow
                label={'Allow "Other (please specify)"'}
                checked={field.allowOther}
                onChange={(allowOther) => onChange({ allowOther })}
              />
              {field.allowOther ? (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`${id}-other`}>Other option label</Label>
                  <Input
                    id={`${id}-other`}
                    placeholder="Other (please specify)"
                    maxLength={100}
                    value={field.otherLabel ?? ""}
                    onChange={(event) => onChange({ otherLabel: event.target.value || null })}
                  />
                </div>
              ) : null}
            </>
          ) : null}
          {isTerms ? null : (
            <>
              <ToggleRow
                label={'Allow "N/A"'}
                description="Shows a checkbox that answers the question as not applicable."
                checked={field.allowNa}
                onChange={(allowNa) => onChange({ allowNa })}
              />
              {field.allowNa ? (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`${id}-na`}>N/A label</Label>
                  <Input
                    id={`${id}-na`}
                    placeholder="N/A"
                    maxLength={100}
                    value={field.naLabel ?? ""}
                    onChange={(event) => onChange({ naLabel: event.target.value || null })}
                  />
                </div>
              ) : null}
            </>
          )}
        </div>
      )}

      {optionFieldTypes.includes(field.type) ? (
        <OptionsEditor
          fieldKey={field.key}
          options={field.options}
          onChange={(options) => onChange({ options })}
        />
      ) : null}

      {textFieldTypes.includes(field.type) ? (
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium">Validation</legend>
          <NumberRule
            label="Minimum characters"
            min={0}
            value={field.validation.minLength}
            onChange={(minLength) => setRule({ minLength })}
          />
          <NumberRule
            label="Maximum characters"
            min={1}
            value={field.validation.maxLength}
            onChange={(maxLength) => setRule({ maxLength })}
          />
          {field.type === FieldType.LONG_TEXT ? (
            <NumberRule
              label="Word limit"
              min={1}
              value={field.validation.maxWords}
              onChange={(maxWords) => setRule({ maxWords })}
            />
          ) : (
            <div className="flex flex-col gap-1.5">
              <Label id={`${id}-format`}>Format</Label>
              <Select
                value={field.validation.format ?? noFormat}
                onValueChange={(value) =>
                  setRule({ format: value === "zip" || value === "phone" ? value : undefined })
                }
              >
                <SelectTrigger aria-labelledby={`${id}-format`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={noFormat}>Any text</SelectItem>
                  <SelectItem value="zip">US ZIP code</SelectItem>
                  <SelectItem value="phone">US phone number</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </fieldset>
      ) : null}

      {field.type === FieldType.NUMBER ? (
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium">Validation</legend>
          <NumberRule
            label="Minimum"
            value={field.validation.min}
            onChange={(min) => setRule({ min })}
          />
          <NumberRule
            label="Maximum"
            value={field.validation.max}
            onChange={(max) => setRule({ max })}
          />
        </fieldset>
      ) : null}

      {roles.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <Label id={`${id}-role`}>Show on the home page card as</Label>
          <Select
            value={field.displayRole ?? noRole}
            onValueChange={(value) =>
              onChange({ displayRole: value === noRole ? null : (value as DisplayRole) })
            }
          >
            <SelectTrigger aria-labelledby={`${id}-role`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={noRole}>Not on the card (Read more only)</SelectItem>
              {roles.map((role) => (
                <SelectItem key={role} value={role}>
                  {displayRoleLabels[role]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Every answer is shown in the Read more view whether or not it is on the card.
          </p>
        </div>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Answer key: <code className="rounded bg-muted px-1 py-0.5">{field.key}</code>. It stays the
        same when you rename the field, so existing answers stay linked.
      </p>
    </div>
  );
}
