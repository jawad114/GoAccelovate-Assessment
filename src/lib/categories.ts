import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { slugify } from "@/lib/slugify";

/**
 * Category ids for the given names, creating any that do not exist yet. Categories come
 * from the survey's category options, which admins can add to at any time.
 */
export const ensureCategoryIds = async (tx: Prisma.TransactionClient, names: string[]) => {
  const unique = [...new Set(names.map((name) => name.trim()).filter(Boolean))];
  const ids: string[] = [];
  for (const name of unique) {
    const category = await tx.category.upsert({
      where: { name },
      update: {},
      create: { name, slug: slugify(name) || `category-${ids.length + 1}` },
      select: { id: true },
    });
    ids.push(category.id);
  }
  return ids;
};
