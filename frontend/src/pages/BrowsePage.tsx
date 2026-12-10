import { useEffect, useState } from "react";
import type { Listing, ListingSearchFilters } from "../../../shared/types/Listing";
import { getListings, searchListingsMock } from "../services/listingService";
import { SearchBar } from "../components/SearchBar";
import { SearchFilters } from "../components/SearchFilters";

type BrowsePageProps = {
  onSelectListing: (id: string) => void;
};

export function BrowsePage({ onSelectListing }: BrowsePageProps) {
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
            <article key={listing.id} className="listing-card">
              <h2>
                <button
                  type="button"
                  className="listing-card__link"
                  onClick={() => onSelectListing(listing.id)}
                >
                  {listing.title}
                </button>
              </h2>
              <p>{listing.description}</p>
              <p className="listing-card__meta">
                <span className={`status-badge status-badge--${listing.status}`}>
                  <span aria-hidden="true">{listing.status === "lost" ? "?" : "✓"}</span>
                  {listing.status === "lost" ? "Lost" : "Found"}
                </span>
                {listing.category} · {listing.location} · {listing.date}
              </p>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
