// turns "2026-11-19" into "Nov 19"
// timeZone UTC so it doesn't show the day before
export function formatDate(isoDate: string) {
  return new Date(isoDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
