import {useEffect,useState} from "react";
import type {MatchableListing} from "../../shared/types/Matching";
import {MatchingResultsPage} from "./pages/MatchingResultsPage";
import {BrowsePage} from "./pages/BrowsePage";
export function App(){
  const [items,setItems]=useState<MatchableListing[]>([]);
  const [selected,setSelected]=useState("");
  const [query,setQuery]=useState<string>();
  const [error,setError]=useState("");
  useEffect(()=>{void fetch("/api/demo/listings").then(async r=>{if(!r.ok)throw new Error("Start the local demo API to try matching.");return r.json();})
    .then(data=>{const owned=data.listings.filter((x:MatchableListing)=>x.ownerId===data.userId);setItems(owned);setSelected(owned[0]?.id??"");})
    .catch(e=>setError(e.message));},[]);
  return <><header><h1>Lost Item Finder</h1><p>Local matching demo · Sample listings</p></header>
    <main><section aria-label="Find matches"><h2>Find your item</h2>
      {error&&<p role="alert">{error}</p>}
      <label>Your listing <select value={selected} onChange={e=>setSelected(e.target.value)}>
        {items.map(x=><option key={x.id} value={x.id}>{x.title||x.description||"Photo-only toy duck"}</option>)}
      </select></label>
      <button disabled={!selected} onClick={()=>setQuery(selected)}>Find Matches</button>
      <MatchingResultsPage listingId={query}/>
    </section></main><details><summary>Browse partner's existing sample listings</summary><BrowsePage/></details></>;
}
