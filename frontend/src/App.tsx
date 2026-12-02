import {useState} from "react";
import {MatchingDemoPage} from "./pages/MatchingDemoPage";
import {BrowsePage} from "./pages/BrowsePage";
import {CreateEditListingPage} from "./pages/CreateEditListingPage";
export function App(){
  const [page,setPage]=useState<"browse"|"create"|"matching">("browse");
  const [query,setQuery]=useState<string>();
  const match=(id?:string)=>{setQuery(id);setPage("matching");};
  return <>
    <nav className="app-nav" aria-label="Main navigation">
      <button onClick={()=>setPage("browse")}>Browse</button>
      <button onClick={()=>setPage("create")}>Report an item</button>
      <button onClick={()=>match()}>Find matches</button>
    </nav>
    <p className="demo-notice">Local demo · New listings are kept until the backend restarts.</p>
    {page==="browse"?<BrowsePage onMatch={match} currentUserId="demo-user"/>:
      page==="create"?<CreateEditListingPage onCreated={()=>setPage("browse")}/>:
      <MatchingDemoPage key={query??"select"} initialId={query}/>}
  </>;
}
