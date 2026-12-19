import { AnswerValue } from "@/components/shared/answer-value";
import type { DetailSection } from "@/lib/directory/detail-sections";

/** Every answer, grouped under the survey's section headings, as a description list. */
export function AnswerSections({ sections }: { sections: DetailSection[] }) {
  return (
    <div className="flex flex-col gap-6">
      {sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-3">
          <h2 className="font-heading text-lg font-semibold">{section.title}</h2>
          <dl className="grid gap-x-6 gap-y-4 rounded-xl border p-4 sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
            {section.items.map((item) => (
              <div key={item.key} className="contents">
                <dt className="text-sm font-medium text-muted-foreground">{item.label}</dt>
                <dd className="text-sm">
                  <AnswerValue answer={item.answer} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
