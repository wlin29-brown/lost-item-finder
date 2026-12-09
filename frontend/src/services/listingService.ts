import type { Listing } from "../../../shared/types/Listing";
import type {NewListingInput} from "./listingValidation";
import {getIdToken} from "./authService";
import type {MatchableListing} from "../../../shared/types/Matching";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export async function getListings(): Promise<Listing[]> {
  const response = await fetch(`${API_BASE}/api/listings`);
  if (!response.ok) throw new Error(`Could not load listings (${response.status})`);
  return response.json() as Promise<Listing[]>;
}

export async function getListingById(id: string): Promise<Listing | undefined> {
  const response = await fetch(`${API_BASE}/api/listings/${encodeURIComponent(id)}`);
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`Could not load listing (${response.status})`);
  return response.json() as Promise<Listing>;
}


export async function createListingMock(input: NewListingInput, _ownerId?: string): Promise<Listing> {
  const token=await getIdToken();
  const response = await fetch(`${API_BASE}/api/listings`, {method:"POST",
    headers:{"Content-Type":"application/json",...(token?{Authorization:`Bearer ${token}`}:{})}, body:JSON.stringify(input)});
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? `Could not post listing (${response.status})`);
  }
  return response.json();
}

export async function getMyListings():Promise<{userId:string;demo:boolean;listings:MatchableListing[]}> {
  const token=await getIdToken();
  const response=await fetch(`${API_BASE}/api/my/listings`,{headers:token?{Authorization:`Bearer ${token}`}:{}});
  const body=await response.json();
  if(!response.ok)throw new Error(body.error??"Could not load your listings");
  return body;
}
