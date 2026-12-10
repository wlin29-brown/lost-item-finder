import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { Listing } from "../../shared/types/Listing";
import {
  init,
  reset,
  getAllListings,
  getListingById,
  findListings,
  ListingStore,
} from "../src/services/listingService";
import { mockListings } from "../../shared/mocks/mockListings";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function makeFakeStore(
  listings: Listing[] = [],
  saveFn?: (listing: Listing) => void
): ListingStore {
  return {
    loadAll: async () => listings,
    save: async (listing) => saveFn?.(listing),
  };
}

/* ------------------------------------------------------------------ */
/* Tests                                                               */
/* ------------------------------------------------------------------ */

describe("ListingStore interface", () => {
  beforeEach(() => reset());
  afterEach(() => reset());

  it("loadAll returns a listing whose imageUrl is undefined", async () => {
    const noImage: Listing = {
      id: "no-image",
      title: "Item",
      description: "No image here",
      category: "electronics",
      status: "lost",
      location: "Library",
      date: "2026-11-20",
      ownerId: "owner-1",
      isResolved: false,
      createdAt: "2026-11-20T10:00:00Z",
    };
    const store = makeFakeStore([noImage]);
    await init(store);

    const loaded = getListingById("no-image");
    expect(loaded).toBeDefined();
    expect(loaded!.id).toBe("no-image");
    expect(loaded!.imageUrl).toBeUndefined();
  });

  it("init replaces mockListings with store data (all listings loaded)", async () => {
    const storeListings: Listing[] = [
      {
        id: "store-1",
        title: "S1",
        description: "S1",
        category: "books",
        status: "found",
        location: "Library",
        date: "2026-11-22",
        ownerId: "owner-2",
        isResolved: false,
        createdAt: "2026-11-22T08:00:00Z",
      },
      {
        id: "store-2",
        title: "S2",
        description: "S2",
        category: "clothing",
        status: "lost",
        location: "Main Green",
        date: "2026-11-21",
        ownerId: "owner-3",
        imageUrl: "https://example.com/s2.jpg",
        isResolved: true,
        createdAt: "2026-11-21T09:00:00Z",
      },
    ];
    await init(makeFakeStore(storeListings));

    expect(mockListings).toHaveLength(2);
    expect(mockListings[0].id).toBe("store-1");
    expect(mockListings[1].id).toBe("store-2");
    expect(getAllListings()).toHaveLength(1);
    expect(getAllListings()[0].id).toBe("store-1");
  });

  it("init with no store leaves mockListings unchanged", async () => {
    const originalLength = mockListings.length;
    await init();
    expect(mockListings).toHaveLength(originalLength);
    expect(getAllListings()).toHaveLength(originalLength);
  });

  it("init failure logs and falls back to mock data", async () => {
    const store: ListingStore = {
      loadAll: async () => {
        throw new Error("network failure");
      },
      save: async () => {},
    };

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await init(store);

    expect(spy).toHaveBeenCalled();
    expect(spy.mock.calls[0][0]).toContain("[listingService]");
    expect(mockListings.length).toBeGreaterThan(0);
    expect(getAllListings().map((l) => l.id)).toContain("listing-001");
    spy.mockRestore();
  });

  it("reset restores initial mock data", async () => {
    await init(
      makeFakeStore([
        {
          id: "store-only",
          title: "Store Only",
          description: "Only exists in store",
          category: "books",
          status: "found",
          location: "Library",
          date: "2026-11-22",
          ownerId: "owner-2",
          isResolved: false,
          createdAt: "2026-11-22T08:00:00Z",
        },
      ])
    );
    expect(mockListings).toHaveLength(1);
    expect(getListingById("store-only")).toBeDefined();

    reset();

    expect(mockListings).toHaveLength(4);
    expect(getListingById("store-only")).toBeUndefined();
    expect(getListingById("listing-001")).toBeDefined();
    expect(getAllListings()).toHaveLength(4);
  });

  it("save handles a listing without imageUrl", async () => {
    let savedListing: Listing | undefined;
    const store = makeFakeStore([], (listing) => {
      savedListing = listing;
    });
    const noImage: Listing = {
      id: "save-no-img",
      title: "Test",
      description: "No image",
      category: "other",
      status: "lost",
      location: "Library",
      date: "2026-11-20",
      ownerId: "owner-1",
      isResolved: false,
      createdAt: "2026-11-20T10:00:00Z",
    };
    await store.save(noImage);
    expect(savedListing).toBeDefined();
    expect(savedListing!.id).toBe("save-no-img");
    expect(savedListing!.imageUrl).toBeUndefined();
  });

  it("findListings works with store-loaded listings", async () => {
    const storeListing: Listing = {
      id: "find-me",
      title: "Find This Item",
      description: "Searchable electronics in the library",
      category: "electronics",
      status: "lost",
      location: "Science Library",
      date: "2026-11-20",
      ownerId: "owner-1",
      isResolved: false,
      createdAt: "2026-11-20T10:00:00Z",
    };
    await init(makeFakeStore([storeListing]));
    const results = findListings({ keyword: "searchable" });
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe("find-me");
  });
});
