import type { ListingCategory } from "../../../shared/types/Listing";

// nice names for each category that match the filter dropdown
export const categoryLabels: Record<ListingCategory, string> = {
  electronics: "Electronics",
  clothing: "Clothing",
  accessories: "Accessories",
  books: "Books",
  "id-cards": "ID cards",
  keys: "Keys",
  other: "Other",
};
