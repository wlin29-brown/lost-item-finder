import { afterEach, describe, it, expect, vi } from "vitest";
import { getListingById } from "./listingService";
import { mockListings } from "../../../shared/mocks/mockListings";

vi.mock("./authService", () => ({ getIdToken: vi.fn() }));
afterEach(() => vi.unstubAllGlobals());

describe("getListingById", () => {
  it("loads the requested listing from the API", async () => {
    const listing = { ...mockListings[0], id: "new/item" };
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(listing)));
    vi.stubGlobal("fetch", fetcher);
    expect(await getListingById(listing.id)).toEqual(listing);
    expect(fetcher).toHaveBeenCalledWith("/api/listings/new%2Fitem");
  });

  it("returns undefined for an id that does not exist", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    expect(await getListingById("fake-id-123")).toBeUndefined();
  });

  it("distinguishes server and network failures from a missing item", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockRejectedValueOnce(new Error("Network unavailable"));
    vi.stubGlobal("fetch", fetcher);
    await expect(getListingById("item")).rejects.toThrow("Could not load listing (503)");
    await expect(getListingById("item")).rejects.toThrow("Network unavailable");
  });
});
