import type { Listing, ListingSearchFilters } from "../../../shared/types/Listing";
import { mockListings } from "../../../shared/mocks/mockListings";
import { searchListings } from "../search/combineFilters";

// Temporary in-memory data source. Replace with Firestore without changing
// the search controller or frontend response contract.
export function getAllListings(): Listing[] {
  return mockListings.filter((listing) => !listing.isResolved);
}

export function getListingById(id: string): Listing | undefined {
  return mockListings.find((listing) => listing.id === id);
}

export function findListings(filters: ListingSearchFilters): Listing[] {
  return searchListings(mockListings, filters);
}
