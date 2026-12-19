"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2Icon, SaveIcon } from "lucide-react";
import { FieldType } from "@/generated/prisma/enums";
import { SurveyFieldControl } from "@/components/survey/survey-field-control";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useSurveyAnswers } from "@/hooks/use-survey-answers";
import type { ActionResult } from "@/lib/action-result";
import type { Answers } from "@/lib/survey/answers";
import type { SurveyDefinition } from "@/lib/survey/definition";
import { imageFieldName, submissionFieldNames } from "@/lib/survey/submission";

/**
 * Edits a resource with the same field controls and validation as the public survey, using
 * the survey version the resource was submitted with.
 */
export function ResourceEditForm({
  resourceId,
  definition,
  initialAnswers,
}: {
  resourceId: string;
  definition: SurveyDefinition;
  initialAnswers: Answers;
}) {
  const router = useRouter();
  const { answers, files, errors, setAnswer, setFile, validate, showErrors } = useSurveyAnswers(
    definition,
    initialAnswers,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) {
      setFormError("Please correct the highlighted answers before saving.");
      return;
    }
    const body = new FormData();
    body.set(submissionFieldNames.answers, JSON.stringify(answers));
    for (const field of definition.fields) {
      const file = files[field.key];
      if (field.type === FieldType.IMAGE && file) body.set(imageFieldName(field.key), file);
    }
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/resources/${resourceId}`, {
        method: "PATCH",
        body,
      });
      const result = (await response.json()) as ActionResult;
      if (result.ok) {
        toast.success(result.message ?? "Saved.");
        router.refresh();
        return;
      }
      setFormError(result.error);
      summaryRef.current?.focus();
      if (result.fieldErrors) showErrors(result.fieldErrors);
    } catch {
      setFormError("The changes could not be saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-8" aria-busy={saving}>
      <div ref={summaryRef} tabIndex={-1} className="outline-none" aria-live="assertive">
        {formError ? (
          <Alert variant="destructive">
            <AlertTitle>{formError}</AlertTitle>
          </Alert>
        ) : null}
      </div>
      {definition.fields.map((field) => {
        const stored = initialAnswers[field.key]?.value;
        const answer = answers[field.key];
        const keepsStoredImage =
          field.type === FieldType.IMAGE &&
          !files[field.key] &&
          typeof stored === "string" &&
          answer?.value === stored;
        return (
          <SurveyFieldControl
            key={field.key}
            field={field}
            answer={answer}
            onChange={(next) => setAnswer(field.key, next)}
            error={errors[field.key]}
            termsText={definition.termsText}
            file={files[field.key] ?? null}
            onFileChange={(file) => setFile(field.key, file)}
            disabled={saving}
            existingImagePath={keepsStoredImage ? stored : null}
          />
        );
      })}
      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 border-t bg-background/95 px-1 py-4 backdrop-blur">
        <Button type="submit" disabled={saving}>
          {saving ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : (
            <SaveIcon aria-hidden="true" />
          )}
          {saving ? "Saving…" : "Save changes"}
        </Button>
        <p className="text-sm text-muted-foreground">
          Card details, categories and location are rebuilt from these answers when you save.
        </p>
      </div>
    </form>
  );
}
