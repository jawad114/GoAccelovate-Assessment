"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { CircleCheckIcon, Loader2Icon, SendIcon } from "lucide-react";
import { FieldType } from "@/generated/prisma/enums";
import { SurveyFieldControl } from "@/components/survey/survey-field-control";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useSurveyAnswers } from "@/hooks/use-survey-answers";
import type { SurveyDefinition } from "@/lib/survey/definition";
import {
  imageFieldName,
  submissionFieldNames,
  type SubmissionResult,
} from "@/lib/survey/submission";

type Status = { kind: "idle" } | { kind: "submitting" } | { kind: "done"; message: string };

/**
 * The public survey form, rendered entirely from a survey definition. Used on the public
 * page and, with `preview`, inside the survey builder.
 */
export function SurveyForm({
  definition,
  surveyId,
  preview = false,
}: {
  definition: SurveyDefinition;
  surveyId?: string;
  preview?: boolean;
}) {
  const { answers, files, errors, setAnswer, setFile, validate, showErrors } =
    useSurveyAnswers(definition);
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [startedAt] = useState(() => Date.now());
  const summaryRef = useRef<HTMLDivElement>(null);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (preview || !surveyId) return;
    setFormError(null);

    if (!validate()) {
      setFormError("Please correct the highlighted answers before submitting.");
      return;
    }

    const body = new FormData(event.currentTarget);
    body.set(submissionFieldNames.answers, JSON.stringify(answers));
    body.set(submissionFieldNames.startedAt, String(startedAt));
    for (const field of definition.fields) {
      const file = files[field.key];
      if (field.type === FieldType.IMAGE && file) body.set(imageFieldName(field.key), file);
    }

    setStatus({ kind: "submitting" });
    try {
      const response = await fetch(`/api/surveys/${surveyId}/responses`, { method: "POST", body });
      const result: SubmissionResult = await response.json();
      if (result.ok) {
        setStatus({ kind: "done", message: result.message });
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setStatus({ kind: "idle" });
      setFormError(result.error);
      if (result.fieldErrors) showErrors(result.fieldErrors);
    } catch {
      setStatus({ kind: "idle" });
      setFormError("We could not send your answers. Check your connection and try again.");
    }
  };

  if (status.kind === "done") {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-4 rounded-xl border bg-card px-6 py-12 text-center"
      >
        <CircleCheckIcon aria-hidden="true" className="size-12 text-emerald-600" />
        <h2 className="font-heading text-2xl font-semibold">Thank you!</h2>
        <p className="max-w-prose whitespace-pre-line text-muted-foreground">{status.message}</p>
        <Button asChild variant="outline">
          <Link href="/">Back to the directory</Link>
        </Button>
      </div>
    );
  }

  const submitting = status.kind === "submitting";
  const errorCount = Object.keys(errors).length;

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-8" aria-busy={submitting}>
      <div ref={summaryRef} tabIndex={-1} className="outline-none" aria-live="assertive">
        {formError ? (
          <Alert variant="destructive">
            <AlertTitle>{formError}</AlertTitle>
            {errorCount > 0 ? (
              <AlertDescription>
                {errorCount === 1 ? "1 answer needs" : `${errorCount} answers need`} attention.
              </AlertDescription>
            ) : null}
          </Alert>
        ) : null}
      </div>

      {/* Honeypot: invisible to people and screen readers, tempting to form-filling bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="companyWebsite">Company website</label>
        <input
          id="companyWebsite"
          name={submissionFieldNames.honeypot}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      {definition.fields.map((field) => (
        <SurveyFieldControl
          key={field.key}
          field={field}
          answer={answers[field.key]}
          onChange={(answer) => setAnswer(field.key, answer)}
          error={errors[field.key]}
          termsText={definition.termsText}
          file={files[field.key] ?? null}
          onFileChange={(file) => setFile(field.key, file)}
          disabled={submitting}
        />
      ))}

      <div className="flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center">
        <Button type="submit" size="lg" disabled={submitting || preview}>
          {submitting ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : (
            <SendIcon aria-hidden="true" />
          )}
          {submitting ? "Sending…" : "Submit survey"}
        </Button>
        {preview ? (
          <p className="text-sm text-muted-foreground">Preview only: submitting is turned off.</p>
        ) : null}
      </div>
    </form>
  );
}
