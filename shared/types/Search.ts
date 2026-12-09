import type { Listing, ListingSearchFilters } from "./Listing";

export interface SearchListingsResponse {
  listings: Listing[];
  total: number;
}
