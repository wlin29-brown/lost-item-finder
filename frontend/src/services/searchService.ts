import type { ListingSearchFilters } from "../../../shared/types/Listing";
import type { SearchListingsResponse } from "../../../shared/types/Search";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export async function searchListings(
  filters: ListingSearchFilters,
  signal?: AbortSignal
): Promise<SearchListingsResponse> {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (typeof value === "string" && value.trim()) {
      params.set(key, value.trim());
    }
  }

  const response = await fetch(
    `${API_BASE}/api/listings/search?${params.toString()}`,
    { signal }
  );

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Search failed (${response.status})`);
  }

  return response.json() as Promise<SearchListingsResponse>;
}
