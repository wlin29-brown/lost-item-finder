import { describe, it, expect, beforeEach } from "vitest";
import type { Listing } from "../../shared/types/Listing";
import type { ListingStore } from "../src/services/listingService";
import { FirestoreListingStore } from "../src/database/firestoreListingStore";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

interface FakeDoc {
  set(data: Record<string, unknown>): Promise<void>;
}

interface FakeCollection {
  get(): Promise<{ docs: { id: string; data: () => Record<string, unknown> }[] }>;
  doc(id: string): FakeDoc;
}

class TestCollection implements FakeCollection {
  private docs = new Map<string, Record<string, unknown>>();

  get(): Promise<{ docs: { id: string; data: () => Record<string, unknown> }[] }> {
    return Promise.resolve({
      docs: [...this.docs.entries()].map(([id, data]) => ({ id, data: () => data })),
    });
  }

  doc(id: string): FakeDoc {
    return {
      set: async (data) => {
        this.docs.set(id, data);
      },
    };
  }
}

/* ------------------------------------------------------------------ */
/* Tests                                                               */
/* ------------------------------------------------------------------ */

describe("FirestoreListingStore", () => {
  let store: FirestoreListingStore;
  let coll: TestCollection;

  beforeEach(() => {
    coll = new TestCollection();
    store = new FirestoreListingStore(coll);
  });

  it("loadAll returns the docs' data", async () => {
    const docs: Listing[] = [
      {
        id: "a",
        title: "A",
        description: "Desc A",
        category: "books",
        status: "lost",
        location: "Library",
        date: "2026-11-01",
        ownerId: "user-1",
        isResolved: false,
        createdAt: "2026-11-01T00:00:00Z",
      },
      {
        id: "b",
        title: "B",
        description: "Desc B",
        category: "electronics",
        status: "found",
        location: "Green",
        date: "2026-11-02",
        ownerId: "user-2",
        isResolved: false,
        createdAt: "2026-11-02T00:00:00Z",
      },
    ];
    for (const d of docs) {
      await coll.doc(d.id).set({ ...d });
    }

    const loaded = await store.loadAll();
    expect(loaded).toHaveLength(2);
    expect(loaded.map((l) => l.id)).toEqual(["a", "b"]);
    expect(loaded.find((l) => l.id === "a")!.title).toBe("A");
  });

  it("save writes to the doc with listing.id", async () => {
    const listing: Listing = {
      id: "new-1",
      title: "New Item",
      description: "A new listing",
      category: "electronics",
      status: "lost",
      location: "Library",
      date: "2026-11-10",
      ownerId: "user-3",
      isResolved: false,
      createdAt: "2026-11-10T10:00:00Z",
    };
    await store.save(listing);

    const loaded = await store.loadAll();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].id).toBe("new-1");
  });

  it("listing without imageUrl is written with NO imageUrl key", async () => {
    const listing: Listing = {
      id: "no-img",
      title: "No Image Item",
      description: "No image",
      category: "other",
      status: "lost",
      location: "Main Green",
      date: "2026-11-05",
      ownerId: "user-4",
      isResolved: false,
      createdAt: "2026-11-05T08:00:00Z",
    };
    await store.save(listing);

    const loaded = await store.loadAll();
    expect(loaded).toHaveLength(1);
    const entry = loaded[0];
    expect(entry.imageUrl).toBeUndefined();
    expect(Object.hasOwn(entry, "imageUrl")).toBe(false);
  });
  it("keeps imageUrl when it is set", async () => {
    const listing: Listing = {
      id: "with-img", title: "Photo Item", description: "Has a photo", category: "other", status: "found",
      location: "Main Green", date: "2026-11-05", ownerId: "user-5", isResolved: false,
      createdAt: "2026-11-05T08:00:00Z", imageUrl: "https://example.com/photo.jpg",
    };
    await store.save(listing);
    const [entry] = await store.loadAll();
    expect(entry.imageUrl).toBe("https://example.com/photo.jpg");
  });
});
