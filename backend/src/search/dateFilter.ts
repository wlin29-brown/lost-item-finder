import type { Listing } from "../../../../shared/types/Listing";

export function filterByDateRange(
  listings: Listing[],
  dateFrom?: string,
  dateTo?: string
): Listing[] {
  return listings.filter((listing) => {
    if (dateFrom && listing.date < dateFrom) return false;
    if (dateTo && listing.date > dateTo) return false;
    return true;
  });
}
