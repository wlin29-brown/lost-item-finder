import { useEffect, useState } from "react";
import type { Listing } from "../../../shared/types/Listing";
import { getListingById } from "../services/listingService";
import { formatDate } from "../utils/formatDate";
import { categoryLabels } from "../utils/categoryLabels";

export function ItemDetailsPage({ id, onBack }: {id: string; onBack?:()=>void}) {
  const [listing, setListing] = useState<Listing>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setListing(undefined);
    setError(undefined);
    void getListingById(id).then(result => {
      if (active) setListing(result);
    }).catch(err => {
      if (active) setError(err instanceof Error ? err.message : "Could not load listing.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id]);

  return (
    <main className="page">
      <header className="page-header">
        <p className="eyebrow">BROWN UNIVERSITY</p>
        <h1>{listing?.title ?? "Item details"}</h1>
        {onBack && <button className="secondary-button" type="button" onClick={onBack}>Back to search</button>}
      </header>
      <section className="search-panel" aria-label="Item details">
        {loading ? <p role="status">Loading...</p> :
          error ? <p className="error-message" role="alert">{error}</p> :
          !listing ? <p>Sorry, item not found :(</p> : <>
            <p>Description: {listing.description}</p>
            <p>Category: {categoryLabels[listing.category]}</p>
            <p>Status: {listing.status}</p>
            <p>Location: {listing.location}</p>
            <p>Date: {formatDate(listing.date)}</p>
          </>}
      </section>
    </main>
  );
}
