import { DisplayRole, FieldType } from "@/generated/prisma/enums";
import type { Answers } from "@/lib/survey/answers";
import {
  otherOptionValue,
  type FieldDefinition,
  type SurveyDefinition,
} from "@/lib/survey/definition";
import { answerText, formatAnswer } from "@/lib/survey/format-answer";

/** The card columns stored on a Resource, derived from answers via display roles. */
export type ResourceFields = {
  name: string;
  subtitle: string | null;
  description: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  address: string;
  phone: string | null;
  website: string | null;
  hoursStartDay: string | null;
  hoursEndDay: string | null;
  hoursStartTime: string | null;
  hoursEndTime: string | null;
  timeZone: string | null;
  ageRanges: string[];
  waitTime: string | null;
  imagePath: string | null;
  categoryNames: string[];
  searchText: string;
};

const fieldsWithRole = (definition: SurveyDefinition, role: DisplayRole) =>
  definition.fields.filter((field) => field.displayRole === role);

const firstWithRole = (definition: SurveyDefinition, role: DisplayRole) =>
  fieldsWithRole(definition, role)[0];

/** Raw stored value (for example an IANA zone or a time) rather than its label. */
const rawValue = (field: FieldDefinition | undefined, answers: Answers) => {
  if (!field) return null;
  const answer = answers[field.key];
  if (!answer || answer.na || typeof answer.value !== "string") return null;
  return answer.value.trim() || null;
};

const textFor = (field: FieldDefinition | undefined, answers: Answers) =>
  field ? answerText(field, answers[field.key]) : null;

/** Labels of the chosen options, without "Other" entries. Used for categories. */
const chosenOptionLabels = (field: FieldDefinition | undefined, answers: Answers) => {
  if (!field) return [];
  const answer = answers[field.key];
  if (!answer || answer.na || answer.value === undefined) return [];
  const values = Array.isArray(answer.value) ? answer.value : [answer.value];
  return values
    .filter((value) => value !== otherOptionValue)
    .map((value) => field.options.find((option) => option.value === value)?.label ?? value);
};

const listFor = (field: FieldDefinition | undefined, answers: Answers) => {
  if (!field) return [];
  const formatted = formatAnswer(field, answers[field.key]);
  return formatted.kind === "values" ? formatted.values : [];
};

export const formatAddress = (parts: {
  street: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
}) => {
  const region = [parts.state, parts.zip].filter(Boolean).join(" ");
  return [parts.street, parts.city, region].filter(Boolean).join(", ");
};

export const buildSearchText = (parts: {
  name: string;
  subtitle: string | null;
  categoryNames: string[];
  address: string;
}) =>
  [parts.name, parts.subtitle, ...parts.categoryNames, parts.address]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

/**
 * Reads the card columns out of a response using the survey's display roles.
 * Fields with no role are not copied: they still show in the Read more view, which is
 * rendered straight from the definition and answers.
 */
export const extractResourceFields = (
  definition: SurveyDefinition,
  answers: Answers,
): ResourceFields => {
  const title = textFor(firstWithRole(definition, DisplayRole.TITLE), answers);
  const subtitle = textFor(firstWithRole(definition, DisplayRole.SUBTITLE), answers);
  const street = textFor(firstWithRole(definition, DisplayRole.STREET), answers);
  const city = textFor(firstWithRole(definition, DisplayRole.CITY), answers);
  const state = textFor(firstWithRole(definition, DisplayRole.STATE), answers);
  const zip = textFor(firstWithRole(definition, DisplayRole.ZIP), answers);
  const address = formatAddress({ street, city, state, zip });
  const categoryField = firstWithRole(definition, DisplayRole.CATEGORY);
  const categoryNames = chosenOptionLabels(categoryField, answers);
  const name = title ?? subtitle ?? "Untitled resource";

  const description =
    fieldsWithRole(definition, DisplayRole.DESCRIPTION)
      .map((field) => textFor(field, answers))
      .filter((text): text is string => Boolean(text))
      .join(" · ") || null;

  const imageField = firstWithRole(definition, DisplayRole.IMAGE);
  const imagePath = imageField?.type === FieldType.IMAGE ? rawValue(imageField, answers) : null;

  return {
    name,
    subtitle: title ? subtitle : null,
    description,
    street,
    city,
    state,
    zip,
    address,
    phone: textFor(firstWithRole(definition, DisplayRole.PHONE), answers),
    website: rawValue(firstWithRole(definition, DisplayRole.WEBSITE), answers),
    hoursStartDay: rawValue(firstWithRole(definition, DisplayRole.HOURS_START_DAY), answers),
    hoursEndDay: rawValue(firstWithRole(definition, DisplayRole.HOURS_END_DAY), answers),
    hoursStartTime: rawValue(firstWithRole(definition, DisplayRole.HOURS_START_TIME), answers),
    hoursEndTime: rawValue(firstWithRole(definition, DisplayRole.HOURS_END_TIME), answers),
    timeZone: rawValue(firstWithRole(definition, DisplayRole.TIME_ZONE), answers),
    ageRanges: listFor(firstWithRole(definition, DisplayRole.AGE_RANGE), answers),
    waitTime: textFor(firstWithRole(definition, DisplayRole.WAIT_TIME), answers),
    imagePath,
    categoryNames,
    searchText: buildSearchText({ name, subtitle, categoryNames, address }),
  };
};
