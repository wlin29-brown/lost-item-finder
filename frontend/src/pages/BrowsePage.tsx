import { useEffect, useState } from "react";
import type { Listing, ListingSearchFilters } from "../../../shared/types/Listing";
import type { SearchListingsResponse } from "../../../shared/types/Search";
import { searchListings } from "../services/searchService";
import { SearchBar } from "../components/SearchBar";
import { SearchFilters } from "../components/SearchFilters";
import { formatDate } from "../utils/formatDate";
import { categoryLabels } from "../utils/categoryLabels";
import { StatusBadge } from "../components/StatusBadge";
import { BubbleLoader } from "../components/BubbleLoader";
import { CampusMap } from "../components/CampusMap";
import { timeAgo } from "../utils/timeAgo";

export function BrowsePage({onMatch,currentUserId,onReport,onDetails}:{onMatch?:(id:string)=>void;currentUserId?:string;onReport?:()=>void;onDetails?:(id:string)=>void} = {}) {
  const [filters, setFilters] = useState<ListingSearchFilters>({});
  const [results, setResults] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    searchListings(filters, controller.signal)
      .then((response: SearchListingsResponse) => {
        setResults(response.listings);
        setTotal(response.total);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Something went wrong.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters]);

  function clearFilters() {
    setFilters({});
  }

  // returned stuff goes last then newest first
  const sorted = [...results].sort((a, b) => {
    if (a.isResolved !== b.isResolved) return a.isResolved ? 1 : -1;
    return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
  });

  return (
    <main className="page">
      <div className="board-top">
      <header className="page-header">
        <p className="eyebrow">BROWN UNIVERSITY</p>
        <h1>Lost &amp; Found</h1>
        <p>Search items reported around campus or narrow results with filters.</p>
        {onReport && <button className="primary-button" type="button" onClick={onReport}>Report an item</button>}
      </header>
      <CampusMap listings={results} onDetails={onDetails} />
      </div>

      <section className="search-panel" aria-label="Search lost and found listings">
        <SearchBar
          value={filters.keyword ?? ""}
          onChange={(keyword) => setFilters((current) => ({ ...current, keyword }))}
        />
        <SearchFilters filters={filters} onChange={setFilters} />
        <div className="search-actions">
          <span className="result-count">
            {loading ? "Checking the board…" : `${total} result${total === 1 ? "" : "s"}`}
          </span>
          <button className="clear-button" type="button" onClick={clearFilters}>
            <span className="trash" aria-hidden="true"><span className="trash__lid" /><span className="trash__body" /></span>
            Clear filters
          </button>
        </div>
      </section>

      {error && <p className="error-message" role="alert">{error}</p>}

      <section className="listing-grid" aria-label="Search results" aria-live="polite">
        {loading && results.length === 0 && <BubbleLoader label="Checking the board…" />}
        {!loading && !error && results.length === 0 && (
          <div className="empty-state">
            <h2>Nothing pinned here yet</h2>
            <p>Try a different word or clear a filter. New stuff gets posted all the time.</p>
          </div>
        )}
        {sorted.map((listing) => (
          <ListingCard key={listing.id} listing={listing} onMatch={listing.ownerId===currentUserId?onMatch:undefined} onDetails={onDetails} />
        ))}
      </section>
    </main>
  );
}

function ListingCard({ listing, onMatch, onDetails }: { listing: Listing; onMatch?:(id:string)=>void; onDetails?:(id:string)=>void }) {
  // posted today and still open
  const isNew = !listing.isResolved && new Date(listing.createdAt).toDateString() === new Date().toDateString();
  return (
    <article className={listing.isResolved ? "listing-card listing-card--returned" : "listing-card"}>
      {isNew && <span className="new-note">just {listing.status}</span>}
      {listing.imageUrl && <img className="listing-image" src={listing.imageUrl} alt={listing.title} />}
      <h2>{listing.title}</h2>
      {listing.isResolved && <span className="returned-stamp">Returned</span>}
      <p>{listing.description}</p>
      <p className="listing-card__meta">{categoryLabels[listing.category]} · <span className="place">{listing.location}</span></p>
      {/* shows up first even though it comes after the title in the code */}
      <div className="card-top">
        <StatusBadge status={listing.status} />
        <time dateTime={listing.date} title={formatDate(listing.date)}>{timeAgo(listing.createdAt) || formatDate(listing.date)}</time>
      </div>
      {(onDetails || onMatch) && (
        <div className="card-actions">
          {onDetails && <button className="view-details" type="button" onClick={()=>onDetails(listing.id)}>View details</button>}
          {onMatch && <button className="find-matches" type="button" onClick={()=>onMatch(listing.id)}>Find matches</button>}
        </div>
      )}
    </article>
  );
}
