import type { Listing } from "../../../../shared/types/Listing";

export function filterByLocation(listings: Listing[], location?: string): Listing[] {
  const query = location?.trim().toLocaleLowerCase();
  if (!query) return listings;
  return listings.filter((listing) =>
    listing.location.toLocaleLowerCase().includes(query)
  );
}
