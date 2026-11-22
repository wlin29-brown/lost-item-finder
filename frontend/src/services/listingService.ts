import type { Listing, ListingSearchFilters } from "../../../../shared/types/Listing";
import { mockListings } from "../../../../shared/mocks/mockListings";
import { searchListings } from "../../../../backend/src/search/combineFilters";

// Temporary mock-backed frontend service.
// Later this should call GET /api/listings and GET /api/listings/search instead.
export async function getListings(): Promise<Listing[]> {
  return mockListings.filter((listing) => !listing.isResolved);
}

export async function searchListingsMock(
  filters: ListingSearchFilters
): Promise<Listing[]> {
  return searchListings(mockListings, filters);
}
