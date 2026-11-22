import type { Listing, ListingCategory } from "../../../../shared/types/Listing";

export function filterByCategory(
  listings: Listing[],
  category?: ListingCategory | "all"
): Listing[] {
  if (!category || category === "all") return listings;
  return listings.filter((listing) => listing.category === category);
}
