import Image from "next/image";
import { resourceImageUrl } from "@/lib/images";
import type { FormattedAnswer } from "@/lib/survey/format-answer";

/**
 * Renders one formatted answer. Empty answers read "Not provided" and N/A answers show the
 * field's N/A label, in the same muted style everywhere they appear.
 */
export function AnswerValue({ answer }: { answer: FormattedAnswer }) {
  switch (answer.kind) {
    case "empty":
      return <span className="text-muted-foreground italic">Not provided</span>;
    case "na":
      return <span className="text-muted-foreground">{answer.label}</span>;
    case "image":
      return (
        <Image
          src={resourceImageUrl(answer.path)}
          alt="Uploaded image"
          width={320}
          height={200}
          unoptimized
          className="h-auto w-full max-w-xs rounded-lg border object-cover"
        />
      );
    case "values":
      if (answer.values.length === 1) {
        return <span className="break-words whitespace-pre-line">{answer.values[0]}</span>;
      }
      return (
        <ul className="flex flex-wrap gap-1.5">
          {answer.values.map((value) => (
            <li
              key={value}
              className="rounded-md bg-secondary px-2 py-0.5 text-secondary-foreground"
            >
              {value}
            </li>
          ))}
        </ul>
      );
  }
}
