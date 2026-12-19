import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { SurveyIntro } from "@/components/survey/survey-intro";
import { SurveyForm } from "@/components/survey/survey-form";
import { SurveyBuilder } from "@/components/survey-builder/survey-builder";
import { Button } from "@/components/ui/button";
import { getSurveyForBuilder } from "@/lib/admin/survey-admin-query";
import { can } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";
import { draftToDefinition } from "@/lib/survey/builder";

export const metadata: Metadata = { title: "Edit survey" };

export default async function SurveyBuilderPage({ params }: PageProps<"/admin/surveys/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  const survey = await getSurveyForBuilder(id);
  if (!survey) notFound();

  return (
    <>
      <Button asChild variant="ghost" className="self-start">
        <Link href="/admin/surveys">
          <ArrowLeftIcon aria-hidden="true" />
          All surveys
        </Link>
      </Button>
      {can(admin.role, "manageContent") ? (
        // Re-mounts after each save or publish so the editor starts from the stored draft.
        <SurveyBuilder key={`${survey.updatedAt}-${survey.status}`} survey={survey} />
      ) : (
        <div className="flex max-w-3xl flex-col gap-6">
          <SurveyIntro definition={draftToDefinition(survey.draft)} />
          <SurveyForm definition={draftToDefinition(survey.draft)} preview />
        </div>
      )}
    </>
  );
}
