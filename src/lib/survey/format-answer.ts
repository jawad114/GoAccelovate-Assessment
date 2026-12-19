import { FieldType } from "@/generated/prisma/enums";
import type { Answer } from "@/lib/survey/answers";
import { otherOptionValue, type FieldDefinition } from "@/lib/survey/definition";
import { formatTime } from "@/lib/survey/office-hours";

export type FormattedAnswer =
  | { kind: "empty" }
  | { kind: "na"; label: string }
  | { kind: "values"; values: string[] }
  | { kind: "image"; path: string };

const optionLabel = (field: FieldDefinition, value: string, otherText: string | undefined) => {
  if (value === otherOptionValue) {
    const label = field.otherLabel?.replace(/\s*\(please specify\)\s*/i, "") || "Other";
    return otherText ? `${label}: ${otherText}` : label;
  }
  return field.options.find((option) => option.value === value)?.label ?? value;
};

/**
 * Turns a stored answer into display values. Every view (cards, Read more, admin detail)
 * uses this so empty and N/A answers look the same everywhere.
 */
export const formatAnswer = (
  field: FieldDefinition,
  answer: Answer | undefined,
): FormattedAnswer => {
  if (!answer) return { kind: "empty" };
  if (answer.na) return { kind: "na", label: field.naLabel || "N/A" };

  const { value } = answer;
  if (value === undefined) return { kind: "empty" };

  if (Array.isArray(value)) {
    if (value.length === 0) return { kind: "empty" };
    return {
      kind: "values",
      values: value.map((item) => optionLabel(field, item, answer.otherText)),
    };
  }

  const text = value.trim();
  if (!text) return { kind: "empty" };

  switch (field.type) {
    case FieldType.IMAGE:
      return { kind: "image", path: text };
    case FieldType.TIME:
      return { kind: "values", values: [formatTime(text)] };
    case FieldType.TERMS:
      return { kind: "values", values: ["Agreed"] };
    case FieldType.SELECT:
    case FieldType.RADIO:
      return { kind: "values", values: [optionLabel(field, text, answer.otherText)] };
    default:
      return { kind: "values", values: [text] };
  }
};

/** Plain-text version of an answer, or null when it is empty or N/A. */
export const answerText = (field: FieldDefinition, answer: Answer | undefined) => {
  const formatted = formatAnswer(field, answer);
  return formatted.kind === "values" ? formatted.values.join(", ") : null;
};
