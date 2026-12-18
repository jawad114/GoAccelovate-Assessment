import { describe, expect, it } from "vitest";
import { agreedValue } from "@/lib/survey/answers";
import { defaultSurvey } from "@/lib/survey/default-survey";
import { otherOptionValue } from "@/lib/survey/definition";
import { extractResourceFields } from "@/lib/survey/resource-fields";

const answers = {
  practiceName: { value: "Riverbend Family Clinic" },
  providerName: { value: "Dr. Jordan Avery" },
  categories: { value: ["primary-care", "specialists"] },
  specialties: { value: ["cardiology-heart", otherOptionValue], otherText: "Travel medicine" },
  streetAddress: { value: "410 Harbor Lane" },
  city: { value: "Columbus" },
  state: { value: "ohio" },
  zipCode: { value: "43215" },
  mainPhone: { value: "(555) 555-0101" },
  website: { na: true },
  hoursStartDay: { value: "Monday" },
  hoursEndDay: { value: "Friday" },
  hoursStartTime: { value: "08:00" },
  hoursEndTime: { value: "17:00" },
  timeZone: { value: "America/New_York" },
  ageRange: { value: ["adults", "older-adults"] },
  averageWaitTime: { value: "15-to-30-minutes" },
  additionalInfo: { value: "Evening telehealth visits." },
  termsAcknowledgement: { value: agreedValue },
};

describe("extractResourceFields", () => {
  const fields = extractResourceFields(defaultSurvey, answers);

  it("uses the display roles for the card columns", () => {
    expect(fields.name).toBe("Riverbend Family Clinic");
    expect(fields.subtitle).toBe("Dr. Jordan Avery");
    expect(fields.address).toBe("410 Harbor Lane, Columbus, Ohio 43215");
    expect(fields.phone).toBe("(555) 555-0101");
    expect(fields.timeZone).toBe("America/New_York");
    expect(fields.hoursStartTime).toBe("08:00");
    expect(fields.ageRanges).toEqual(["Adults", "Older Adults"]);
    expect(fields.waitTime).toBe("15 to 30 minutes");
  });

  it("treats N/A website as no website", () => {
    expect(fields.website).toBeNull();
  });

  it("keeps category labels but leaves out Other answers", () => {
    expect(fields.categoryNames).toEqual(["Primary Care", "Specialists"]);
  });

  it("joins every description field", () => {
    expect(fields.description).toBe(
      "Cardiology (Heart), Other: Travel medicine · Evening telehealth visits.",
    );
  });

  it("builds lower-case search text from name, categories and address", () => {
    expect(fields.searchText).toContain("riverbend family clinic");
    expect(fields.searchText).toContain("primary care");
    expect(fields.searchText).toContain("columbus");
  });

  it("falls back to the provider name when the practice name is missing", () => {
    const withoutPracticeName = Object.fromEntries(
      Object.entries(answers).filter(([key]) => key !== "practiceName"),
    );
    const fallback = extractResourceFields(defaultSurvey, withoutPracticeName);
    expect(fallback.name).toBe("Dr. Jordan Avery");
    expect(fallback.subtitle).toBeNull();
  });
});
