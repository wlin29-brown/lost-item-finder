import {useEffect,useState} from "react";
import type {MatchingResponse} from "../../../shared/types/Matching";
import {findMatches} from "../services/matchingService";
export function MatchingResultsPage({listingId,token}:{listingId?:string;token?:string}) {
  const [result,setResult]=useState<MatchingResponse|null>(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    setResult(null);setError("");
    if(!listingId) return;
    const abort=new AbortController();
    void findMatches(listingId,{token,signal:abort.signal}).then(value=>{
      if(!abort.signal.aborted)setResult(value);
    }).catch(e=>{if(!abort.signal.aborted)setError(e.message);});
    return()=>abort.abort();
  },[listingId,token]);
  return <section aria-label="Matching results" aria-busy={!!listingId&&!result&&!error}>
    <h2>Potential matches</h2>
    {!listingId&&<p>Select one of your listings and choose Find Matches.</p>}
    {error&&<p role="alert">{error}</p>}
    {listingId&&!result&&!error&&<p role="status">Finding matches… The first request loads the local models.</p>}
    {result&&<>
      <p role="status">{result.state==="resolved"?"This listing is already resolved.":result.state==="insufficient_evidence"?"Not enough usable information to compare these listings.":result.state==="no_matches"?"No potential matches found.":`${result.matches.length} potential matches found.`}</p>
      {!!result.warnings.length&&<p>Some photos could not be read. Available descriptions were used where possible.</p>}
      {result.matches.map(match=><article key={match.listing.id}>
        {match.listing.imageUrl&&<img src={match.listing.imageUrl} alt={match.listing.title??"Candidate item"} width="128" height="128"/>}
        <h3>{match.listing.title||"Item listing"}</h3>
        <p>{match.listing.description||"Photo-only listing"}</p>
        <p>{[match.listing.location,match.listing.date].filter(Boolean).join(" · ")}</p>
      </article>)}
      {!!result.matches.length&&<p>These are suggestions. Confirm identifying details before arranging recovery.</p>}
    </>}
  </section>;
}
