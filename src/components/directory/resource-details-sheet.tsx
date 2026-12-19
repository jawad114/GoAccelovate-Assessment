"use client";

import { trackCategoryUse } from "@/lib/analytics/track";
import Image from "next/image";
import { CategoryBadges } from "@/components/directory/category-badges";
import { ResourceFacts } from "@/components/directory/resource-facts";
import { AnswerValue } from "@/components/shared/answer-value";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { ResourceSummary } from "@/lib/directory/types";

/**
 * "Read more" drawer with every answer the submitter gave, grouped under the survey's
 * section headings. Opens from the right on wide screens and fills the screen on phones.
 */
/** Opening the Read more view counts as a view of each of the resource's categories. */
const trackResourceView = (resource: ResourceSummary) => {
  for (const category of resource.categories) trackCategoryUse(category, "view");
};

export function ResourceDetailsSheet({
  resource,
  onOpen = trackResourceView,
}: {
  resource: ResourceSummary;
  onOpen?: (resource: ResourceSummary) => void;
}) {
  return (
    <Sheet onOpenChange={(open) => (open ? onOpen?.(resource) : undefined)}>
      <SheetTrigger asChild>
        <Button variant="outline" className="w-full sm:w-auto">
          Read more<span className="sr-only"> about {resource.name}</span>
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        <SheetHeader className="gap-3 border-b p-4 pr-14 sm:p-6 sm:pr-16">
          <div className="relative aspect-[16/7] w-full overflow-hidden rounded-lg bg-muted">
            <Image
              src={resource.imageUrl}
              alt={resource.hasCustomImage ? `Photo of ${resource.name}` : ""}
              fill
              unoptimized
              sizes="(min-width: 640px) 36rem, 100vw"
              className="object-cover"
            />
          </div>
          <CategoryBadges categories={resource.categories} />
          <SheetTitle className="font-heading text-xl leading-tight">{resource.name}</SheetTitle>
          {resource.subtitle ? <SheetDescription>{resource.subtitle}</SheetDescription> : null}
          <ResourceFacts resource={resource} />
        </SheetHeader>

        <div className="flex flex-col gap-6 p-4 sm:p-6">
          {resource.sections.map((section) => (
            <section key={section.title} aria-labelledby={`${resource.id}-${section.title}`}>
              <h3
                id={`${resource.id}-${section.title}`}
                className="mb-3 font-heading text-base font-semibold"
              >
                {section.title}
              </h3>
              <dl className="divide-y rounded-lg border">
                {section.items.map((item) => (
                  <div
                    key={item.key}
                    className="grid gap-1 p-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4"
                  >
                    <dt className="font-medium text-muted-foreground">{item.label}</dt>
                    <dd className="min-w-0">
                      <AnswerValue answer={item.answer} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
