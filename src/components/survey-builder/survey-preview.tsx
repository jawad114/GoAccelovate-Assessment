"use client";

import { useDeferredValue } from "react";
import { EyeIcon } from "lucide-react";
import { SurveyForm } from "@/components/survey/survey-form";
import { SurveyIntro } from "@/components/survey/survey-intro";
import { draftToDefinition, type SurveyDraft } from "@/lib/survey/builder";

/** The public form exactly as it will look, updated as the admin types. */
export function SurveyPreview({ draft }: { draft: SurveyDraft }) {
  // Deferring keeps typing in the editor responsive on long surveys.
  const deferred = useDeferredValue(draft);
  const definition = draftToDefinition(deferred);
  return (
    <section
      aria-label="Live preview"
      className="flex flex-col gap-6 rounded-xl border bg-background p-4 sm:p-6"
    >
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <EyeIcon aria-hidden="true" className="size-4" />
        Live preview
      </p>
      <SurveyIntro definition={definition} headingLevel="h2" />
      {/* Re-mount when fields change so preview answers never point at removed fields. */}
      <SurveyForm
        key={definition.fields.map((field) => field.key).join("|")}
        definition={definition}
        preview
      />
    </section>
  );
}
