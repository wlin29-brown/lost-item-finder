import type { ListingStatus } from "../../../shared/types/Listing";

// lost/found tag used on the cards and the details page
export function StatusBadge({ status }: { status: ListingStatus }) {
  return (
    <span className={`status-badge status-badge--${status}`}>
      <span aria-hidden="true">{status === "lost" ? "?" : "✓"}</span>
      {status === "lost" ? "Lost" : "Found"}
    </span>
  );
}
