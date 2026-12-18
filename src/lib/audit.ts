import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export type AuditEntry = {
  actorId: string;
  action: string;
  entityType: "Admin" | "AdminInvitation" | "Resource" | "Survey" | "SurveyResponse";
  entityId?: string;
  summary: string;
  metadata?: Prisma.InputJsonValue;
};

/** Records an admin action. Pass the transaction client so the entry commits with the change. */
export const recordAudit = (entry: AuditEntry, client: Prisma.TransactionClient = db) =>
  client.auditLog.create({ data: entry });
