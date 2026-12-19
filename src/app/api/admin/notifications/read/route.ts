import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-errors";
import { assertAdmin } from "@/lib/auth/session";
import { db } from "@/lib/db";

const bodySchema = z.object({ ids: z.array(z.string().max(40)).max(100).optional() });

/** Marks the given notifications, or all of them when no ids are sent, as read. */
export async function POST(request: NextRequest) {
  try {
    const admin = await assertAdmin();
    const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const { count } = await db.notification.updateMany({
      where: {
        recipientId: admin.id,
        readAt: null,
        ...(parsed.data.ids ? { id: { in: parsed.data.ids } } : {}),
      },
      data: { readAt: new Date() },
    });
    return NextResponse.json({ updated: count });
  } catch (error) {
    return handleApiError(error);
  }
}
