import { describe, expect, it } from "vitest";
import { DisplayRole, FieldType } from "@/generated/prisma/enums";
import {
  assignOptionValues,
  blankField,
  draftToDefinition,
  findDraftIssues,
  newFieldKey,
  type SurveyDraft,
} from "@/lib/survey/builder";
import { defaultSurvey } from "@/lib/survey/default-survey";

const baseDraft = (): SurveyDraft => ({
  title: "Test survey",
  introText: "",
  deadlineText: null,
  contactName: null,
  contactEmail: null,
  closingMessage: "Thanks",
  termsText: "",
  fields: [
    {
      ...blankField(FieldType.SHORT_TEXT, []),
      key: "name",
      label: "Name",
      displayRole: DisplayRole.TITLE,
    },
  ],
});

describe("newFieldKey", () => {
  it("makes a camelCase key from the label", () => {
    expect(newFieldKey("Main Phone Number", [])).toBe("mainPhoneNumber");
  });

  it("adds a number when the key is taken", () => {
    expect(newFieldKey("City", ["city", "city2"])).toBe("city3");
  });

  it("falls back to a generic key for labels without letters", () => {
    expect(newFieldKey("123 ???", [])).toBe("field");
  });
});

describe("assignOptionValues", () => {
  it("keeps saved values and gives new options unique ones", () => {
    expect(
      assignOptionValues([
        { label: "Yes", value: "yes" },
        { label: "Yes ", value: "" },
        { label: "Maybe", value: "" },
      ]),
    ).toEqual([
      { label: "Yes", value: "yes" },
      { label: "Yes", value: "yes-2" },
      { label: "Maybe", value: "maybe" },
    ]);
  });
});

describe("findDraftIssues", () => {
  it("accepts the default survey", () => {
    expect(findDraftIssues(defaultSurvey, true)).toEqual([]);
  });

  it("requires a card title before publishing", () => {
    const draft = baseDraft();
    draft.fields[0]!.displayRole = null;
    expect(findDraftIssues(draft)).toEqual([]);
    expect(findDraftIssues(draft, true).map((issue) => issue.message)).toContain(
      "Map one short text field to the card title before publishing.",
    );
  });

  it("rejects a role on a field type that cannot fill it", () => {
    const draft = baseDraft();
    draft.fields.push({
      ...blankField(FieldType.NUMBER, ["name"]),
      displayRole: DisplayRole.IMAGE,
    });
    expect(findDraftIssues(draft)).toHaveLength(1);
  });

  it("rejects two fields mapped to the same card slot", () => {
    const draft = baseDraft();
    draft.fields.push({
      ...blankField(FieldType.SHORT_TEXT, ["name"]),
      displayRole: DisplayRole.TITLE,
    });
    expect(findDraftIssues(draft)[0]?.message).toMatch(/both mapped to card title/);
  });

  it("allows several description fields", () => {
    const draft = baseDraft();
    draft.fields.push(
      {
        ...blankField(FieldType.SHORT_TEXT, ["name"]),
        key: "a",
        displayRole: DisplayRole.DESCRIPTION,
      },
      {
        ...blankField(FieldType.SHORT_TEXT, ["name", "a"]),
        key: "b",
        displayRole: DisplayRole.DESCRIPTION,
      },
    );
    expect(findDraftIssues(draft)).toEqual([]);
  });

  it("requires options on choice fields and labels on every field", () => {
    const draft = baseDraft();
    draft.fields.push({ ...blankField(FieldType.RADIO, ["name"]), options: [], label: " " });
    const messages = findDraftIssues(draft).map((issue) => issue.message);
    expect(messages).toContain("Every field needs a label.");
    expect(messages.some((message) => message.includes("needs at least one option"))).toBe(true);
  });
});

describe("draftToDefinition", () => {
  it("gives preview options values and drops blank ones", () => {
    const draft = baseDraft();
    draft.fields.push({
      ...blankField(FieldType.SELECT, ["name"]),
      options: [
        { label: "First", value: "" },
        { label: "  ", value: "" },
      ],
    });
    expect(draftToDefinition(draft).fields[1]?.options).toEqual([
      { label: "First", value: "first" },
    ]);
  });
});
