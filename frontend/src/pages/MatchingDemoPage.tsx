import {useEffect,useState} from "react";
import type {MatchableListing} from "../../../shared/types/Matching";
import {MatchingResultsPage} from "./MatchingResultsPage";
import {getMyListings} from "../services/listingService";
export function MatchingDemoPage({initialId}:{initialId?:string}){
  const [items,setItems]=useState<MatchableListing[]>([]);
  const [selected,setSelected]=useState("");
  const [query,setQuery]=useState<string|undefined>(initialId);
  const [error,setError]=useState("");
  useEffect(()=>{let active=true;void getMyListings()
    .then(data=>{if(!active)return;const owned=data.listings;setItems(owned);setSelected(initialId??owned[0]?.id??"");})
    .catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[initialId]);
  return <main className="page"><section aria-label="Find matches"><h1>Find your item</h1>
      {error&&<p role="alert">{error}</p>}
      <label>Your listing <select value={selected} onChange={e=>setSelected(e.target.value)}>
        {items.map(x=><option key={x.id} value={x.id}>{x.title||x.description||"Photo-only toy duck"}</option>)}
      </select></label>
      <button disabled={!selected} onClick={()=>setQuery(selected)}>Find Matches</button>
      <MatchingResultsPage listingId={query}/>
    </section></main>;
}
