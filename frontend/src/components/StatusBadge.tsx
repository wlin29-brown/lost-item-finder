import type { ListingStatus } from "../../../shared/types/Listing";

// lost/found tag with a word and icon so it's not just color
export function StatusBadge({ status }: { status: ListingStatus }) {
  return (
    <span className={`status-badge status-badge--${status}`}>
      <span aria-hidden="true">{status === "lost" ? "?" : "✓"}</span>
      {status === "lost" ? "Reported lost" : "Found"}
    </span>
  );
}
