import "server-only";
import { AdminStatus, type NotificationType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

/** Creates the same in-app notification for every active admin (optionally minus one). */
export const notifyAdmins = async (
  notification: { type: NotificationType; title: string; body: string; link?: string },
  options: { excludeAdminId?: string } = {},
) => {
  const recipients = await db.admin.findMany({
    where: {
      status: AdminStatus.ACTIVE,
      ...(options.excludeAdminId ? { id: { not: options.excludeAdminId } } : {}),
    },
    select: { id: true, email: true, name: true },
  });
  if (recipients.length > 0) {
    await db.notification.createMany({
      data: recipients.map((recipient) => ({ ...notification, recipientId: recipient.id })),
    });
  }
  return recipients;
};
