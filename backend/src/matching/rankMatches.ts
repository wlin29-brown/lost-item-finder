import type { ItemEmbedding, MatchableListing, MatchingResponse } from "../../../shared/types/Matching";
import { DEFAULT_THRESHOLDS, scorePair } from "./scoring";
import {matchingState} from "./noMatchHandling";

export function candidateListings(query: MatchableListing, listings: MatchableListing[]) {
  return listings.filter(x => x.id !== query.id && x.status !== query.status && !x.isResolved);
}
export function rankMatches(query: MatchableListing, listings: MatchableListing[], embeddings: ItemEmbedding[],
  topK = 3, thresholds = DEFAULT_THRESHOLDS): MatchingResponse {
  if (!Number.isInteger(topK) || topK < 1 || topK > 20) throw new Error("topK must be an integer from 1 to 20");
  if (!Object.values(thresholds).every(x => Number.isFinite(x) && x >= -1 && x <= 1.01)) throw new Error("Invalid thresholds");
  const base = {queryId: query.id, matches: [], considered: 0, unscorable: 0, warnings: []};
  if (query.isResolved) return {...base, state: "resolved"};
  const index = new Map(embeddings.map(x => [x.id, x]));
  const empty = (id: string): ItemEmbedding => ({id, text: null, image: null, warnings: []});
  const q = index.get(query.id) ?? empty(query.id);
  const candidates = candidateListings(query, listings);
  if (new Set(candidates.map(x => x.id)).size !== candidates.length) throw new Error("Duplicate candidate IDs");
  const scored = candidates.map(x => scorePair(query, x, q, index.get(x.id) ?? empty(x.id), thresholds));
  const valid = scored.filter(x => x !== null);
  const matches = valid.filter(x => x.score >= x.threshold).sort((a,b) => b.rankingScore-a.rankingScore || a.listing.id.localeCompare(b.listing.id)).slice(0, topK);
  const queryHasEvidence = !!(q.text || q.image);
  const warnings = [...new Set([q, ...candidates.map(x => index.get(x.id))].flatMap(e => e?.warnings ?? []))];
  return {queryId: query.id, matches, considered: candidates.length, unscorable: candidates.length-valid.length, warnings,
    state: matchingState(matches.length,candidates.length,valid.length,queryHasEvidence)};
}
