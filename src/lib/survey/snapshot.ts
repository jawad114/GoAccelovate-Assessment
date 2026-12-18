import type { FieldOption, Survey, SurveyField } from "@/generated/prisma/client";
import {
  fieldValidationSchema,
  type FieldDefinition,
  type SurveyDefinition,
} from "@/lib/survey/definition";

export type SurveyWithFields = Survey & {
  fields: (SurveyField & { options: FieldOption[] })[];
};

const toFieldDefinition = (field: SurveyField & { options: FieldOption[] }): FieldDefinition => {
  const validation = fieldValidationSchema.safeParse(field.validation ?? {});
  return {
    key: field.key,
    type: field.type,
    label: field.label,
    helperText: field.helperText,
    placeholder: field.placeholder,
    required: field.required,
    allowOther: field.allowOther,
    otherLabel: field.otherLabel,
    allowNa: field.allowNa,
    naLabel: field.naLabel,
    validation: validation.success ? validation.data : {},
    displayRole: field.displayRole,
    options: [...field.options]
      .sort((a, b) => a.position - b.position)
      .map(({ label, value }) => ({ label, value })),
  };
};

/** Freezes the editable survey into the definition stored on a SurveyVersion. */
export const snapshotDefinition = (survey: SurveyWithFields): SurveyDefinition => ({
  title: survey.title,
  introText: survey.introText,
  deadlineText: survey.deadlineText,
  contactName: survey.contactName,
  contactEmail: survey.contactEmail,
  closingMessage: survey.closingMessage,
  termsText: survey.termsText,
  fields: [...survey.fields].sort((a, b) => a.position - b.position).map(toFieldDefinition),
});

/** Prisma create input for one field row (and its options) from a definition. */
export const fieldCreateInput = (field: FieldDefinition, position: number) => ({
  key: field.key,
  type: field.type,
  label: field.label,
  helperText: field.helperText,
  placeholder: field.placeholder,
  required: field.required,
  position,
  allowOther: field.allowOther,
  otherLabel: field.otherLabel,
  allowNa: field.allowNa,
  naLabel: field.naLabel,
  validation: field.validation,
  displayRole: field.displayRole,
  options: {
    create: field.options.map((option, index) => ({ ...option, position: index })),
  },
});
