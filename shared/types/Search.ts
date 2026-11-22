import type { Listing, ListingSearchFilters } from "./Listing";

export interface SearchListingsResponse {
  listings: Listing[];
  total: number;
}

export type SearchListings = (
  listings: Listing[],
  filters: ListingSearchFilters
) => Listing[];
