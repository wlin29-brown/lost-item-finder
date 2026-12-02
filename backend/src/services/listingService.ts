import type { Listing, ListingSearchFilters } from "../../../shared/types/Listing";
import { mockListings } from "../../../shared/mocks/mockListings";
import { searchListings } from "../search/combineFilters";
import {randomUUID} from "node:crypto";
import type {NewListingInput} from "../../../shared/listingValidation";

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

export function createListing(input: NewListingInput, ownerId: string): Listing {
  const listing: Listing = {...input, title: input.title.trim(), description: input.description.trim(),
    location: input.location.trim(), id: randomUUID(), ownerId, isResolved: false, createdAt: new Date().toISOString()};
  mockListings.push(listing);
  return listing;
}
