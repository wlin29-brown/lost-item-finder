import type { Listing } from "../../../../shared/types/Listing";

export function keywordSearch(listings: Listing[], keyword?: string): Listing[] {
  const query = keyword?.trim().toLocaleLowerCase();
  if (!query) return listings;

  return listings.filter((listing) => {
    const searchableText = [
      listing.title,
      listing.description,
      listing.category,
      listing.location
    ].join(" ").toLocaleLowerCase();

    return searchableText.includes(query);
  });
}
