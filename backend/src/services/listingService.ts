import type { Listing, ListingSearchFilters } from "../../../../shared/types/Listing";
import { mockListings } from "../../../../shared/mocks/mockListings";
import { searchListings } from "../search/combineFilters";

// Temporary in-memory implementation. Replace with Firestore calls later.
export function getAllListings(): Listing[] {
  return mockListings;
}

export function getListingById(id: string): Listing | undefined {
  return mockListings.find((listing) => listing.id === id);
}

export function findListings(filters: ListingSearchFilters): Listing[] {
  return searchListings(mockListings, filters);
}
