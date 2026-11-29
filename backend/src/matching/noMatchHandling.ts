import type {MatchingResponse} from "../../../shared/types/Matching";
export function matchingState(matches:number,candidates:number,scorable:number,queryHasEvidence:boolean):MatchingResponse["state"] {
  if(matches) return "matches";
  if(!queryHasEvidence || (candidates>0&&!scorable)) return "insufficient_evidence";
  return "no_matches";
}
