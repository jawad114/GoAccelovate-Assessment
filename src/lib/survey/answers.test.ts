import { describe, expect, it } from "vitest";
import { FieldType } from "@/generated/prisma/enums";
import {
  agreedValue,
  cleanAnswers,
  countWords,
  validateAnswer,
  validateAnswers,
} from "@/lib/survey/answers";
import { defaultSurvey } from "@/lib/survey/default-survey";
import { otherOptionValue, type FieldDefinition } from "@/lib/survey/definition";

const baseField: FieldDefinition = {
  key: "field",
  type: FieldType.SHORT_TEXT,
  label: "Field",
  helperText: null,
  placeholder: null,
  required: false,
  allowOther: false,
  otherLabel: null,
  allowNa: false,
  naLabel: null,
  validation: {},
  displayRole: null,
  options: [],
};

const makeField = (overrides: Partial<FieldDefinition>): FieldDefinition => ({
  ...baseField,
  ...overrides,
});

const fieldByKey = (key: string) => {
  const field = defaultSurvey.fields.find((item) => item.key === key);
  if (!field) throw new Error(`Missing field ${key}`);
  return field;
};

describe("validateAnswer", () => {
  it("requires required fields and accepts empty optional ones", () => {
    expect(validateAnswer(makeField({ required: true }), undefined)).toBe(
      "This field is required.",
    );
    expect(validateAnswer(makeField({ required: true }), { value: "  " })).toBe(
      "This field is required.",
    );
    expect(validateAnswer(makeField({}), undefined)).toBeNull();
  });

  it("only accepts N/A when the field allows it", () => {
    expect(validateAnswer(makeField({ required: true, allowNa: true }), { na: true })).toBeNull();
    expect(validateAnswer(makeField({ required: true }), { na: true })).toMatch(/N\/A/);
  });

  it("validates ZIP and phone formats", () => {
    const zip = fieldByKey("zipCode");
    expect(validateAnswer(zip, { value: "43215" })).toBeNull();
    expect(validateAnswer(zip, { value: "43215-1234" })).toBeNull();
    expect(validateAnswer(zip, { value: "4321" })).not.toBeNull();

    const phone = fieldByKey("mainPhone");
    expect(validateAnswer(phone, { value: "(555) 555-0100" })).toBeNull();
    expect(validateAnswer(phone, { value: "+1 555 555 0100" })).toBeNull();
    expect(validateAnswer(phone, { value: "555-0100" })).not.toBeNull();
    expect(validateAnswer(phone, { value: "call us" })).not.toBeNull();
  });

  it("enforces the word limit on long text", () => {
    const field = fieldByKey("additionalInfo");
    expect(validateAnswer(field, { value: "word ".repeat(250) })).toBeNull();
    expect(validateAnswer(field, { value: "word ".repeat(251) })).toMatch(/250 words/);
  });

  it("accepts website addresses with or without a scheme", () => {
    const website = fieldByKey("website");
    expect(validateAnswer(website, { value: "example.org" })).toBeNull();
    expect(validateAnswer(website, { value: "https://example.org/about" })).toBeNull();
    expect(validateAnswer(website, { value: "not a url" })).not.toBeNull();
    expect(validateAnswer(website, { na: true })).toBeNull();
  });

  it("checks options and requires text for Other", () => {
    const gender = fieldByKey("providerGender");
    expect(validateAnswer(gender, { value: "female" })).toBeNull();
    expect(validateAnswer(gender, { value: "robot" })).toMatch(/listed options/);
    expect(validateAnswer(gender, { value: otherOptionValue })).toMatch(/specify/);
    expect(validateAnswer(gender, { value: otherOptionValue, otherText: "Non-binary" })).toBeNull();

    const categories = fieldByKey("categories");
    expect(validateAnswer(categories, { value: ["primary-care", "urgent-care"] })).toBeNull();
    expect(validateAnswer(categories, { value: ["primary-care", "primary-care"] })).not.toBeNull();
    expect(validateAnswer(categories, { value: [] })).toBe("This field is required.");
  });

  it("requires the terms to be accepted", () => {
    const terms = fieldByKey("termsAcknowledgement");
    expect(validateAnswer(terms, undefined)).toMatch(/agree/);
    expect(validateAnswer(terms, { value: agreedValue })).toBeNull();
  });

  it("validates times and days of the week", () => {
    expect(validateAnswer(fieldByKey("hoursStartTime"), { value: "08:30" })).toBeNull();
    expect(validateAnswer(fieldByKey("hoursStartTime"), { value: "8:30 AM" })).not.toBeNull();
    expect(validateAnswer(fieldByKey("hoursStartDay"), { value: "Monday" })).toBeNull();
    expect(validateAnswer(fieldByKey("hoursStartDay"), { value: "Funday" })).not.toBeNull();
  });
});

describe("validateAnswers and cleanAnswers", () => {
  it("reports every missing required answer", () => {
    const errors = validateAnswers(defaultSurvey.fields, {});
    expect(Object.keys(errors)).toContain("practiceName");
    expect(Object.keys(errors)).toContain("termsAcknowledgement");
    expect(Object.keys(errors)).not.toContain("specialties");
  });

  it("drops unknown keys, trims text and normalises URLs", () => {
    const cleaned = cleanAnswers(defaultSurvey.fields, {
      practiceName: { value: "  Clinic  " },
      website: { value: "example.org" },
      unknown: { value: "ignored" },
      providerGender: { value: "female", otherText: "left over" },
    });
    expect(cleaned).toEqual({
      practiceName: { value: "Clinic" },
      website: { value: "https://example.org" },
      providerGender: { value: "female" },
    });
  });
});

describe("countWords", () => {
  it("counts words separated by any whitespace", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("  one two\nthree\tfour ")).toBe(4);
  });
});
