import { FieldType } from "@/generated/prisma/enums";
import type { Answers } from "@/lib/survey/answers";
import type { SurveyDefinition } from "@/lib/survey/definition";
import { formatAnswer, type FormattedAnswer } from "@/lib/survey/format-answer";

export type DetailItem = { key: string; label: string; answer: FormattedAnswer };
export type DetailSection = { title: string; items: DetailItem[] };

/** Field types left out of the Read more view: the image is shown at the top instead, and
 * every published resource has agreed to the terms. */
const hiddenTypes: readonly FieldType[] = [FieldType.IMAGE, FieldType.TERMS];

/**
 * Groups every answer under the section headings of the survey version it was submitted
 * with. Rendering from the stored definition means fields added later show up without a
 * code change, and older resources keep the questions they actually answered.
 */
export const buildDetailSections = (
  definition: SurveyDefinition,
  answers: Answers,
): DetailSection[] => {
  const sections: DetailSection[] = [];
  let current: DetailSection = { title: definition.title, items: [] };

  for (const field of definition.fields) {
    if (field.type === FieldType.SECTION_HEADING) {
      if (current.items.length > 0) sections.push(current);
      current = { title: field.label, items: [] };
      continue;
    }
    if (hiddenTypes.includes(field.type)) continue;
    current.items.push({
      key: field.key,
      label: field.label,
      answer: formatAnswer(field, answers[field.key]),
    });
  }
  if (current.items.length > 0) sections.push(current);
  return sections;
};
