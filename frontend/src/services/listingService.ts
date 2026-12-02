import type { Listing } from "../../../shared/types/Listing";
import type {NewListingInput} from "./listingValidation";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export async function getListings(): Promise<Listing[]> {
  const response = await fetch(`${API_BASE}/api/listings`);
  if (!response.ok) throw new Error(`Could not load listings (${response.status})`);
  return response.json() as Promise<Listing[]>;
}

// Keep the form's existing call signature; storage now lives in the demo API.
export async function createListingMock(input: NewListingInput, _ownerId: string): Promise<Listing> {
  const response = await fetch(`${API_BASE}/api/listings`, {method:"POST",
    headers:{"Content-Type":"application/json"}, body:JSON.stringify(input)});
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? `Could not post listing (${response.status})`);
  }
  return response.json();
}
