import { describe, expect, it } from "vitest";
import { mockListings } from "../../../shared/mocks/mockListings";
import { scoreTextSimilarity } from "../src/matching/matchScoring";

describe("scoreTextSimilarity", () => {
  it("returns a score between zero and one", () => {
    const score = scoreTextSimilarity(mockListings[0], mockListings[2]);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });
});
