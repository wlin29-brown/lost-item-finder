import type { Listing, ListingSearchFilters } from "../../../shared/types/Listing";
import { keywordSearch } from "./keywordSearch";
import { filterByCategory } from "./categoryFilter";
import { filterByDateRange } from "./dateFilter";
import { filterByLocation } from "./locationFilter";

/** Apply all active filters together (AND behavior). */
export function searchListings(
  listings: Listing[],
  filters: ListingSearchFilters
): Listing[] {
  let results = listings.filter((listing) => !listing.isResolved);
  results = keywordSearch(results, filters.keyword);
  results = filterByCategory(results, filters.category);
  results = filterByDateRange(results, filters.dateFrom, filters.dateTo);
  results = filterByLocation(results, filters.location);

  if (filters.status && filters.status !== "all") {
    results = results.filter((listing) => listing.status === filters.status);
  }

  return results;
}
