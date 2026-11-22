import type { ListingSearchFilters } from "../../../../shared/types/Listing";
import { findListings } from "../services/listingService";

export function searchController(filters: ListingSearchFilters) {
  const listings = findListings(filters);
  return { listings, total: listings.length };
}
