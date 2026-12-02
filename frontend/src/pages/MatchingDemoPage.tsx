import {useEffect,useState} from "react";
import type {MatchableListing} from "../../../shared/types/Matching";
import {MatchingResultsPage} from "./MatchingResultsPage";
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
export function MatchingDemoPage({initialId}:{initialId?:string}){
  const [items,setItems]=useState<MatchableListing[]>([]);
  const [selected,setSelected]=useState("");
  const [query,setQuery]=useState<string|undefined>(initialId);
  const [error,setError]=useState("");
  useEffect(()=>{void fetch(`${API_BASE}/api/demo/listings`).then(async r=>{if(!r.ok)throw new Error("Start the local demo API to try matching.");return r.json();})
    .then(data=>{const owned=data.listings.filter((x:MatchableListing)=>x.ownerId===data.userId);setItems(owned);setSelected(initialId??owned[0]?.id??"");})
    .catch(e=>setError(e.message));},[initialId]);
  return <main className="page"><section aria-label="Find matches"><h1>Find your item</h1>
      {error&&<p role="alert">{error}</p>}
      <label>Your listing <select value={selected} onChange={e=>setSelected(e.target.value)}>
        {items.map(x=><option key={x.id} value={x.id}>{x.title||x.description||"Photo-only toy duck"}</option>)}
      </select></label>
      <button disabled={!selected} onClick={()=>setQuery(selected)}>Find Matches</button>
      <MatchingResultsPage listingId={query}/>
    </section></main>;
}
