import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-errors";
import { assertAdmin } from "@/lib/auth/session";
import { loadNotificationFeed } from "@/lib/notification-query";

/** The signed-in admin's latest notifications and unread count. Never cached. */
export async function GET() {
  try {
    const admin = await assertAdmin();
    const feed = await loadNotificationFeed(admin.id);
    return NextResponse.json(feed, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error);
  }
}
