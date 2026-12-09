import type { Listing } from "../../../shared/types/Listing";





export function keywordSearch(listings: Listing[], keyword?: string): Listing[] {
  const terms = keyword?.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean) ?? [];
  if (terms.length === 0) return listings;

  return listings.filter((listing) => {
    const searchable = [
      listing.title,
      listing.description,
      listing.category,
      listing.status,
      listing.location
    ].join(" ").toLocaleLowerCase();

    return terms.every((term) => searchable.includes(term));
  });
}
