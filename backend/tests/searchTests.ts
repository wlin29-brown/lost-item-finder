import { describe, expect, it } from "vitest";
import { mockListings } from "../../../shared/mocks/mockListings";
import { searchListings } from "../src/search/combineFilters";

describe("searchListings", () => {
  it("finds listings by keyword", () => {
    const results = searchListings(mockListings, { keyword: "AirPods" });
    expect(results.map((listing) => listing.id)).toContain("listing-002");
  });

  it("combines category and status filters", () => {
    const results = searchListings(mockListings, {
      category: "electronics",
      status: "found"
    });
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe("listing-002");
  });

  it("filters by date range", () => {
    const results = searchListings(mockListings, {
      dateFrom: "2026-11-20",
      dateTo: "2026-11-21"
    });
    expect(results.every((listing) => listing.date >= "2026-11-20")).toBe(true);
    expect(results.every((listing) => listing.date <= "2026-11-21")).toBe(true);
  });
});
