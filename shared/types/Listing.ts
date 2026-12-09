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
  date: string; // YYYY-MM-DD
  ownerId: string;
  imageUrl?: string;
  isResolved: boolean;
  createdAt: string;
}

export interface ListingSearchFilters {
  keyword?: string;
  category?: ListingCategory | "all";
  status?: ListingStatus | "all";
  location?: string;
  dateFrom?: string;
  dateTo?: string;
}
