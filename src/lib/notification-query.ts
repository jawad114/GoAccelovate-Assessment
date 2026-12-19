import "server-only";
import { db } from "@/lib/db";

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export type NotificationFeed = { unreadCount: number; items: NotificationItem[] };

export const loadNotificationFeed = async (recipientId: string): Promise<NotificationFeed> => {
  const [unreadCount, rows] = await Promise.all([
    db.notification.count({ where: { recipientId, readAt: null } }),
    db.notification.findMany({
      where: { recipientId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, title: true, body: true, link: true, readAt: true, createdAt: true },
    }),
  ]);
  return {
    unreadCount,
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      link: row.link,
      read: row.readAt !== null,
      createdAt: row.createdAt.toISOString(),
    })),
  };
};
