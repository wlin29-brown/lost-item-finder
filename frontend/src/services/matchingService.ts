import type {MatchingResponse} from "../../../shared/types/Matching";
import {getIdToken} from "./authService";
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
export async function findMatches(listingId:string,options:{token?:string;topK?:number;signal?:AbortSignal}={}):Promise<MatchingResponse> {
  const token=options.token??await getIdToken();
  const response=await fetch(`${API_BASE}/api/matches/${encodeURIComponent(listingId)}?topK=${options.topK??3}`,{
    headers:token?{Authorization:`Bearer ${token}`}:{},signal:options.signal,
  });
  const body=await response.json();
  if(!response.ok) throw new Error(body.error??"Could not load potential matches");
  return body;
}
