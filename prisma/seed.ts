import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import {
  AdminRole,
  AnalyticsEventType,
  PrismaClient,
  ResponseStatus,
  SurveyStatus,
} from "../src/generated/prisma/client";
import { samplePhotoPath } from "../src/lib/images";
import { slugify } from "../src/lib/slugify";
import { agreedValue, answersSchema, type Answers } from "../src/lib/survey/answers";
import { defaultSurvey } from "../src/lib/survey/default-survey";
import type { SurveyDefinition } from "../src/lib/survey/definition";
import { extractResourceFields } from "../src/lib/survey/resource-fields";
import { fieldCreateInput } from "../src/lib/survey/snapshot";
import { samplePendingPractices, samplePractices, type SamplePractice } from "./seed-data";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
});

const log = (message: string) => console.log(`[seed] ${message}`);

const seedAdmin = async () => {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME?.trim() || "Directory Admin";

  if (!email || !password) {
    log("SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD is not set, skipping the first admin.");
    return null;
  }
  if (password.length < 12) {
    throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters.");
  }

  const existing = await db.admin.findUnique({ where: { email } });
  if (existing) {
    log(`Admin ${email} already exists, leaving it unchanged.`);
    return existing;
  }

  const admin = await db.admin.create({
    data: {
      email,
      name,
      passwordHash: await bcrypt.hash(password, 12),
      role: AdminRole.SUPER_ADMIN,
    },
  });
  log(`Created super admin ${email}.`);
  return admin;
};

const seedSurvey = async (publishedById: string | null) => {
  const existing = await db.survey.findFirst({
    where: { title: defaultSurvey.title, deletedAt: null },
    include: { versions: { orderBy: { version: "desc" }, take: 1 } },
  });
  const latest = existing?.versions[0];
  if (existing && latest) {
    log("Default survey already exists.");
    return { surveyId: existing.id, versionId: latest.id };
  }

  const { fields, ...texts } = defaultSurvey;
  const survey = await db.survey.create({
    data: {
      ...texts,
      status: SurveyStatus.PUBLISHED,
      hasUnpublishedChanges: false,
      publishedAt: new Date(),
      fields: { create: fields.map((field, index) => fieldCreateInput(field, index)) },
      versions: { create: { version: 1, definition: defaultSurvey, publishedById } },
    },
    include: { versions: true },
  });
  log(`Created survey "${survey.title}" with ${fields.length} fields.`);
  return { surveyId: survey.id, versionId: survey.versions[0]?.id ?? "" };
};

const seedCategories = async (definition: SurveyDefinition) => {
  const categoryField = definition.fields.find((field) => field.key === "categories");
  for (const option of categoryField?.options ?? []) {
    await db.category.upsert({
      where: { name: option.label },
      update: {},
      create: { name: option.label, slug: slugify(option.label) },
    });
  }
  log(`Ensured ${categoryField?.options.length ?? 0} categories.`);
};

const many = (labels: string[]) => ({ value: labels.map(slugify) });
const one = (label: string) => ({ value: slugify(label) });

const toAnswers = (practice: SamplePractice): Answers => ({
  practiceName: { value: practice.practiceName },
  providerName: { value: practice.providerName },
  providerGender: practice.gender === "N/A" ? { na: true } : one(practice.gender),
  categories: many(practice.categories),
  specialties: many(practice.specialties),
  streetAddress: { value: practice.street },
  city: { value: practice.city },
  state: one(practice.state),
  zipCode: { value: practice.zip },
  mainPhone: { value: practice.phone },
  website: practice.website ? { value: practice.website } : { na: true },
  hoursStartDay: { value: practice.startDay },
  hoursEndDay: { value: practice.endDay },
  hoursStartTime: { value: practice.startTime },
  hoursEndTime: { value: practice.endTime },
  timeZone: { value: practice.timeZone },
  ageRange: many(practice.ageRange),
  image: { value: samplePhotoPath(slugify(practice.practiceName)) },
  acceptingNewPatients: one(practice.acceptingNewPatients),
  newPatientAvailability: one(practice.availability),
  sameDayAppointments: one(practice.sameDay),
  onlineScheduling: one(practice.onlineScheduling),
  averageWaitTime: one(practice.waitTime),
  insurancePlans: many(practice.insurance),
  languages: many(practice.languages),
  services: many(practice.services),
  additionalInfo: practice.additionalInfo ? { value: practice.additionalInfo } : { na: true },
  termsAcknowledgement: { value: agreedValue },
});

const seedResources = async (
  survey: { surveyId: string; versionId: string },
  reviewerId: string | null,
) => {
  if ((await db.resource.count()) > 0) {
    log("Resources already exist, skipping sample data.");
    return;
  }
  const categories = await db.category.findMany();
  const categoryIdByName = new Map(categories.map((category) => [category.name, category.id]));

  for (const [index, practice] of samplePractices.entries()) {
    const answers = toAnswers(practice);
    const fields = extractResourceFields(defaultSurvey, answers);
    const { categoryNames, ...columns } = fields;
    const createdAt = new Date(Date.now() - (samplePractices.length - index) * 86_400_000);
    await db.surveyResponse.create({
      data: {
        surveyId: survey.surveyId,
        surveyVersionId: survey.versionId,
        answers,
        status: ResponseStatus.APPROVED,
        searchText: fields.searchText,
        imagePath: fields.imagePath,
        reviewedById: reviewerId,
        reviewedAt: createdAt,
        reviewNote: "Sample data created by the seed script.",
        createdAt,
        resource: {
          create: {
            ...columns,
            surveyVersionId: survey.versionId,
            answers,
            latitude: practice.latitude,
            longitude: practice.longitude,
            geocodedAt: createdAt,
            createdAt,
            categories: {
              create: categoryNames.flatMap((name) => {
                const categoryId = categoryIdByName.get(name);
                return categoryId ? [{ categoryId }] : [];
              }),
            },
          },
        },
      },
    });
  }

  for (const practice of samplePendingPractices) {
    const answers = toAnswers(practice);
    const fields = extractResourceFields(defaultSurvey, answers);
    await db.surveyResponse.create({
      data: {
        surveyId: survey.surveyId,
        surveyVersionId: survey.versionId,
        answers,
        searchText: fields.searchText,
        imagePath: fields.imagePath,
      },
    });
  }
  log(
    `Created ${samplePractices.length} sample resources and ${samplePendingPractices.length} pending responses.`,
  );
};

/**
 * Databases seeded before the sample photos existed have the sample practices without an
 * image. Attach each photo once; anything an admin has changed since is left alone.
 */
const hasImageAnswer = (answers: Answers) =>
  answers.image?.value !== undefined || answers.image?.na === true;

const attachSamplePhotos = async () => {
  let attached = 0;
  for (const practice of [...samplePractices, ...samplePendingPractices]) {
    const image = { value: samplePhotoPath(slugify(practice.practiceName)) };
    const responses = await db.surveyResponse.findMany({
      where: { answers: { path: ["practiceName", "value"], equals: practice.practiceName } },
      include: { resource: true },
    });
    for (const response of responses) {
      const answers = answersSchema.parse(response.answers);
      if (!hasImageAnswer(answers)) {
        await db.surveyResponse.update({
          where: { id: response.id },
          data: {
            answers: { ...answers, image },
            imagePath: response.imagePath ?? image.value,
          },
        });
        attached += 1;
      }
      const resource = response.resource;
      if (resource && resource.imagePath === null) {
        const resourceAnswers = answersSchema.parse(resource.answers);
        if (!hasImageAnswer(resourceAnswers)) {
          await db.resource.update({
            where: { id: resource.id },
            data: { imagePath: image.value, answers: { ...resourceAnswers, image } },
          });
        }
      }
    }
  }
  if (attached > 0) log(`Attached photos to ${attached} sample responses.`);
};

/** Deterministic pseudo-random numbers so every seeded database gets the same chart. */
const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
};

const seedAnalytics = async () => {
  if ((await db.analyticsEvent.count()) > 0) return;
  const categories = await db.category.findMany({ orderBy: { name: "asc" } });
  if (categories.length === 0) return;

  const random = createRandom(42);
  const types = Object.values(AnalyticsEventType);
  const events = Array.from({ length: 240 }, () => {
    // Square the draw so some categories are clearly used more than others.
    const category = categories[Math.floor(random() ** 2 * categories.length)] ?? categories[0];
    const daysAgo = Math.floor(random() * 120);
    return {
      type: types[Math.floor(random() * types.length)] ?? AnalyticsEventType.CATEGORY_FILTER,
      categoryId: category?.id ?? null,
      categoryName: category?.name ?? "Unknown",
      createdAt: new Date(Date.now() - daysAgo * 86_400_000 - Math.floor(random() * 86_400_000)),
    };
  });
  await db.analyticsEvent.createMany({ data: events });
  log(`Created ${events.length} sample category analytics events.`);
};

const main = async () => {
  const admin = await seedAdmin();
  const survey = await seedSurvey(admin?.id ?? null);
  await seedCategories(defaultSurvey);
  await seedResources(survey, admin?.id ?? null);
  await attachSamplePhotos();
  await seedAnalytics();
  log("Done.");
};

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
