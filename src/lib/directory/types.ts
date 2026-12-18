import type { DetailSection } from "@/lib/directory/detail-sections";

export type CategorySummary = { name: string; slug: string };

/** Everything a card, list row and Read more view need. Plain data so it can cross to the client. */
export type ResourceSummary = {
  id: string;
  name: string;
  subtitle: string | null;
  description: string | null;
  address: string;
  phone: string | null;
  website: string | null;
  hours: string | null;
  timeZoneLabel: string | null;
  openNow: boolean | null;
  ageRanges: string[];
  waitTime: string | null;
  imageUrl: string;
  hasCustomImage: boolean;
  categories: CategorySummary[];
  distanceMiles: number | null;
  sections: DetailSection[];
};

export type DirectoryPage = {
  resources: ResourceSummary[];
  total: number;
  page: number;
  pageCount: number;
};
