"use client";

import { FieldType } from "@/generated/prisma/enums";
import { ImagePicker } from "@/components/survey/image-picker";
import { TimePicker } from "@/components/survey/time-picker";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { resourceImageUrl } from "@/lib/images";
import { agreedValue, countWords, type Answer } from "@/lib/survey/answers";
import { daysOfWeek, otherOptionValue, type FieldDefinition } from "@/lib/survey/definition";
import { cn } from "@/lib/utils";

const naValue = "__na__";

type ControlProps = {
  field: FieldDefinition;
  answer: Answer | undefined;
  onChange: (answer: Answer | undefined) => void;
  error?: string;
  termsText: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  disabled?: boolean;
  /** Stored image file name, when editing an answer that already has an image. */
  existingImagePath?: string | null;
};

const inputTypes: Partial<Record<FieldType, React.HTMLInputTypeAttribute>> = {
  [FieldType.EMAIL]: "email",
  [FieldType.PHONE]: "tel",
  [FieldType.URL]: "url",
  [FieldType.NUMBER]: "number",
};

const inputModes: Partial<Record<FieldType, React.HTMLAttributes<HTMLInputElement>["inputMode"]>> =
  {
    [FieldType.EMAIL]: "email",
    [FieldType.PHONE]: "tel",
    [FieldType.URL]: "url",
    [FieldType.NUMBER]: "decimal",
  };

const autoCompletes: Partial<Record<FieldType, string>> = {
  [FieldType.EMAIL]: "email",
  [FieldType.PHONE]: "tel",
  [FieldType.URL]: "url",
};

const otherLabelFor = (field: FieldDefinition) => field.otherLabel || "Other (please specify)";
const naLabelFor = (field: FieldDefinition) => field.naLabel || "N/A";

function RequiredMark({ required }: { required: boolean }) {
  if (!required) return <span className="font-normal text-muted-foreground"> (optional)</span>;
  return (
    <>
      <span aria-hidden="true" className="text-destructive">
        {" "}
        *
      </span>
      <span className="sr-only"> (required)</span>
    </>
  );
}

function OtherInput({
  id,
  field,
  answer,
  onChange,
  disabled,
}: {
  id: string;
  field: FieldDefinition;
  answer: Answer | undefined;
  onChange: (otherText: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5 pl-7">
      <Label htmlFor={`${id}-other`} className="font-normal">
        Please specify ({otherLabelFor(field).replace(/\s*\(please specify\)\s*/i, "") || "Other"})
      </Label>
      <Input
        id={`${id}-other`}
        value={answer?.otherText ?? ""}
        maxLength={200}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
      />
    </div>
  );
}

/**
 * Renders one survey field from its definition. Nothing about the survey's questions is
 * hard-coded here: type, label, help text, options, Other and N/A all come from the field.
 */
export function SurveyFieldControl({
  field,
  answer,
  onChange,
  error,
  termsText,
  file,
  onFileChange,
  disabled,
  existingImagePath,
}: ControlProps) {
  const id = `field-${field.key}`;
  const helpId = field.helperText ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(" ") || undefined;
  const invalid = Boolean(error);
  const isNa = Boolean(answer?.na);
  const text = typeof answer?.value === "string" ? answer.value : "";
  const list = Array.isArray(answer?.value) ? answer.value : [];

  if (field.type === FieldType.SECTION_HEADING) {
    return (
      <div className="flex flex-col gap-1 border-b pt-4 pb-2 first:pt-0">
        <h2 className="font-heading text-xl font-semibold">{field.label}</h2>
        {field.helperText ? <p className="text-muted-foreground">{field.helperText}</p> : null}
      </div>
    );
  }

  const helper = field.helperText ? (
    <p id={helpId} className="text-sm text-muted-foreground">
      {field.helperText}
    </p>
  ) : null;

  const errorMessage = error ? (
    <p id={errorId} className="text-sm font-medium text-destructive">
      {error}
    </p>
  ) : null;

  const naToggle =
    field.allowNa &&
    (field.type === FieldType.SHORT_TEXT ||
      field.type === FieldType.LONG_TEXT ||
      field.type === FieldType.URL ||
      field.type === FieldType.EMAIL ||
      field.type === FieldType.PHONE ||
      field.type === FieldType.NUMBER) ? (
      <div className="flex items-center gap-2">
        <Checkbox
          id={`${id}-na`}
          checked={isNa}
          disabled={disabled}
          onCheckedChange={(checked) => onChange(checked === true ? { na: true } : undefined)}
        />
        <Label htmlFor={`${id}-na`} className="font-normal">
          {naLabelFor(field)}
        </Label>
      </div>
    ) : null;

  // Choice fields are grouped in a fieldset so the question is read as the group's name.
  if (field.type === FieldType.RADIO || field.type === FieldType.CHECKBOXES) {
    const isRadio = field.type === FieldType.RADIO;
    const choices = [
      ...field.options,
      ...(field.allowOther ? [{ label: otherLabelFor(field), value: otherOptionValue }] : []),
    ];

    const toggleCheckbox = (value: string, checked: boolean) => {
      const next = checked ? [...list, value] : list.filter((item) => item !== value);
      onChange(next.length > 0 ? { value: next, otherText: answer?.otherText } : undefined);
    };

    return (
      <fieldset
        className="flex flex-col gap-3"
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
      >
        <legend className="mb-1 font-medium">
          {field.label}
          <RequiredMark required={field.required} />
        </legend>
        {helper}
        {isRadio ? (
          <RadioGroup
            value={isNa ? naValue : text}
            onValueChange={(value) =>
              onChange(value === naValue ? { na: true } : { value, otherText: answer?.otherText })
            }
            disabled={disabled}
            className="gap-1"
          >
            {[
              ...choices,
              ...(field.allowNa ? [{ label: naLabelFor(field), value: naValue }] : []),
            ].map((option) => (
              <div key={option.value} className="flex min-h-11 items-center gap-3">
                <RadioGroupItem id={`${id}-${option.value}`} value={option.value} />
                <Label htmlFor={`${id}-${option.value}`} className="font-normal">
                  {option.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        ) : (
          <div className="grid gap-1 sm:grid-cols-2">
            {choices.map((option) => (
              <div key={option.value} className="flex min-h-11 items-center gap-3">
                <Checkbox
                  id={`${id}-${option.value}`}
                  checked={!isNa && list.includes(option.value)}
                  disabled={disabled || isNa}
                  onCheckedChange={(checked) => toggleCheckbox(option.value, checked === true)}
                />
                <Label htmlFor={`${id}-${option.value}`} className="font-normal">
                  {option.label}
                </Label>
              </div>
            ))}
            {field.allowNa ? (
              <div className="flex min-h-11 items-center gap-3">
                <Checkbox
                  id={`${id}-na`}
                  checked={isNa}
                  disabled={disabled}
                  onCheckedChange={(checked) =>
                    onChange(checked === true ? { na: true } : undefined)
                  }
                />
                <Label htmlFor={`${id}-na`} className="font-normal">
                  {naLabelFor(field)}
                </Label>
              </div>
            ) : null}
          </div>
        )}
        {!isNa && (isRadio ? text === otherOptionValue : list.includes(otherOptionValue)) ? (
          <OtherInput
            id={id}
            field={field}
            answer={answer}
            disabled={disabled}
            onChange={(otherText) => onChange({ value: answer?.value, otherText })}
          />
        ) : null}
        {errorMessage}
      </fieldset>
    );
  }

  if (field.type === FieldType.TERMS) {
    return (
      <div className="flex flex-col gap-3">
        <div
          className="max-h-60 overflow-y-auto rounded-lg border bg-muted/40 p-4 text-sm whitespace-pre-line"
          tabIndex={0}
          aria-label="Terms and conditions"
        >
          {termsText}
        </div>
        <div className="flex min-h-11 items-start gap-3">
          <Checkbox
            id={id}
            className="mt-0.5"
            checked={text === agreedValue}
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onCheckedChange={(checked) =>
              onChange(checked === true ? { value: agreedValue } : undefined)
            }
          />
          <Label htmlFor={id} className="leading-snug font-medium">
            {field.label}
            <RequiredMark required={field.required} />
          </Label>
        </div>
        {helper}
        {errorMessage}
      </div>
    );
  }

  let control: React.ReactNode;
  switch (field.type) {
    case FieldType.LONG_TEXT: {
      const maxWords = field.validation.maxWords;
      const words = countWords(text);
      control = (
        <>
          <Textarea
            id={id}
            value={isNa ? "" : text}
            placeholder={field.placeholder ?? undefined}
            disabled={disabled || isNa}
            aria-invalid={invalid || undefined}
            aria-describedby={
              [describedBy, maxWords ? `${id}-count` : undefined].filter(Boolean).join(" ") ||
              undefined
            }
            onChange={(event) =>
              onChange(event.target.value ? { value: event.target.value } : undefined)
            }
            className="min-h-32"
          />
          {maxWords ? (
            <p
              id={`${id}-count`}
              aria-live="polite"
              className={cn(
                "text-sm",
                words > maxWords ? "font-medium text-destructive" : "text-muted-foreground",
              )}
            >
              {words} / {maxWords} words
            </p>
          ) : null}
        </>
      );
      break;
    }
    case FieldType.SELECT:
    case FieldType.DAY_OF_WEEK: {
      const options =
        field.type === FieldType.DAY_OF_WEEK
          ? daysOfWeek.map((day) => ({ label: day, value: day }))
          : field.options;
      control = (
        <>
          <Select
            value={isNa ? naValue : text}
            onValueChange={(value) =>
              onChange(value === naValue ? { na: true } : { value, otherText: answer?.otherText })
            }
            disabled={disabled}
          >
            <SelectTrigger
              id={id}
              className="w-full sm:max-w-md"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            >
              <SelectValue placeholder={field.placeholder ?? "Choose an option"} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
              {field.allowOther ? (
                <SelectItem value={otherOptionValue}>{otherLabelFor(field)}</SelectItem>
              ) : null}
              {field.allowNa ? <SelectItem value={naValue}>{naLabelFor(field)}</SelectItem> : null}
            </SelectContent>
          </Select>
          {text === otherOptionValue && !isNa ? (
            <OtherInput
              id={id}
              field={field}
              answer={answer}
              disabled={disabled}
              onChange={(otherText) => onChange({ value: otherOptionValue, otherText })}
            />
          ) : null}
        </>
      );
      break;
    }
    case FieldType.TIME:
      control = (
        <TimePicker
          id={id}
          label={field.label}
          value={text || undefined}
          onChange={(value) => onChange({ value })}
          invalid={invalid}
          describedBy={describedBy}
          disabled={disabled}
        />
      );
      break;
    case FieldType.IMAGE:
      control = (
        <ImagePicker
          id={id}
          file={file}
          onChange={onFileChange}
          invalid={invalid}
          describedBy={describedBy}
          disabled={disabled}
          existingImageUrl={existingImagePath ? resourceImageUrl(existingImagePath) : null}
          onRemoveExisting={() => onChange(undefined)}
        />
      );
      break;
    default:
      control = (
        <Input
          id={id}
          type={inputTypes[field.type] ?? "text"}
          inputMode={inputModes[field.type]}
          autoComplete={autoCompletes[field.type] ?? "off"}
          value={isNa ? "" : text}
          placeholder={field.placeholder ?? undefined}
          maxLength={field.validation.maxLength}
          disabled={disabled || isNa}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(event) =>
            onChange(event.target.value ? { value: event.target.value } : undefined)
          }
          className="sm:max-w-xl"
        />
      );
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="leading-snug">
        {field.label}
        <RequiredMark required={field.required} />
      </Label>
      {helper}
      {control}
      {naToggle}
      {errorMessage}
    </div>
  );
}
