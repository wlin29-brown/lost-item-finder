import { useEffect, useState } from "react";
import type { Listing } from "../../../shared/types/Listing";
import { getListingById } from "../services/listingService";
import { StatusBadge } from "../components/StatusBadge";
import { formatDate } from "../utils/formatDate";
import { categoryLabels } from "../utils/categoryLabels";


// TODO: Load a listing by route id and show its details.
// Shared data shape: import Listing from shared/types/Listing.
export function ItemDetailsPage({ id, onBack }: { id: string; onBack: () => void }) {
  const [listing, setListing] = useState<Listing | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);

useEffect(() => {
  void getListingById(id).then((result) => {
    setListing(result);
    setLoading(false);
  });
}, [id]);

  if (loading) {
    return <main><p>Loading...</p></main>;
  }

  if (!listing) {
    return <main><p>Sorry, item not found :(</p></main>;
  }

  return (
    <main>
      <button type="button" className="back-link" onClick={onBack}>
        <span aria-hidden="true">← </span>Back to listings
      </button>
      <article className="detail-card">
        <h1>{listing.title}</h1>
        <div className="card-top">
          <StatusBadge status={listing.status} />
          <time dateTime={listing.date}>{formatDate(listing.date)}</time>
        </div>
        <p>{listing.description}</p>
        <dl className="detail-list">
          <dt>Category</dt>
          <dd>{categoryLabels[listing.category]}</dd>
          <dt>Location</dt>
          <dd>{listing.location}</dd>
        </dl>
      </article>
    </main>
  );
}
