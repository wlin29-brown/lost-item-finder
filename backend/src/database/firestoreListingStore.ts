import type { Listing } from "../../../shared/types/Listing";
import type { ListingStore } from "../services/listingService";

/* ------------------------------------------------------------------ */
/* Collection interface for injection in tests                        */
/* ------------------------------------------------------------------ */

interface FakeDoc {
  set(data: Record<string, unknown>): Promise<void>;
}

interface FakeCollection {
  get(): Promise<{ docs: { id: string; data: () => Record<string, unknown> }[] }>;
  doc(id: string): FakeDoc;
}

/* ------------------------------------------------------------------ */
/* Firestore-backed ListingStore                                      */
/* ------------------------------------------------------------------ */

export class FirestoreListingStore implements ListingStore {
  constructor(private readonly coll: FakeCollection) {}

  async loadAll(): Promise<Listing[]> {
    const snap = await this.coll.get();
    return snap.docs.map((d) => {
      const raw = d.data();
      // Use the Firestore document ID when older/manual documents do not
      // contain an explicit `id` field.
      return { ...raw, id: typeof raw.id === "string" ? raw.id : d.id } as unknown as Listing;
    });
  }

  async save(listing: Listing): Promise<void> {
    const data = this.serialize(listing);
    await this.coll.doc(listing.id).set(data);
  }

  /* ---------------------------------------------------------------- */
  /* Strip undefined fields — Firestore rejects them                  */
  /* ---------------------------------------------------------------- */
  private serialize(l: Listing): Record<string, unknown> {
    return Object.fromEntries(Object.entries(l).filter(([, value]) => value !== undefined));
  }
}

let cached: FirestoreListingStore | undefined;

/**
 * Lazily initialize Firebase Admin (via default export) and return a
 * FirestoreListingStore for the "listings" collection.  Returns
 * *undefined* when Firebase is not configured (admin.apps.length === 0)
 * so the server can fall back to the in-memory path.
 */
export async function createFireStoreListingStore(): Promise<ListingStore | undefined> {
  if (cached) return cached;

  const { default: admin } = await import("./firebaseAdmin")
  if (!admin.apps.length) return undefined;

  const db = admin.firestore();
  const coll = db.collection(process.env.FIRESTORE_LISTINGS_COLLECTION || "listings");

  const fake: FakeCollection = {
    get: () =>
      coll.get().then((snapshot) => ({
        docs: snapshot.docs.map((d) => ({ id: d.id, data: () => d.data() })),
      })),
    doc: (id) => ({
      set: async (data) => { await coll.doc(id).set(data); },
    }),
  };

  cached = new FirestoreListingStore(fake);
  return cached;
}
