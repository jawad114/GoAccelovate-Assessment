import { z } from "zod";
import { FieldType } from "@/generated/prisma/enums";
import {
  daysOfWeek,
  isAnswerField,
  otherOptionValue,
  type FieldDefinition,
} from "@/lib/survey/definition";

export const answerSchema = z.object({
  value: z.union([z.string(), z.array(z.string())]).optional(),
  otherText: z.string().optional(),
  na: z.boolean().optional(),
});

export const answersSchema = z.record(z.string(), answerSchema);

export type Answer = z.infer<typeof answerSchema>;
export type Answers = z.infer<typeof answersSchema>;

/** Value stored for a ticked terms acknowledgement. */
export const agreedValue = "agreed";

const zipPattern = /^\d{5}(-\d{4})?$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const phoneCharacters = /^[\d\s()+.-]+$/;
const maxOtherTextLength = 200;

export const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

const isValidPhone = (value: string) => {
  if (!phoneCharacters.test(value)) return false;
  const digits = value.replace(/\D/g, "");
  return digits.length === 10 || (digits.length === 11 && digits.startsWith("1"));
};

const isValidEmail = (value: string) => z.email().safeParse(value).success;

const isValidUrl = (value: string) => {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.includes(".");
  } catch {
    return false;
  }
};

/** Adds https:// when a submitter types a bare domain such as "example.org". */
export const normaliseUrl = (value: string) =>
  /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`;

const allowedValues = (field: FieldDefinition) =>
  field.type === FieldType.DAY_OF_WEEK
    ? new Set<string>(daysOfWeek)
    : new Set(field.options.map((option) => option.value));

const isEmpty = (answer: Answer | undefined) => {
  const value = answer?.value;
  if (value === undefined) return true;
  return Array.isArray(value) ? value.length === 0 : value.trim() === "";
};

/** Returns an error message for one answer, or null when it is valid. */
export const validateAnswer = (
  field: FieldDefinition,
  answer: Answer | undefined,
): string | null => {
  if (!isAnswerField(field)) return null;

  if (answer?.na) {
    return field.allowNa ? null : "N/A is not allowed for this question.";
  }

  if (isEmpty(answer)) {
    if (field.type === FieldType.TERMS && field.required) {
      return "You must agree to the terms and conditions to submit.";
    }
    return field.required ? "This field is required." : null;
  }

  const value = answer?.value;
  const rules = field.validation;

  if (Array.isArray(value)) {
    if (field.type !== FieldType.CHECKBOXES) return "Choose a single option.";
    const allowed = allowedValues(field);
    if (new Set(value).size !== value.length) return "Each option can only be chosen once.";
    for (const item of value) {
      if (item === otherOptionValue && field.allowOther) continue;
      if (!allowed.has(item)) return "Choose from the listed options.";
    }
    if (value.includes(otherOptionValue)) return validateOtherText(answer?.otherText);
    return null;
  }

  const text = (value ?? "").trim();

  switch (field.type) {
    case FieldType.SHORT_TEXT:
    case FieldType.LONG_TEXT: {
      if (rules.minLength !== undefined && text.length < rules.minLength) {
        return `Enter at least ${rules.minLength} characters.`;
      }
      if (rules.maxLength !== undefined && text.length > rules.maxLength) {
        return `Keep this under ${rules.maxLength} characters.`;
      }
      if (rules.maxWords !== undefined && countWords(text) > rules.maxWords) {
        return `Keep this to ${rules.maxWords} words or fewer.`;
      }
      if (rules.format === "zip" && !zipPattern.test(text)) {
        return "Enter a 5-digit ZIP code, or ZIP+4 such as 12345-6789.";
      }
      if (rules.format === "phone" && !isValidPhone(text)) {
        return "Enter a 10-digit phone number, such as (555) 555-0100.";
      }
      return null;
    }
    case FieldType.NUMBER: {
      const number = Number(text);
      if (!Number.isFinite(number)) return "Enter a number.";
      if (rules.min !== undefined && number < rules.min) return `Enter ${rules.min} or more.`;
      if (rules.max !== undefined && number > rules.max) return `Enter ${rules.max} or less.`;
      return null;
    }
    case FieldType.EMAIL:
      return isValidEmail(text) ? null : "Enter a valid email address.";
    case FieldType.PHONE:
      return isValidPhone(text) ? null : "Enter a 10-digit phone number, such as (555) 555-0100.";
    case FieldType.URL:
      return isValidUrl(normaliseUrl(text)) ? null : "Enter a valid website address.";
    case FieldType.TIME:
      return timePattern.test(text) ? null : "Choose a time.";
    case FieldType.TERMS:
      return text === agreedValue ? null : "You must agree to the terms and conditions to submit.";
    case FieldType.IMAGE:
      return null;
    case FieldType.CHECKBOXES:
      return "Choose one or more options.";
    case FieldType.SELECT:
    case FieldType.RADIO:
    case FieldType.DAY_OF_WEEK: {
      if (text === otherOptionValue && field.allowOther)
        return validateOtherText(answer?.otherText);
      return allowedValues(field).has(text) ? null : "Choose from the listed options.";
    }
    default:
      return null;
  }
};

const validateOtherText = (otherText: string | undefined) => {
  const text = (otherText ?? "").trim();
  if (!text) return "Please specify your other answer.";
  if (text.length > maxOtherTextLength) {
    return `Keep this under ${maxOtherTextLength} characters.`;
  }
  return null;
};

/** Validates every answer and returns the errors keyed by field key. */
export const validateAnswers = (fields: FieldDefinition[], answers: Answers) => {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const error = validateAnswer(field, answers[field.key]);
    if (error) errors[field.key] = error;
  }
  return errors;
};

/**
 * Keeps only answers to known fields, trims text, normalises URLs and drops
 * "other" text that was not chosen. Run it after validateAnswers succeeds.
 */
export const cleanAnswers = (fields: FieldDefinition[], answers: Answers): Answers => {
  const cleaned: Answers = {};
  for (const field of fields) {
    if (!isAnswerField(field)) continue;
    const answer = answers[field.key];
    if (!answer) continue;
    if (answer.na && field.allowNa) {
      cleaned[field.key] = { na: true };
      continue;
    }
    const { value } = answer;
    if (Array.isArray(value)) {
      if (value.length === 0) continue;
      cleaned[field.key] = value.includes(otherOptionValue)
        ? { value, otherText: answer.otherText?.trim() }
        : { value };
      continue;
    }
    const text = value?.trim();
    if (!text) continue;
    if (text === otherOptionValue) {
      cleaned[field.key] = { value: text, otherText: answer.otherText?.trim() };
      continue;
    }
    cleaned[field.key] = { value: field.type === FieldType.URL ? normaliseUrl(text) : text };
  }
  return cleaned;
};
