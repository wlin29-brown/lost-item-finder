import { useEffect, useState } from "react";
import type { Listing, ListingSearchFilters } from "../../../../shared/types/Listing";
import { getListings, searchListingsMock } from "../services/listingService";
import { SearchBar } from "../components/SearchBar";
import { SearchFilters } from "../components/SearchFilters";

export function BrowsePage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [filters, setFilters] = useState<ListingSearchFilters>({});

  useEffect(() => {
    void getListings().then(setListings);
  }, []);

  useEffect(() => {
    void searchListingsMock(filters).then(setListings);
  }, [filters]);

  return (
    <main>
      <h1>Lost and Found</h1>
      <p>Search items reported around Brown's campus.</p>
      <SearchBar
        value={filters.keyword ?? ""}
        onChange={(keyword) => setFilters({ ...filters, keyword })}
      />
      <SearchFilters filters={filters} onChange={setFilters} />
      <section aria-label="Listings">
        {listings.length === 0 ? (
          <p>No listings match those filters.</p>
        ) : (
          listings.map((listing) => (
            <article key={listing.id}>
              <h2>{listing.title}</h2>
              <p>{listing.description}</p>
              <p>{listing.status} · {listing.category} · {listing.location} · {listing.date}</p>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
