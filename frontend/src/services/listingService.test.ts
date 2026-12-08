import { describe, it, expect } from "vitest";
import { getListingById } from "./listingService";
import { mockListings } from "../../../shared/mocks/mockListings";

describe("getListingById", () => {
  it("finds a listing that exists", async () => {
    const first = mockListings[0];
    const result = await getListingById(first.id);
    expect(result?.id).toBe(first.id);
  });

  it("returns undefined for an id that doesn't exist", async () => {
    const result = await getListingById("fake-id-123");
    expect(result).toBe(undefined);
  });
});