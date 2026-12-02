import type { Listing } from "./types/Listing";

// Fields the user fills in. The service adds id, ownerId, isResolved, createdAt.
export type NewListingInput = Omit<Listing, "id" | "ownerId" | "isResolved" | "createdAt">;

export type ListingFormErrors = Partial<Record<keyof NewListingInput, string>>;

// Pure function so it's easy to unit test.
export function validateListingInput(
  input: NewListingInput,
  today: string = new Date().toISOString().slice(0, 10)
): ListingFormErrors {
  const errors: ListingFormErrors = {};

  if (!["electronics", "clothing", "accessories", "books", "id-cards", "keys", "other"].includes(input.category)) errors.category = "Choose a valid category.";
  if (!["lost", "found"].includes(input.status)) errors.status = "Choose lost or found.";

  if (!input.title.trim()) errors.title = "Add a short name for the item.";
  else if (input.title.trim().length > 80) errors.title = "Keep the name under 80 characters.";

  if (!input.location.trim()) errors.location = "Where was it lost or found?";

  if (!input.date) errors.date = "Pick a date.";
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !Number.isFinite(Date.parse(input.date)) || new Date(input.date).toISOString().slice(0, 10) !== input.date) errors.date = "Use a valid YYYY-MM-DD date.";
  else if (input.date > today) errors.date = "Date can't be in the future.";

  if (input.description.length > 500) errors.description = "Keep details under 500 characters.";

  if (input.imageUrl && !/^https?:\/\//.test(input.imageUrl)) {
    errors.imageUrl = "Image link should start with http:// or https://";
  }

  return errors;
}
