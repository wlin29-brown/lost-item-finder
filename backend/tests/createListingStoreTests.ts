import { describe, it, expect, beforeEach, afterEach } from "vitest";
import type { Listing } from "../../shared/types/Listing";
import { init, reset, getAllListings, createListing, ListingStore } from "../src/services/listingService";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function makeFakeStore(
  load: Listing[] = [],
  saveFn?: (listing: Listing) => void,
  saveShouldFail = false
): ListingStore {
  return {
    loadAll: async () => load,
    save: async (listing) => {
      saveFn?.(listing);
      if (saveShouldFail) throw new Error("store write failed");
    },
  };
}

/* ------------------------------------------------------------------ */
/* Tests                                                               */
/* ------------------------------------------------------------------ */

describe("createListing with ListingStore", () => {
  beforeEach(() => reset());
  afterEach(() => reset());

  it("saves through the store when one is set", async () => {
    let saved: Listing | undefined;
    const store = makeFakeStore([], (l) => { saved = l; });
    await init(store);

    const listing = await createListing(
      {
        title: "Test Item",
        description: "A test",
        category: "electronics",
        status: "lost",
        location: "Library",
        date: "2026-11-20",
      },
      "user-1"
    );

    expect(saved).toBeDefined();
    expect(saved!.id).toBe(listing.id);
    expect(saved!.isResolved).toBe(false);
    const found = getAllListings().find((l) => l.id === listing.id);
    expect(found).toBeDefined();
    expect(found!.title).toBe("Test Item");
  });

  it("rolls back in-memory push when save fails", async () => {
    const store = makeFakeStore([], undefined, true);
    await init(store);

    const before = getAllListings();
    const beforeLength = getAllListings().length;

    await expect(
      createListing(
        {
          title: "Fail Item",
          description: "Should be rolled back",
          category: "books",
          status: "found",
          location: "Green",
          date: "2026-11-21",
        },
        "user-2"
      )
    ).rejects.toThrow("store write failed");

    expect(getAllListings()).toHaveLength(beforeLength);
    expect(getAllListings().map((l) => l.title)).not.toContain("Fail Item");
  });

  it("still works when no store is set", async () => {
    const listing = await createListing(
      {
        title: "No Store Item",
        description: "Works without store",
        category: "clothing",
        status: "lost",
        location: "Main Green",
        date: "2026-11-19",
      },
      "user-3"
    );

    expect(listing.id).toBeDefined();
    expect(listing.title).toBe("No Store Item");
    const found = getAllListings().find((l) => l.id === listing.id);
    expect(found).toBeDefined();
    expect(found!.isResolved).toBe(false);
  });
});
