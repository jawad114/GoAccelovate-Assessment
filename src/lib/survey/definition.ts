import { z } from "zod";
import { DisplayRole, FieldType } from "@/generated/prisma/enums";

/** Stored in place of an option value when the submitter picks "Other (please specify)". */
export const otherOptionValue = "__other__";

export const fieldValidationSchema = z
  .object({
    minLength: z.number().int().min(0).optional(),
    maxLength: z.number().int().positive().optional(),
    maxWords: z.number().int().positive().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    format: z.enum(["zip", "phone"]).optional(),
  })
  .strict();

export const fieldOptionDefinitionSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

export const fieldDefinitionSchema = z.object({
  key: z.string().min(1),
  type: z.enum(FieldType),
  label: z.string().min(1),
  helperText: z.string().nullable(),
  placeholder: z.string().nullable(),
  required: z.boolean(),
  allowOther: z.boolean(),
  otherLabel: z.string().nullable(),
  allowNa: z.boolean(),
  naLabel: z.string().nullable(),
  validation: fieldValidationSchema,
  displayRole: z.enum(DisplayRole).nullable(),
  options: z.array(fieldOptionDefinitionSchema),
});

/** The frozen shape of a survey stored in SurveyVersion.definition. */
export const surveyDefinitionSchema = z.object({
  title: z.string().min(1),
  introText: z.string(),
  deadlineText: z.string().nullable(),
  contactName: z.string().nullable(),
  contactEmail: z.string().nullable(),
  closingMessage: z.string(),
  termsText: z.string(),
  fields: z.array(fieldDefinitionSchema),
});

export type FieldValidation = z.infer<typeof fieldValidationSchema>;
export type FieldOptionDefinition = z.infer<typeof fieldOptionDefinitionSchema>;
export type FieldDefinition = z.infer<typeof fieldDefinitionSchema>;
export type SurveyDefinition = z.infer<typeof surveyDefinitionSchema>;

/** Parses a definition read from the database. Throws if the stored JSON is malformed. */
export const parseSurveyDefinition = (value: unknown): SurveyDefinition =>
  surveyDefinitionSchema.parse(value);

/** Field types that collect an answer (section headings only display text). */
export const isAnswerField = (field: Pick<FieldDefinition, "type">) =>
  field.type !== FieldType.SECTION_HEADING;

/** Field types whose answer comes from the options list. */
export const optionFieldTypes: readonly FieldType[] = [
  FieldType.SELECT,
  FieldType.RADIO,
  FieldType.CHECKBOXES,
];

export const hasOptions = (type: FieldType) => optionFieldTypes.includes(type);

export const daysOfWeek = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;
