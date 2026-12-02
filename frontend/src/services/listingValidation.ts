import type { Listing } from "../../../shared/types/Listing";

// Fields the user fills in. The service adds id, ownerId, isResolved, createdAt.
export type NewListingInput = Omit<Listing, "id" | "ownerId" | "isResolved" | "createdAt">;

export type ListingFormErrors = Partial<Record<keyof NewListingInput, string>>;

// Pure function so it's easy to unit test.
export function validateListingInput(
  input: NewListingInput,
  today: string = new Date().toISOString().slice(0, 10)
): ListingFormErrors {
  const errors: ListingFormErrors = {};

  if (!input.title.trim()) errors.title = "Add a short name for the item.";
  else if (input.title.trim().length > 80) errors.title = "Keep the name under 80 characters.";

  if (!input.location.trim()) errors.location = "Where was it lost or found?";

  if (!input.date) errors.date = "Pick a date.";
  else if (input.date > today) errors.date = "Date can't be in the future.";

  if (input.description.length > 500) errors.description = "Keep details under 500 characters.";

  if (input.imageUrl && !/^https?:\/\//.test(input.imageUrl)) {
    errors.imageUrl = "Image link should start with http:// or https://";
  }

  return errors;
}
