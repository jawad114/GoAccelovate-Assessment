"use client";

import { useState } from "react";
import { checkImageFile } from "@/components/survey/image-picker";
import { omitKey } from "@/lib/omit-key";
import { validateAnswer, validateAnswers, type Answer, type Answers } from "@/lib/survey/answers";
import type { SurveyDefinition } from "@/lib/survey/definition";

/**
 * Answer, file and error state for a form rendered from a survey definition. Shared by the
 * public survey and the admin resource editor so both validate the same way.
 */
export function useSurveyAnswers(definition: SurveyDefinition, initialAnswers: Answers = {}) {
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fieldsByKey = new Map(definition.fields.map((field) => [field.key, field]));

  const setAnswer = (key: string, answer: Answer | undefined) => {
    setAnswers((current) =>
      answer === undefined ? omitKey(current, key) : { ...current, [key]: answer },
    );
    // Clear a shown error as soon as the answer becomes valid.
    const field = fieldsByKey.get(key);
    if (field && errors[key] && !validateAnswer(field, answer)) {
      setErrors((current) => omitKey(current, key));
    }
  };

  const setFile = (key: string, file: File | null) => {
    const problem = file ? checkImageFile(file) : null;
    setFiles((current) => ({ ...current, [key]: problem ? null : file }));
    setAnswer(key, file && !problem ? { value: file.name } : undefined);
    setErrors((current) => (problem ? { ...current, [key]: problem } : omitKey(current, key)));
  };

  /** Validates every answer, shows the errors and moves focus to the first one. */
  const validate = () => {
    const fieldErrors = validateAnswers(definition.fields, answers);
    setErrors(fieldErrors);
    focusFirstError(fieldErrors);
    return Object.keys(fieldErrors).length === 0;
  };

  const showErrors = (fieldErrors: Record<string, string>) => {
    setErrors(fieldErrors);
    focusFirstError(fieldErrors);
  };

  const focusFirstError = (fieldErrors: Record<string, string>) => {
    const firstKey = definition.fields.find((field) => fieldErrors[field.key])?.key;
    if (!firstKey) return;
    const element = document.getElementById(`field-${firstKey}`);
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
    element?.focus({ preventScroll: true });
  };

  return { answers, files, errors, setAnswer, setFile, validate, showErrors };
}
