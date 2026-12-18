/** Multipart field names shared by the public form and the submission endpoint. */
export const submissionFieldNames = {
  answers: "answers",
  startedAt: "startedAt",
  /** Hidden from people; bots that fill every input give themselves away. */
  honeypot: "companyWebsite",
} as const;

export const imageFieldName = (fieldKey: string) => `image:${fieldKey}`;

/** Submissions sent faster than this after the form loaded are treated as automated. */
export const minimumFillMilliseconds = 3000;

export type SubmissionResult =
  | { ok: true; message: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
