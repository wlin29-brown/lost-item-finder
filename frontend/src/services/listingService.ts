import type { Listing } from "../../../shared/types/Listing";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export async function getListings(): Promise<Listing[]> {
  const response = await fetch(`${API_BASE}/api/listings`);
  if (!response.ok) throw new Error(`Could not load listings (${response.status})`);
  return response.json() as Promise<Listing[]>;
}
