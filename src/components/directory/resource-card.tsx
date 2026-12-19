import Image from "next/image";
import { CategoryBadges } from "@/components/directory/category-badges";
import { ResourceDetailsSheet } from "@/components/directory/resource-details-sheet";
import { ResourceFacts } from "@/components/directory/resource-facts";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { ResourceSummary } from "@/lib/directory/types";

export function ResourceCard({
  resource,
  priority,
}: {
  resource: ResourceSummary;
  priority?: boolean;
}) {
  return (
    <Card className="h-full gap-3 pt-0">
      <div className="relative aspect-[16/9] w-full bg-muted">
        <Image
          src={resource.imageUrl}
          alt={resource.hasCustomImage ? `Photo of ${resource.name}` : ""}
          fill
          unoptimized
          priority={priority}
          sizes="(min-width: 1536px) 22rem, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
          className="object-cover"
        />
      </div>
      <CardHeader className="gap-2">
        <CategoryBadges categories={resource.categories} limit={2} />
        <CardTitle className="font-heading text-lg leading-snug">
          <h2>{resource.name}</h2>
        </CardTitle>
        {resource.subtitle ? (
          <p className="text-sm text-muted-foreground">{resource.subtitle}</p>
        ) : null}
        {resource.description ? (
          <p className="line-clamp-3 text-sm">{resource.description}</p>
        ) : null}
      </CardHeader>
      <CardContent className="flex-1">
        <ResourceFacts resource={resource} />
      </CardContent>
      <CardFooter className="border-t-0 bg-transparent pt-0">
        <ResourceDetailsSheet resource={resource} />
      </CardFooter>
    </Card>
  );
}
