import type { ListingSearchFilters } from "../../../shared/types/Listing";
import type { Request, Response } from "express";
import { findListings } from "../services/listingService";

const allowedCategories = new Set([
  "electronics", "clothing", "accessories", "books", "id-cards", "keys", "other", "all"
]);
const allowedStatuses = new Set(["lost", "found", "all"]);

function queryString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function parseSearchFilters(query: Request["query"]): ListingSearchFilters {
  const category = queryString(query.category);
  const status = queryString(query.status);

  return {
    keyword: queryString(query.keyword),
    category: category && allowedCategories.has(category)
      ? category as ListingSearchFilters["category"]
      : undefined,
    status: status && allowedStatuses.has(status)
      ? status as ListingSearchFilters["status"]
      : undefined,
    location: queryString(query.location),
    dateFrom: queryString(query.dateFrom),
    dateTo: queryString(query.dateTo)
  };
}

export function searchController(req: Request, res: Response): void {
  const filters = parseSearchFilters(req.query);

  if (filters.dateFrom && !/^\d{4}-\d{2}-\d{2}$/.test(filters.dateFrom)) {
    res.status(400).json({ error: "dateFrom must use YYYY-MM-DD format." });
    return;
  }
  if (filters.dateTo && !/^\d{4}-\d{2}-\d{2}$/.test(filters.dateTo)) {
    res.status(400).json({ error: "dateTo must use YYYY-MM-DD format." });
    return;
  }
  if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
    res.status(400).json({ error: "dateFrom cannot be later than dateTo." });
    return;
  }

  const listings = findListings(filters);
  res.json({ listings, total: listings.length });
}
