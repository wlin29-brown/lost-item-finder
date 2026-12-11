import type { Listing, ListingSearchFilters } from "../../../shared/types/Listing";
import { mockListings } from "../../../shared/mocks/mockListings";
import { searchListings } from "../search/combineFilters";
import {randomUUID} from "node:crypto";
import type {NewListingInput} from "../../../shared/listingValidation";

const INITIAL_MOCK_LISTINGS: Listing[] = mockListings.map((l) => ({ ...l }));

export interface ListingStore {
  loadAll(): Promise<Listing[]>;
  save(listing: Listing): Promise<void>;
}

let store: ListingStore | null = null;

/**
 * Initialize the listing service with a persistent store.  When a store
 * is provided, all listings are loaded from it (replacing the mock data).
 * On failure the error is logged and the service falls back to in-memory
 * mock data – the server never crashes or exits silently.
 */
export async function init(
  listingStore?: ListingStore,
  options: { fallbackToMock?: boolean } = {}
): Promise<void> {
  if (!listingStore) return;
  try {
    store = listingStore;
    const data = await listingStore.loadAll();
    mockListings.splice(0, mockListings.length, ...data);
  } catch (err) {
    console.error(
      "[listingService] Failed to load listings from store, staying in-memory:",
      err
    );
    store = null;
    mockListings.length = 0;
    mockListings.push(...INITIAL_MOCK_LISTINGS);
    if (options.fallbackToMock === false) throw err;
  }
}

/** Reset the service back to the shared in-memory mock data. */
export function reset(): void {
  store = null;
  mockListings.length = 0;
  mockListings.push(...INITIAL_MOCK_LISTINGS);
}

export function getAllListings(): Listing[] {
  return mockListings.filter((listing) => !listing.isResolved);
}

export function getListingById(id: string): Listing | undefined {
  return mockListings.find((listing) => listing.id === id);
}

export function findListings(filters: ListingSearchFilters): Listing[] {
  return searchListings(mockListings, filters);
}

export async function createListing(input: NewListingInput, ownerId: string): Promise<Listing> {
  const listing: Listing = {...input, title: input.title.trim(), description: input.description.trim(),
    location: input.location.trim(), id: randomUUID(), ownerId, isResolved: false, createdAt: new Date().toISOString()};
  mockListings.push(listing);
  if (store) {
    try {
      await store.save(listing);
    } catch (err) {
      mockListings.splice(mockListings.indexOf(listing), 1);
      throw err;
    }
  }
  return listing;
}
