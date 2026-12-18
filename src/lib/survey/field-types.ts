import { DisplayRole, FieldType } from "@/generated/prisma/enums";

export const fieldTypeLabels: Record<FieldType, string> = {
  [FieldType.SHORT_TEXT]: "Short text",
  [FieldType.LONG_TEXT]: "Long text",
  [FieldType.NUMBER]: "Number",
  [FieldType.EMAIL]: "Email",
  [FieldType.PHONE]: "Phone",
  [FieldType.URL]: "Website (URL)",
  [FieldType.SELECT]: "Dropdown (single select)",
  [FieldType.RADIO]: "Radio buttons",
  [FieldType.CHECKBOXES]: "Checkboxes (multi-select)",
  [FieldType.TIME]: "Time",
  [FieldType.DAY_OF_WEEK]: "Day of week",
  [FieldType.IMAGE]: "Image upload",
  [FieldType.SECTION_HEADING]: "Section heading",
  [FieldType.TERMS]: "Terms acknowledgement",
};

/** Types whose options the admin edits. Day of week has fixed options. */
export const optionFieldTypes: readonly FieldType[] = [
  FieldType.SELECT,
  FieldType.RADIO,
  FieldType.CHECKBOXES,
];

export const textFieldTypes: readonly FieldType[] = [FieldType.SHORT_TEXT, FieldType.LONG_TEXT];

/** Types that can offer an "Other (please specify)" choice. */
export const otherFieldTypes: readonly FieldType[] = optionFieldTypes;

/** Types that never take a placeholder. */
export const noPlaceholderTypes: readonly FieldType[] = [
  FieldType.SELECT,
  FieldType.RADIO,
  FieldType.CHECKBOXES,
  FieldType.TIME,
  FieldType.DAY_OF_WEEK,
  FieldType.IMAGE,
  FieldType.SECTION_HEADING,
  FieldType.TERMS,
];

export const displayRoleLabels: Record<DisplayRole, string> = {
  [DisplayRole.TITLE]: "Card title",
  [DisplayRole.SUBTITLE]: "Card subtitle",
  [DisplayRole.CATEGORY]: "Category badges",
  [DisplayRole.DESCRIPTION]: "Card description",
  [DisplayRole.STREET]: "Address: street",
  [DisplayRole.CITY]: "Address: city",
  [DisplayRole.STATE]: "Address: state",
  [DisplayRole.ZIP]: "Address: ZIP code",
  [DisplayRole.PHONE]: "Phone number",
  [DisplayRole.WEBSITE]: "Website",
  [DisplayRole.HOURS_START_DAY]: "Hours: first day",
  [DisplayRole.HOURS_END_DAY]: "Hours: last day",
  [DisplayRole.HOURS_START_TIME]: "Hours: opening time",
  [DisplayRole.HOURS_END_TIME]: "Hours: closing time",
  [DisplayRole.TIME_ZONE]: "Hours: time zone",
  [DisplayRole.AGE_RANGE]: "Ages served",
  [DisplayRole.WAIT_TIME]: "Waiting time",
  [DisplayRole.IMAGE]: "Card image",
};

const textLike = [FieldType.SHORT_TEXT, FieldType.LONG_TEXT, FieldType.SELECT, FieldType.RADIO];

/** Which field types can feed each part of the home page card. */
export const displayRoleTypes: Record<DisplayRole, readonly FieldType[]> = {
  [DisplayRole.TITLE]: [FieldType.SHORT_TEXT],
  [DisplayRole.SUBTITLE]: textLike,
  [DisplayRole.CATEGORY]: optionFieldTypes,
  [DisplayRole.DESCRIPTION]: [...textLike, FieldType.CHECKBOXES, FieldType.NUMBER],
  [DisplayRole.STREET]: [FieldType.SHORT_TEXT],
  [DisplayRole.CITY]: [FieldType.SHORT_TEXT, FieldType.SELECT],
  [DisplayRole.STATE]: [FieldType.SHORT_TEXT, FieldType.SELECT, FieldType.RADIO],
  [DisplayRole.ZIP]: [FieldType.SHORT_TEXT],
  [DisplayRole.PHONE]: [FieldType.PHONE, FieldType.SHORT_TEXT],
  [DisplayRole.WEBSITE]: [FieldType.URL],
  [DisplayRole.HOURS_START_DAY]: [FieldType.DAY_OF_WEEK],
  [DisplayRole.HOURS_END_DAY]: [FieldType.DAY_OF_WEEK],
  [DisplayRole.HOURS_START_TIME]: [FieldType.TIME],
  [DisplayRole.HOURS_END_TIME]: [FieldType.TIME],
  [DisplayRole.TIME_ZONE]: [FieldType.SELECT],
  [DisplayRole.AGE_RANGE]: [FieldType.CHECKBOXES, FieldType.SELECT, FieldType.RADIO],
  [DisplayRole.WAIT_TIME]: [FieldType.SELECT, FieldType.RADIO, FieldType.SHORT_TEXT],
  [DisplayRole.IMAGE]: [FieldType.IMAGE],
};

/** Description is the only role several fields can share; their answers are joined. */
export const repeatableDisplayRoles: readonly DisplayRole[] = [DisplayRole.DESCRIPTION];

export const rolesForType = (type: FieldType) =>
  (Object.keys(displayRoleTypes) as DisplayRole[]).filter((role) =>
    displayRoleTypes[role].includes(type),
  );
