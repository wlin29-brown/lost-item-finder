import { describe, expect, it } from "vitest";
import { mockListings } from "../../shared/mocks/mockListings";
import { searchListings } from "../src/search/combineFilters";

describe("searchListings", () => {
  it("searches case-insensitively across listing text", () => {
    const results = searchListings(mockListings, { keyword: "AIRPODS" });
    expect(results.map((listing) => listing.id)).toContain("listing-002");
  });

  it("requires every keyword term to appear somewhere in the listing", () => {
    const results = searchListings(mockListings, { keyword: "blue stickers" });
    expect(results.map((listing) => listing.id)).toContain("listing-001");
  });

  it("combines category and status filters", () => {
    const results = searchListings(mockListings, {
      category: "electronics",
      status: "found"
    });
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe("listing-002");
  });

  it("filters by partial location", () => {
    const results = searchListings(mockListings, { location: "rock" });
    expect(results.map((listing) => listing.id)).toContain("listing-002");
  });

  it("uses inclusive date bounds", () => {
    const results = searchListings(mockListings, {
      dateFrom: "2026-11-20",
      dateTo: "2026-11-21"
    });
    expect(results.map((listing) => listing.id)).toEqual(["listing-002", "listing-004"]);
  });

  it("excludes resolved listings", () => {
    const withResolved = [
      ...mockListings,
      { ...mockListings[0], id: "resolved", isResolved: true }
    ];
    const results = searchListings(withResolved, {});
    expect(results.some((listing) => listing.id === "resolved")).toBe(false);
  });

  it("returns all unresolved listings when no filters are set", () => {
    expect(searchListings(mockListings, {})).toHaveLength(4);
  });
});
