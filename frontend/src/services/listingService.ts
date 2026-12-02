import type { Listing, ListingSearchFilters } from "../../../shared/types/Listing";
import { mockListings } from "../../../shared/mocks/mockListings";
import { searchListings } from "../../../backend/src/search/combineFilters";
import type { NewListingInput } from "./listingValidation";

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

// Temporary: adds to the in-memory mock list so it shows up on BrowsePage.
// Later this should call POST /api/listings.
export async function createListingMock(
  input: NewListingInput,
  ownerId: string
): Promise<Listing> {
  const listing: Listing = {
    ...input,
    title: input.title.trim(),
    location: input.location.trim(),
    description: input.description.trim(),
    id: crypto.randomUUID(),
    ownerId,
    isResolved: false,
    createdAt: new Date().toISOString(),
  };
  mockListings.push(listing);
  return listing;
}
