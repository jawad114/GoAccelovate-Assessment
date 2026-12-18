import Image from "next/image";
import { CategoryBadges } from "@/components/directory/category-badges";
import { ResourceDetailsSheet } from "@/components/directory/resource-details-sheet";
import { ResourceFacts } from "@/components/directory/resource-facts";
import type { ResourceSummary } from "@/lib/directory/types";

/** Compact horizontal layout: image beside the text from 640px, stacked below that. */
export function ResourceListRow({ resource }: { resource: ResourceSummary }) {
  return (
    <article className="flex flex-col gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:flex-row">
      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:aspect-square sm:w-32 lg:w-40">
        <Image
          src={resource.imageUrl}
          alt={resource.hasCustomImage ? `Photo of ${resource.name}` : ""}
          fill
          unoptimized
          sizes="(min-width: 1024px) 10rem, (min-width: 640px) 8rem, 100vw"
          className="object-cover"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <CategoryBadges categories={resource.categories} limit={3} />
          <h2 className="font-heading text-lg leading-snug font-semibold">{resource.name}</h2>
          {resource.subtitle ? (
            <p className="text-sm text-muted-foreground">{resource.subtitle}</p>
          ) : null}
          {resource.description ? (
            <p className="line-clamp-2 text-sm">{resource.description}</p>
          ) : null}
        </div>
        <ResourceFacts resource={resource} className="gap-x-6 md:grid-cols-2 2xl:grid-cols-3" />
        <div>
          <ResourceDetailsSheet resource={resource} />
        </div>
      </div>
    </article>
  );
}
