import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { SurveyForm } from "@/components/survey/survey-form";
import { SurveyIntro } from "@/components/survey/survey-intro";
import { findPublishedSurvey } from "@/lib/survey/public-survey";

export async function generateMetadata({ params }: PageProps<"/survey/[id]">): Promise<Metadata> {
  const { id } = await params;
  const survey = await findPublishedSurvey(id);
  return { title: survey?.definition.title ?? "Survey not available" };
}

export default async function SurveyPage({ params }: PageProps<"/survey/[id]">) {
  const { id } = await params;
  const survey = await findPublishedSurvey(id);
  if (!survey) notFound();

  return (
    <PageContainer className="flex max-w-3xl flex-col gap-8 py-8 sm:py-12">
      <SurveyIntro definition={survey.definition} />
      <SurveyForm definition={survey.definition} surveyId={survey.surveyId} />
    </PageContainer>
  );
}
