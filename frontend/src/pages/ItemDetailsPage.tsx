import { useEffect, useState } from "react";
import type { Listing } from "../../../shared/types/Listing";
import { getListingById } from "../services/listingService";
import { formatDate } from "../utils/formatDate";
import { timeAgo } from "../utils/timeAgo";
import { categoryLabels } from "../utils/categoryLabels";
import { BubbleLoader } from "../components/BubbleLoader";
import { RateExperience } from "../components/RateExperience";
import { ReportProblem } from "../components/ReportProblem";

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

  const verb = listing?.status === "lost" ? "Lost" : "Found";

  return (
    <main className="page">
      <header className="page-header">
        <p className="eyebrow">BROWN UNIVERSITY</p>
        <h1>{listing?.title ?? "Item details"}</h1>
        {onBack && <button className="secondary-button" type="button" onClick={onBack}>Back to search</button>}
      </header>
      <section className="details-card" aria-label="Item details">
        {loading ? <BubbleLoader label="Pulling up the card…" /> :
          error ? <p className="error-message" role="alert">{error}</p> :
          !listing ? <p>Sorry, item not found :(</p> : <>
            <div className="card-top">
              {/* status shows once, as the badge below */}
              <span>{verb} {timeAgo(listing.createdAt)}</span>
            </div>
            {listing.isResolved && <span className="returned-stamp">Returned</span>}
            {/* the description reads like a note someone left on the board */}
            <blockquote className="details-quote">
              {listing.description || "No details yet."}
            </blockquote>
            <p className="details-fact details-fact--place">Location: {listing.location}</p>
            <p className="details-fact">{verb} on {formatDate(listing.date)}</p>
            <p className={`details-status status-badge status-badge--${listing.status}`}>Status: {listing.status}</p>
            <div className="paper-tags" aria-label="Tags">
              <span className={`paper-tag paper-tag--${listing.category}`}>{categoryLabels[listing.category]}</span>
            </div>
          </>}
      </section>
      {listing && (listing.isResolved || listing.status === "found") && <RateExperience listingId={listing.id} />}
      {listing && <ReportProblem />}
    </main>
  );
}
