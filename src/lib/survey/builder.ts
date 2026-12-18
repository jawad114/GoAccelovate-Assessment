import { z } from "zod";
import { DisplayRole, FieldType } from "@/generated/prisma/enums";
import {
  fieldValidationSchema,
  isAnswerField,
  type FieldDefinition,
  type SurveyDefinition,
} from "@/lib/survey/definition";
import {
  displayRoleLabels,
  displayRoleTypes,
  fieldTypeLabels,
  optionFieldTypes,
  otherFieldTypes,
  repeatableDisplayRoles,
} from "@/lib/survey/field-types";
import { slugify } from "@/lib/slugify";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => value || null);

/** An option in the builder. New options have no value until the draft is saved. */
const optionDraftSchema = z.object({
  label: z.string().trim().min(1, "Every option needs a label.").max(200),
  value: z.string().max(120),
});

const fieldDraftSchema = z.object({
  key: z
    .string()
    .regex(/^[a-z][a-zA-Z0-9]{0,59}$/, "Field keys use camelCase letters and numbers."),
  type: z.enum(FieldType),
  label: z.string().trim().min(1, "Every field needs a label.").max(300),
  helperText: optionalText(1000),
  placeholder: optionalText(200),
  required: z.boolean(),
  allowOther: z.boolean(),
  otherLabel: optionalText(100),
  allowNa: z.boolean(),
  naLabel: optionalText(100),
  validation: fieldValidationSchema,
  displayRole: z.enum(DisplayRole).nullable(),
  options: z.array(optionDraftSchema).max(200),
});

export const surveyDraftSchema = z.object({
  title: z.string().trim().min(1, "The survey needs a title.").max(200),
  introText: z.string().trim().max(5000),
  deadlineText: optionalText(300),
  contactName: optionalText(200),
  contactEmail: z
    .string()
    .trim()
    .max(254)
    .nullable()
    .transform((value) => value || null)
    .pipe(z.email("Enter a valid contact email.").nullable()),
  closingMessage: z.string().trim().min(1, "Add a closing message.").max(2000),
  termsText: z.string().trim().max(20000),
  fields: z.array(fieldDraftSchema).max(150),
});

export type SurveyDraft = z.input<typeof surveyDraftSchema>;
export type FieldDraft = SurveyDraft["fields"][number];

export type DraftIssue = { fieldKey?: string; message: string };

/**
 * Checks the rules that span fields: unique keys and option values, options where a type
 * needs them, and the card mapping. Used by the builder before saving and again on the
 * server, so both agree on what can be saved.
 */
export const findDraftIssues = (draft: SurveyDraft, forPublishing = false): DraftIssue[] => {
  const issues: DraftIssue[] = [];
  const parsed = surveyDraftSchema.safeParse(draft);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const [first, index] = issue.path;
      const fieldKey =
        first === "fields" && typeof index === "number" ? draft.fields[index]?.key : undefined;
      issues.push({ fieldKey, message: issue.message });
    }
  }

  const keys = new Set<string>();
  const roleOwners = new Map<DisplayRole, string>();
  for (const field of draft.fields) {
    const name = field.label.trim() || fieldTypeLabels[field.type];
    if (keys.has(field.key))
      issues.push({ fieldKey: field.key, message: `Duplicate key "${field.key}".` });
    keys.add(field.key);

    if (optionFieldTypes.includes(field.type) && field.options.length === 0) {
      issues.push({ fieldKey: field.key, message: `"${name}" needs at least one option.` });
    }
    const labels = field.options.map((option) => option.label.trim().toLowerCase());
    if (new Set(labels).size !== labels.length) {
      issues.push({
        fieldKey: field.key,
        message: `"${name}" has two options with the same label.`,
      });
    }
    if (field.allowOther && !otherFieldTypes.includes(field.type)) {
      issues.push({ fieldKey: field.key, message: `"${name}" cannot offer an Other option.` });
    }
    const { min, max, minLength, maxLength } = field.validation;
    if (min !== undefined && max !== undefined && min > max) {
      issues.push({ fieldKey: field.key, message: `"${name}": the minimum is above the maximum.` });
    }
    if (minLength !== undefined && maxLength !== undefined && minLength > maxLength) {
      issues.push({
        fieldKey: field.key,
        message: `"${name}": the minimum length is above the maximum.`,
      });
    }

    const role = field.displayRole;
    if (!role) continue;
    if (!displayRoleTypes[role].includes(field.type)) {
      issues.push({
        fieldKey: field.key,
        message: `"${name}" is a ${fieldTypeLabels[field.type].toLowerCase()} field, so it cannot be the ${displayRoleLabels[role].toLowerCase()}.`,
      });
    }
    const owner = roleOwners.get(role);
    if (owner && !repeatableDisplayRoles.includes(role)) {
      issues.push({
        fieldKey: field.key,
        message: `"${name}" and "${owner}" are both mapped to ${displayRoleLabels[role].toLowerCase()}.`,
      });
    }
    roleOwners.set(role, name);
  }

  if (forPublishing) {
    if (!draft.fields.some(isAnswerField)) {
      issues.push({ message: "Add at least one question before publishing." });
    }
    if (!roleOwners.has(DisplayRole.TITLE)) {
      issues.push({ message: "Map one short text field to the card title before publishing." });
    }
  }
  return issues;
};

/** A camelCase key from a label, unique within the survey. Keys never change once saved. */
export const newFieldKey = (label: string, taken: Iterable<string>) => {
  const used = new Set(taken);
  const words = slugify(label).split("-").filter(Boolean).slice(0, 5);
  const camel = words
    .map((word, index) => (index === 0 ? word : word[0]!.toUpperCase() + word.slice(1)))
    .join("")
    .replace(/^[^a-z]+/, "");
  const base = (camel || "field").slice(0, 50);
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base}${suffix}`)) suffix += 1;
  return `${base}${suffix}`;
};

/** Gives new options a stable value from their label; saved values are never changed. */
export const assignOptionValues = (options: { label: string; value: string }[]) => {
  const used = new Set(options.map((option) => option.value).filter(Boolean));
  return options.map((option) => {
    if (option.value) return { label: option.label.trim(), value: option.value };
    const base = slugify(option.label) || "option";
    let value = base;
    let suffix = 2;
    while (used.has(value)) value = `${base}-${suffix++}`;
    used.add(value);
    return { label: option.label.trim(), value };
  });
};

const defaultLabels: Partial<Record<FieldType, string>> = {
  [FieldType.SECTION_HEADING]: "New section",
  [FieldType.TERMS]: "I acknowledge and agree to the terms and conditions above.",
};

export const blankField = (type: FieldType, taken: Iterable<string>): FieldDraft => {
  const label = defaultLabels[type] ?? `New ${fieldTypeLabels[type].toLowerCase()} question`;
  return {
    key: newFieldKey(label, taken),
    type,
    label,
    helperText: null,
    placeholder: null,
    required: type === FieldType.TERMS,
    allowOther: false,
    otherLabel: null,
    allowNa: false,
    naLabel: null,
    validation: type === FieldType.LONG_TEXT ? { maxWords: 250 } : {},
    displayRole: null,
    options: optionFieldTypes.includes(type)
      ? [
          { label: "Option 1", value: "" },
          { label: "Option 2", value: "" },
        ]
      : [],
  };
};

/** The draft as a definition the form can render, for the live preview. */
export const draftToDefinition = (draft: SurveyDraft): SurveyDefinition => ({
  title: draft.title || "Untitled survey",
  introText: draft.introText,
  deadlineText: draft.deadlineText || null,
  contactName: draft.contactName || null,
  contactEmail: draft.contactEmail || null,
  closingMessage: draft.closingMessage,
  termsText: draft.termsText,
  fields: draft.fields.map((field): FieldDefinition => ({
    ...field,
    label: field.label || fieldTypeLabels[field.type],
    options: assignOptionValues(field.options.filter((option) => option.label.trim())),
  })),
});
