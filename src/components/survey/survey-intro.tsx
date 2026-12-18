import { CalendarIcon, MailIcon } from "lucide-react";
import type { SurveyDefinition } from "@/lib/survey/definition";

/** Title, intro paragraph, submission deadline and contact block, all editable by admins. */
export function SurveyIntro({
  definition,
  headingLevel = "h1",
}: {
  definition: SurveyDefinition;
  headingLevel?: "h1" | "h2";
}) {
  const Heading = headingLevel;
  const hasContact = Boolean(definition.contactName || definition.contactEmail);
  return (
    <header className="flex flex-col gap-4">
      <Heading className="font-heading text-[clamp(1.6rem,1.2rem+1.6vw,2.4rem)] leading-tight font-bold tracking-tight">
        {definition.title}
      </Heading>
      {definition.introText ? (
        <p className="max-w-prose text-base whitespace-pre-line text-muted-foreground sm:text-lg">
          {definition.introText}
        </p>
      ) : null}
      {definition.deadlineText || hasContact ? (
        <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-4 text-sm">
          {definition.deadlineText ? (
            <p className="flex items-start gap-2">
              <CalendarIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              <span className="font-medium">{definition.deadlineText}</span>
            </p>
          ) : null}
          {hasContact ? (
            <p className="flex items-start gap-2">
              <MailIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                Questions? Contact {definition.contactName ?? "us"}
                {definition.contactEmail ? (
                  <>
                    {" "}
                    at{" "}
                    <a
                      className="font-medium break-all text-primary underline-offset-4 hover:underline"
                      href={`mailto:${definition.contactEmail}`}
                    >
                      {definition.contactEmail}
                    </a>
                  </>
                ) : null}
                .
              </span>
            </p>
          ) : null}
        </div>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Questions marked <span className="text-destructive">*</span> are required.
      </p>
    </header>
  );
}
