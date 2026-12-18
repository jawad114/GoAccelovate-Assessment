import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { categorySources, eventTypeForSource } from "@/lib/analytics/category-events";
import { db } from "@/lib/db";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const eventSchema = z.object({
  category: z.string().min(1).max(120),
  source: z.enum(categorySources),
});

/** Stores one category-use event from the home page. Rate limited per visitor. */
export async function POST(request: NextRequest) {
  const limit = await rateLimit("events", clientKey(request.headers), 120, 60);
  if (!limit.allowed) return new NextResponse(null, { status: 429 });

  const parsed = eventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid event." }, { status: 400 });

  const category = await db.category.findUnique({
    where: { slug: parsed.data.category },
    select: { id: true, name: true },
  });
  if (!category) return NextResponse.json({ error: "Unknown category." }, { status: 404 });

  await db.analyticsEvent.create({
    data: {
      type: eventTypeForSource[parsed.data.source],
      categoryId: category.id,
      categoryName: category.name,
    },
  });
  return new NextResponse(null, { status: 204 });
}
