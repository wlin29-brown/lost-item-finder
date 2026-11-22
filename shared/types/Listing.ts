export type ListingStatus = "lost" | "found";
export type ListingCategory =
  | "electronics"
  | "clothing"
  | "accessories"
  | "books"
  | "id-cards"
  | "keys"
  | "other";

export interface Listing {
  id: string;
  title: string;
  description: string;
  category: ListingCategory;
  status: ListingStatus;
  location: string;
  date: string; // ISO date string, e.g. 2026-11-20
  ownerId: string;
  imageUrl?: string;
  isResolved: boolean;
  createdAt: string; // ISO timestamp
}

export interface ListingSearchFilters {
  keyword?: string;
  category?: ListingCategory | "all";
  status?: ListingStatus | "all";
  location?: string;
  dateFrom?: string;
  dateTo?: string;
}
