// Route contract for the Express API:
// GET /api/listings/search?keyword=...&category=...&status=...&location=...&dateFrom=...&dateTo=...
// The route should parse query parameters into ListingSearchFilters and call searchController.
// Keep this file framework-neutral until the team confirms its Express app setup.
export const SEARCH_LISTINGS_PATH = "/api/listings/search";
