import { useState, type FormEvent } from "react";
import type { Listing, ListingCategory, ListingStatus } from "../../../shared/types/Listing";
import { createListingMock } from "../services/listingService";
import {
  validateListingInput,
  type ListingFormErrors,
  type NewListingInput,
} from "../services/listingValidation";

// TODO: replace with the signed-in user's uid once authService is wired up.
const DEMO_OWNER_ID = "demo-user";

const CATEGORY_OPTIONS: { value: ListingCategory; label: string }[] = [
  { value: "electronics", label: "Electronics" },
  { value: "clothing", label: "Clothing" },
  { value: "accessories", label: "Accessories" },
  { value: "books", label: "Books" },
  { value: "id-cards", label: "ID cards" },
  { value: "keys", label: "Keys" },
  { value: "other", label: "Other" },
];

function emptyInput(): NewListingInput {
  return {
    title: "",
    description: "",
    category: "other",
    status: "lost",
    location: "",
    date: new Date().toISOString().slice(0, 10),
    imageUrl: "",
  };
}

interface CreateEditListingPageProps {
  onCreated?: (listing: Listing) => void;
}

export function CreateEditListingPage({ onCreated }: CreateEditListingPageProps) {
  const [input, setInput] = useState<NewListingInput>(emptyInput);
  const [errors, setErrors] = useState<ListingFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<Listing | null>(null);
  const [submitError, setSubmitError] = useState("");

  function update<K extends keyof NewListingInput>(key: K, value: NewListingInput[K]) {
    setInput({ ...input, [key]: value });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validateListingInput(input);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setSubmitError("");
    try {
      const listing = await createListingMock(
        { ...input, imageUrl: input.imageUrl || undefined },
        DEMO_OWNER_ID
      );
      setCreated(listing);
      setInput(emptyInput());
      onCreated?.(listing);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not post listing.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <h1>Report an item</h1>
      <p>Lost something on campus, or found something that isn't yours? Post it here.</p>
      {submitError && <p role="alert">{submitError}</p>}

      {created && (
        <p role="status">
          Posted “{created.title}”. It now shows up on the browse page.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <fieldset>
          <legend>I…</legend>
          {(["lost", "found"] as ListingStatus[]).map((status) => (
            <label key={status}>
              <input
                type="radio"
                name="status"
                checked={input.status === status}
                onChange={() => update("status", status)}
              />
              {status === "lost" ? "Lost something" : "Found something"}
            </label>
          ))}
        </fieldset>

        <label>
          What is it?
          <input
            value={input.title}
            placeholder="Try “blue water bottle”"
            onChange={(event) => update("title", event.target.value)}
          />
        </label>
        {errors.title && <p role="alert">{errors.title}</p>}

        <label>
          Category
          <select
            value={input.category}
            onChange={(event) => update("category", event.target.value as ListingCategory)}
          >
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>

        <label>
          Location
          <input
            value={input.location}
            placeholder="e.g. SciLi 3rd floor"
            onChange={(event) => update("location", event.target.value)}
          />
        </label>
        {errors.location && <p role="alert">{errors.location}</p>}

        <label>
          Date
          <input
            type="date"
            value={input.date}
            onChange={(event) => update("date", event.target.value)}
          />
        </label>
        {errors.date && <p role="alert">{errors.date}</p>}

        <label>
          Details (optional)
          <textarea
            rows={3}
            value={input.description}
            placeholder="Color, stickers, anything that helps identify it"
            onChange={(event) => update("description", event.target.value)}
          />
        </label>
        {errors.description && <p role="alert">{errors.description}</p>}

        <label>
          Image link (optional)
          <input
            type="url"
            value={input.imageUrl ?? ""}
            placeholder="https://..."
            onChange={(event) => update("imageUrl", event.target.value)}
          />
        </label>
        {errors.imageUrl && <p role="alert">{errors.imageUrl}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? "Posting…" : "Post listing"}
        </button>
      </form>
    </main>
  );
}
